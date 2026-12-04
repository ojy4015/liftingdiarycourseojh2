# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

No test suite is configured yet.

## Gotchas

- **Tailwind CSS 4** has no `tailwind.config.*` file; config lives in `src/app/globals.css`
- `LayoutProps<Pathname>` (Next.js 16) replaces the old `{ children: React.ReactNode }` pattern for layout props
- `cacheComponents` and `partialPrefetching` are enabled in `next.config.ts`
- Read `node_modules/next/dist/docs/` for the authoritative API reference before making assumptions about Next.js behavior
