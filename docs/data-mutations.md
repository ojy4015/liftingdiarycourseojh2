# Data Mutation Standards

These standards apply to **every** create, update, and delete in this app. **They are non-negotiable.**

See also: [`data-fetching.md`](./data-fetching.md) (reads) and [`auth.md`](./auth.md) (Clerk).

## 1. Database Writes via `src/data/` Helpers ONLY

- **Every** insert, update, and delete MUST live in a helper function in `src/data/` (e.g. `src/data/workouts.ts`).
- Helpers MUST use **Drizzle ORM** against the schema in `src/db/schema.ts`. **No raw SQL**: no `sql\`...\``, no `db.execute(...)`, no direct `neon()` calls.
- Server Actions, components, and anything else **never** import `db` directly. They call a helper.
- Helpers get the current user from Clerk's `auth()` themselves. They **never** accept a `userId` parameter.
- Every update or delete filters by **both** the record ID **and** `userId`. Every insert sets `userId` from `auth()`.
- For child tables without a `userId` column (e.g. `workoutExercises`, `sets`), first verify the parent `workout` belongs to the current user.

```ts
// ✅ CORRECT — src/data/workouts.ts
import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { workouts } from "@/db/schema";

export async function createWorkout(data: { name: string | null; startedAt: Date }) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const [workout] = await db
    .insert(workouts)
    .values({ ...data, userId })
    .returning();
  return workout;
}

export async function deleteWorkout(workoutId: number) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  await db
    .delete(workouts)
    .where(and(eq(workouts.id, workoutId), eq(workouts.userId, userId)));
}
```

## 2. Mutations via Server Actions in Colocated `actions.ts`

- **All** mutations are triggered through **Server Actions**. **DO NOT** mutate via Route Handlers (`app/**/route.ts`) or client-side `fetch`.
- Server Actions live in a file named **`actions.ts`**, colocated with the route that uses them (e.g. `src/app/dashboard/actions.ts`, `src/app/workout/new/actions.ts`).
- `actions.ts` starts with `"use server";` at the top of the file. **DO NOT** define inline `"use server"` functions inside components.
- An action's job is: **validate input → call a `src/data/` helper → revalidate / redirect.** No Drizzle queries in actions.

## 3. Typed Parameters — NO `FormData`

- Every Server Action parameter MUST have an explicit TypeScript type.
- **DO NOT** use `FormData` as a parameter type. Do not pass a `<form action={...}>` straight to an action. Read form values in the Client Component and call the action with a typed object.

```ts
// ❌ WRONG
export async function createWorkoutAction(formData: FormData) { /* ... */ }

// ❌ WRONG — untyped / any
export async function createWorkoutAction(input: any) { /* ... */ }
```

## 4. Validate EVERY Argument with Zod

> ⚠️ **Server Actions are public HTTP endpoints. TypeScript types are erased at runtime, so ALL arguments MUST be validated with [Zod](https://zod.dev) before use.**

- Define a Zod schema for the action's input and derive the parameter type from it with `z.infer`, so the type and the validation stay in step.
- Validate with `safeParse` and return an error result (or throw) when it fails. Never pass unvalidated input to a data helper.
- Use `z.coerce` only where needed (e.g. date strings); prefer strict types.

```ts
// ✅ CORRECT — src/app/workout/new/actions.ts
"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createWorkout } from "@/data/workouts";

const createWorkoutSchema = z.object({
  name: z.string().trim().max(255).nullable(),
  startedAt: z.coerce.date(),
});

export type CreateWorkoutInput = z.infer<typeof createWorkoutSchema>;

export async function createWorkoutAction(input: CreateWorkoutInput) {
  const parsed = createWorkoutSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: z.flattenError(parsed.error) };
  }

  const workout = await createWorkout(parsed.data);
  revalidatePath("/dashboard");
  return { success: true as const, workout };
}
```

```tsx
// ✅ CORRECT — calling from a Client Component with a typed object
"use client";
import { createWorkoutAction } from "./actions";

async function onSubmit(values: { name: string; startedAt: Date }) {
  const result = await createWorkoutAction({ name: values.name || null, startedAt: values.startedAt });
  if (!result.success) { /* show errors */ }
}
```

## 5. After a Mutation

- Call `revalidatePath(...)` / `revalidateTag(...)` for any page whose data changed, or `redirect(...)` to the next page.
- Return a small, serializable result (`{ success, ... }`). Never return raw errors or stack traces to the client.

## Checklist

Before merging any code that changes data, confirm:

- [ ] The DB write lives in a `src/data/` helper using Drizzle ORM — no raw SQL.
- [ ] The helper gets `userId` from `auth()` and scopes the write to it.
- [ ] The mutation is triggered by a Server Action in a colocated `actions.ts` with `"use server"`.
- [ ] Every action parameter is explicitly typed — no `FormData`, no `any`.
- [ ] Every action validates its arguments with Zod before calling the helper.
- [ ] Affected paths are revalidated or the user is redirected.
