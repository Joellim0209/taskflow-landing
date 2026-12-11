# TaskFlow — One-Page Implementation Plan

## 1. Files Created / Updated

| File | Purpose |
| --- | --- |
| `src/lib/tasks.ts` | `Task` & `TaskFilter` types, 4 seed tasks, pure CRUD/filter/count helpers, and safe `localStorage` read/write functions. |
| `src/lib/tasks.test.ts` | Zero-dependency `node:test` unit tests for CRUD validation, filtering/counts, and `localStorage` edge cases (first visit, empty list, corrupt JSON, write failure). |
| `src/components/TaskFlowApp.tsx` | Client component containing the external `localStorage` store hook, add-task composer, filter tabs, task list with inline editing, and delete confirmation dialog. |
| `src/app/page.tsx` | App Router entry page rendering `<TaskFlowApp />`. |
| `src/app/layout.tsx` | Root layout with `Geist` / `Geist_Mono` fonts, page metadata, and light-mode body styling (`bg-zinc-50 text-zinc-900`). |
| `src/app/globals.css` | Minimal Tailwind CSS v4 import and font theme tokens (light mode only). |
| `package.json` & `tsconfig.json` | Adds `npm test` script (`node --test src/lib/tasks.test.ts`) and enables `allowImportingTsExtensions` for type-checking `.ts` test imports. |

---

## 2. `Task` Data Model

```ts
export type TaskFilter = "all" | "active" | "completed";

export interface Task {
  id: string;          // crypto.randomUUID() (with timestamp+random fallback)
  title: string;       // required, trimmed non-empty string
  description: string; // optional, trimmed string ("" when omitted)
  completed: boolean;  // false on creation
  createdAt: number;   // epoch milliseconds (Date.now())
}
```

- **Validation:** `addTask` and `updateTask` trim both `title` and `description` and reject blank titles.
- **First-visit seed:** 4 realistic prototype tasks (`SEED_TASKS`, 3 active + 1 completed, including one without a description) load when no saved key exists.

---

## 3. React State Management

- **Persisted task list (`useSyncExternalStore`):**
  - A lightweight module-level store in `TaskFlowApp.tsx` holds `cachedTasks` and a `Set` of subscriber listeners.
  - `getServerSnapshot()` returns `null` during SSR (rendering a clean loading skeleton), while `getSnapshot()` lazily reads `loadTasks()` on the client. This avoids SSR/client hydration mismatches and avoids `setState` inside `useEffect`.
  - Every mutation (`addTask`, `updateTask`, `toggleTask`, `deleteTask`) runs through `commitTasks()`, which updates `cachedTasks`, persists to `localStorage`, and notifies subscribers.
  - A `window` `storage` event listener keeps open tabs in sync when `STORAGE_KEY` changes.
- **Transient UI state (`useState` in `TaskFlowApp`):**
  - `filter`: `"all" | "active" | "completed"` (defaults to `"all"`; switches to `"all"` when adding a task while viewing `"completed"`).
  - Composer state: `newTitle`, `newDescription`, `createError`.
  - Inline edit state: `editingId`, `editTitle`, `editDescription`, `editError`.
  - Delete confirmation state: `pendingDelete: Task | null` + `cancelDeleteRef` for dialog focus management and `Escape`-to-close.
  - `storageWarning`: boolean banner shown if `localStorage.setItem` fails.

---

## 4. `localStorage` Read & Write Strategy

- **Key:** `taskflow.tasks.v1` (`STORAGE_KEY`).
- **Read (`loadTasks`):**
  - If `localStorage.getItem(STORAGE_KEY)` is `null` (first visit), returns a fresh copy of `SEED_TASKS`.
  - If present, parses JSON inside `try/catch`, verifies it is an array, and filters entries through a runtime `isValidTask` type guard so corrupted data falls back safely without crashing.
  - If the user deletes every task, `[]` is stored (`"[]"` is not `null`), so refreshing stays empty rather than re-seeding defaults.
- **Write (`saveTasks`):**
  - Serializes the full `Task[]` array via `JSON.stringify` inside `try/catch` and returns `true` on success or `false` if storage is unavailable or quota-exceeded (triggering a non-blocking warning banner).
  - Marked with a `// shortcut:` comment noting this is client-only prototype persistence to be replaced when a backend database is introduced.

---

## 5. Component Breakdown

Everything lives in one cohesive client component (`TaskFlowApp`) to keep the prototype minimal and easy to follow without premature component splitting:

1. **Header:** TaskFlow icon, wordmark, "Prototype" badge, local-storage note, and live `X of Y done` counter.
2. **Add Task Composer (`<form>`):** Required title input, optional 2-row description textarea, inline validation error, and "Add task" submit button.
3. **Filter Bar (`role="tablist"`):** Segmented `All` / `Active` / `Completed` tabs with `tabular-nums` count pills; full-width equal segments on 375px mobile, compact inline on desktop.
4. **Task List (`<ul>`):**
   - **Read row:** Accessible checkbox toggle (`aria-pressed`), `break-words` title (strikethrough when completed), optional description, and Edit / Delete icon buttons.
   - **Inline edit row:** Replaces the row in place with Title input, Description textarea, validation error, Cancel (also `Escape`), and Save changes buttons.
   - **Empty / loading states:** Contextual empty messages per filter tab and an SSR loading skeleton.
5. **Delete Confirmation Dialog (`role="dialog"`, `aria-modal="true"`):** Modal naming the task to be removed, auto-focusing Cancel, closable via `Escape` or backdrop click, with explicit "Delete task" confirmation.

---

## 6. Verification

- `npm test` — unit tests for CRUD, filtering/counts, and `localStorage` edge cases.
- `npm run lint` — ESLint (`eslint-config-next`).
- `npm run build` — Next.js production build & TypeScript check.
- Browser check at desktop and `375px` mobile widths (add, edit, delete confirmation, complete/incomplete, filters, and reload persistence).
