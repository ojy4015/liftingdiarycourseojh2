# UI Coding Standards

These standards apply to all UI code throughout this entire project.

## Components: shadcn/ui ONLY

- **ONLY shadcn/ui components may be used to build the UI in this project.**
- **ABSOLUTELY NO custom components may be created.** Do not create bespoke UI components, wrappers, or styled primitives of your own.
- If a piece of UI is needed, find the matching shadcn/ui component and use it. If it is not yet installed, add it with the shadcn CLI:

  ```bash
  npx shadcn@latest add <component>
  ```

- Compose pages directly from shadcn/ui components (e.g. `Button`, `Card`, `Input`, `Calendar`, `Popover`, `Table`, `Dialog`, etc.).
- Do not hand-roll replacements for anything shadcn/ui already provides (buttons, inputs, modals, dropdowns, date pickers, etc.).

## Date Formatting: date-fns

- All date formatting MUST be done with [`date-fns`](https://date-fns.org/).
- Do not use `toLocaleDateString`, `Intl.DateTimeFormat`, moment, dayjs, or manual string building for display dates.
- Dates must be displayed with an ordinal day, abbreviated month, and full year:

  | Date       | Display       |
  | ---------- | ------------- |
  | 2025-09-01 | `1st Sep 2025` |
  | 2025-08-02 | `2nd Aug 2025` |
  | 2026-01-03 | `3rd Jan 2026` |
  | 2024-06-04 | `4th Jun 2024` |

- Use the format string `"do MMM yyyy"`:

  ```ts
  import { format } from "date-fns";

  format(date, "do MMM yyyy"); // e.g. "1st Sep 2025"
  ```
