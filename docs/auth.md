# Auth Standards

This app uses **[Clerk](https://clerk.com)** (`@clerk/nextjs`) for **all** authentication. These standards are **non-negotiable**.

## 1. Clerk Is the Only Auth Provider

- **DO NOT** build custom auth: no hand-rolled sessions, cookies, JWTs, password hashing, or login forms.
- **DO NOT** add another auth library (NextAuth/Auth.js, Lucia, Better Auth, Neon Auth, Supabase Auth, etc.).
- **DO NOT** create a `users` table to mirror credentials. The Clerk `userId` (a string like `user_...`) is the user's identity; store it in a `userId` column on owned records.

## 2. Imports

| Where | Import from |
| --- | --- |
| Server Components, `src/data/` helpers, Server Actions, `src/proxy.ts` | `@clerk/nextjs/server` (`auth`, `currentUser`, `clerkMiddleware`, `createRouteMatcher`) |
| UI components (`<SignIn />`, `<UserButton />`, `<Show />`, `ClerkProvider`, ...) | `@clerk/nextjs` |

- **Never** import from `@clerk/nextjs/server` in a Client Component.

## 3. Setup (already in place — keep it this way)

- **`ClerkProvider`** wraps the app in `src/app/layout.tsx`. Do not add a second provider.
- **Middleware** lives in `src/proxy.ts` (Next.js 16 renamed `middleware.ts` → `proxy.ts`) and uses `clerkMiddleware()`. Do not create a `middleware.ts`.
- **Sign-in / sign-up pages** are Clerk's prebuilt `<SignIn />` / `<SignUp />` components in catch-all routes: `src/app/sign-in/[[...sign-in]]/page.tsx` and `src/app/sign-up/[[...sign-up]]/page.tsx`.
- **Keys** live in `.env.local` (`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`). Never hardcode or commit them. `CLERK_SECRET_KEY` must never be exposed to the client.
- Because `cacheComponents` is enabled, wrap Clerk components that read request data (`<SignIn />`, `<SignUp />`, `<Show />`, `<UserButton />`) in `<Suspense>`, as done in the layout and sign-in pages.

## 4. Getting the Current User (Server Side)

- Use `await auth()` to get the `userId`. Use `currentUser()` only when you need profile fields (name, email, avatar) — it makes a network call.
- Always handle the signed-out case explicitly.

```ts
// ✅ CORRECT — in a src/data/ helper
import { auth } from "@clerk/nextjs/server";

export async function getWorkouts() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  // ...query scoped to userId
}
```

```tsx
// ✅ CORRECT — protecting a page
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export default async function Page() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");
  // ...
}
```

## 5. Authorization: Users Only Touch Their Own Data

> ⚠️ **The `userId` MUST always come from `auth()` on the server. Never trust a `userId` from props, params, search params, form data, or the request body.**

- `src/data/` helpers call `auth()` themselves — they **never** take `userId` as an argument (see [`data-fetching.md`](./data-fetching.md)).
- Every query and mutation is filtered by the current `userId`. Fetching/updating/deleting by ID filters by **both** the ID and `userId`.
- **Server Actions** are public endpoints: every action MUST call `auth()` and reject if there is no user, even if the calling page is already protected.

```ts
// ❌ WRONG — trusting a client-supplied user id
export async function deleteWorkout(userId: string, workoutId: number) { /* ... */ }
```

## 6. Route Protection

- Protect routes in `src/proxy.ts` with `createRouteMatcher` + `auth.protect()` when a whole section requires sign-in:

```ts
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher(["/dashboard(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) await auth.protect();
});
```

- Middleware protection is a convenience, **not** a replacement for the `auth()` checks in data helpers and Server Actions. Always check in both places.

## 7. Client-Side Auth UI

- Use Clerk's components for auth UI: `<SignInButton />`, `<SignUpButton />`, `<UserButton />`, and `<Show when="signed-in" | "signed-out">` for conditional rendering.
- **Do not** build custom sign-in/sign-up/profile forms.
- Client-side hooks (`useUser`, `useAuth`) are for **display only** (e.g. showing a name). Never use them to gate data access or to pass a `userId` to the server.

## Checklist

Before merging any code that touches auth, confirm:

- [ ] Clerk is the only auth mechanism used — no custom sessions or other auth libraries.
- [ ] `userId` comes from `auth()` on the server, never from the client.
- [ ] Every data helper and Server Action checks for a signed-in user.
- [ ] Every query is scoped to the current `userId`.
- [ ] Auth UI uses Clerk's prebuilt components, wrapped in `<Suspense>` where needed.
- [ ] No Clerk secrets are hardcoded or exposed to the client.
