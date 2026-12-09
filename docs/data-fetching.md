# Data Fetching Standards

These standards apply to all data access throughout this entire project. **They are non-negotiable.**

## 1. Server Components ONLY

> ⚠️ **ALL data fetching in this app MUST be done in React Server Components. This is incredibly important.**

- Data is fetched **ONLY** inside Server Components (e.g. `page.tsx`, `layout.tsx`, or other async server components).
- **DO NOT** fetch data via Route Handlers (`app/**/route.ts`).
- **DO NOT** fetch data in Client Components (`"use client"`) — no `useEffect` + `fetch`, no SWR, no React Query, no client-side calls to APIs.
- **DO NOT** fetch data any other way. If you think you need another approach, you don't — fetch it in a Server Component and pass the result down as props.

```tsx
// ✅ CORRECT — src/app/dashboard/page.tsx (Server Component)
import { getWorkoutsForDate } from "@/data/workouts";

export default async function DashboardPage() {
  const workouts = await getWorkoutsForDate(new Date());
  return <WorkoutList workouts={workouts} />;
}
```

```tsx
// ❌ WRONG — fetching in a Client Component
"use client";
useEffect(() => { fetch("/api/workouts").then(/* ... */); }, []);

// ❌ WRONG — a Route Handler that serves data
// src/app/api/workouts/route.ts
export async function GET() { /* ... */ }
```

## 2. Database Queries via `/data` Helpers ONLY

- **Every** database query MUST live in a helper function inside the `src/data/` directory (e.g. `src/data/workouts.ts`, `src/data/exercises.ts`).
- Server Components call these helpers. They **never** import `db` and query directly.
- Helpers MUST use **Drizzle ORM** (query builder or relational queries) against the schema in `src/db/schema.ts`.
- **DO NOT USE RAW SQL.** No `sql\`...\`` template queries, no `db.execute(...)` with hand-written SQL, no direct `neon()` calls.

## 3. Users Can ONLY Access Their Own Data

> ⚠️ **A logged-in user must ONLY ever be able to read or modify their OWN data. Never anyone else's. This is incredibly important.**

- Every helper MUST obtain the current user ID itself from Clerk (`auth()` from `@clerk/nextjs/server`) — **never** accept a `userId` as a parameter from the caller.
- If there is no signed-in user, throw (or return nothing) — never run an unscoped query.
- **Every** query MUST filter by `userId` (e.g. `eq(workouts.userId, userId)`). When fetching a record by ID, filter by **both** the ID **and** the `userId`.
- For child tables without a `userId` column (e.g. `workoutExercises`, `sets`), scope the query through the owning parent (join/relation to `workouts` filtered by `userId`).

```ts
// ✅ CORRECT — src/data/workouts.ts
import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { workouts } from "@/db/schema";

export async function getWorkoutById(workoutId: number) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const [workout] = await db
    .select()
    .from(workouts)
    .where(and(eq(workouts.id, workoutId), eq(workouts.userId, userId)));

  return workout ?? null;
}
```

```ts
// ❌ WRONG — userId passed in by the caller (can be spoofed / misused)
export async function getWorkouts(userId: string) { /* ... */ }

// ❌ WRONG — fetching by ID without scoping to the current user
await db.select().from(workouts).where(eq(workouts.id, workoutId));

// ❌ WRONG — raw SQL
await db.execute(sql`SELECT * FROM workouts WHERE id = ${workoutId}`);
```

## Checklist

Before merging any code that reads data, confirm:

- [ ] Data is fetched in a Server Component — not a Route Handler, not a Client Component.
- [ ] The query lives in a helper in `src/data/`.
- [ ] The helper uses Drizzle ORM — no raw SQL.
- [ ] The helper gets `userId` from `auth()` and every query is scoped to it.
