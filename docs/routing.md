# Routing Standards

This app uses the **Next.js App Router**. These standards are **non-negotiable**.

## 1. All App Routes Live Under `/dashboard`

- Every feature page **MUST** live under `src/app/dashboard/`, so its URL starts with `/dashboard`.
- **DO NOT** create top-level feature routes such as `/workout` or `/settings`.
- The only routes allowed outside `/dashboard` are the home page (`/`) and Clerk's `/sign-in` and `/sign-up` pages. Do not put app features on them.

| URL | File |
| --- | --- |
| `/dashboard` | `src/app/dashboard/page.tsx` |
| `/dashboard/workout/new` | `src/app/dashboard/workout/new/page.tsx` |
| `/dashboard/workout/[workoutId]` | `src/app/dashboard/workout/[workoutId]/page.tsx` |

```
❌ WRONG    src/app/workout/new/page.tsx            → /workout/new
✅ CORRECT  src/app/dashboard/workout/new/page.tsx  → /dashboard/workout/new
```

## 2. `/dashboard` and All Sub-Pages Are Protected

`/dashboard` and everything below it is accessible **only to logged-in users**. There are no public pages under `/dashboard`.

Route protection is done in the **Next.js middleware**, using Clerk:

> ⚠️ **Next.js 16 renamed `middleware.ts` to `proxy.ts`.** The middleware for this app is `src/proxy.ts`. **DO NOT** create a `middleware.ts`.

```ts
// src/proxy.ts
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher(["/dashboard(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) await auth.protect();
});
```

- The `/dashboard(.*)` matcher already covers every sub-page. New routes under `/dashboard` need **no** middleware changes.
- **DO NOT** narrow this matcher, add exceptions to it, or exclude `/dashboard` paths from `config.matcher`.
- **DO NOT** use a layout or a client-side check (`useAuth`, `useEffect` redirects) as route protection.
- Middleware does **not** replace the `auth()` checks in data helpers and Server Actions. See [`auth.md`](./auth.md).

## 3. Dynamic Routes

- Type page props with the global `PageProps<"/route">` helper. `params` is a **Promise** and must be awaited.
- Because `cacheComponents` is enabled, await `params` inside a component wrapped in `<Suspense>`.
- Validate params before using them, and call `notFound()` for invalid IDs or records that don't exist or don't belong to the user.

```tsx
async function WorkoutContent({ params }: { params: Promise<{ workoutId: string }> }) {
  const { workoutId } = await params;
  const id = Number(workoutId);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const workout = await getWorkoutById(id); // scoped to the current user
  if (!workout) notFound();
  // ...
}

export default function Page({ params }: PageProps<"/dashboard/workout/[workoutId]">) {
  return (
    <Suspense fallback={null}>
      <WorkoutContent params={params} />
    </Suspense>
  );
}
```

## Checklist

Before merging any code that adds or changes a route, confirm:

- [ ] The route lives under `src/app/dashboard/`.
- [ ] `src/proxy.ts` still protects `/dashboard(.*)`, with no exceptions.
- [ ] No `middleware.ts` was created.
- [ ] Data helpers and Server Actions still do their own `auth()` checks.
- [ ] Dynamic params are awaited inside `<Suspense>` and validated, with `notFound()` for missing records.
