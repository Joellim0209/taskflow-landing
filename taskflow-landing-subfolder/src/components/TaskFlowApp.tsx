"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import {
  STORAGE_KEY,
  addTask,
  deleteTask,
  filterTasks,
  getTaskCounts,
  loadTasks,
  saveTasks,
  toggleTask,
  updateTask,
  type Task,
  type TaskFilter,
} from "@/lib/tasks";

const FILTERS: { id: TaskFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "completed", label: "Completed" },
];

// Client-side external store backed by localStorage to avoid SSR hydration mismatches.
let cachedTasks: Task[] | null = null;
const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      cachedTasks = loadTasks();
      emitChange();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): Task[] {
  if (cachedTasks === null) {
    cachedTasks = loadTasks();
  }
  return cachedTasks;
}

function getServerSnapshot(): Task[] | null {
  return null;
}

function commitTasks(updater: (current: Task[]) => Task[]): boolean {
  const next = updater(getSnapshot());
  cachedTasks = next;
  const saved = saveTasks(next);
  emitChange();
  return saved;
}

export function TaskFlowApp() {
  const tasks = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [storageWarning, setStorageWarning] = useState(false);

  // New task form state
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [createError, setCreateError] = useState("");

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editError, setEditError] = useState("");

  // Delete confirmation modal state
  const [pendingDelete, setPendingDelete] = useState<Task | null>(null);
  const cancelDeleteRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!pendingDelete) return;
    cancelDeleteRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPendingDelete(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pendingDelete]);

  function applyUpdate(updater: (current: Task[]) => Task[]) {
    const saved = commitTasks(updater);
    setStorageWarning(!saved);
  }

  function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (!newTitle.trim()) {
      setCreateError("Please enter a task title.");
      return;
    }
    applyUpdate((current) => addTask(current, newTitle, newDescription));
    setNewTitle("");
    setNewDescription("");
    setCreateError("");
    if (filter === "completed") setFilter("all");
  }

  function startEditing(task: Task) {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditDescription(task.description);
    setEditError("");
  }

  function cancelEditing() {
    setEditingId(null);
    setEditTitle("");
    setEditDescription("");
    setEditError("");
  }

  function handleSaveEdit(event: FormEvent, id: string) {
    event.preventDefault();
    if (!editTitle.trim()) {
      setEditError("Task title cannot be empty.");
      return;
    }
    applyUpdate((current) =>
      updateTask(current, id, {
        title: editTitle,
        description: editDescription,
      }),
    );
    cancelEditing();
  }

  function handleToggle(id: string) {
    applyUpdate((current) => toggleTask(current, id));
  }

  function confirmDelete() {
    if (!pendingDelete) return;
    const targetId = pendingDelete.id;
    applyUpdate((current) => deleteTask(current, targetId));
    if (editingId === targetId) cancelEditing();
    setPendingDelete(null);
  }

  const counts = tasks ? getTaskCounts(tasks) : { all: 0, active: 0, completed: 0 };
  const visibleTasks = tasks ? filterTasks(tasks, filter) : [];

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
        {/* Header */}
        <header className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs"
              aria-hidden="true"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-semibold tracking-tight text-zinc-950">
                  TaskFlow
                </h1>
                <span className="rounded-full border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-500">
                  Prototype
                </span>
              </div>
              <p className="text-xs text-zinc-500">
                Saved locally in this browser
              </p>
            </div>
          </div>

          {tasks && (
            <p className="shrink-0 text-xs font-medium text-zinc-500 tabular-nums">
              {counts.completed} of {counts.all} done
            </p>
          )}
        </header>

        {storageWarning && (
          <div
            role="status"
            className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800"
          >
            Changes could not be saved to browser storage. They will stay active
            until you reload this tab.
          </div>
        )}

        {/* Add Task Composer */}
        <form
          onSubmit={handleCreate}
          noValidate
          className="mb-6 rounded-xl border border-zinc-200 bg-white p-3.5 shadow-xs transition-shadow focus-within:border-indigo-500/60 focus-within:ring-2 focus-within:ring-indigo-500/15 sm:p-4"
        >
          <div className="space-y-2">
            <div>
              <label htmlFor="new-task-title" className="sr-only">
                Task title
              </label>
              <input
                id="new-task-title"
                type="text"
                value={newTitle}
                onChange={(e) => {
                  setNewTitle(e.target.value);
                  if (createError) setCreateError("");
                }}
                placeholder="Add a new task…"
                aria-invalid={Boolean(createError)}
                aria-describedby={createError ? "create-task-error" : undefined}
                className="w-full bg-transparent text-sm font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="new-task-description" className="sr-only">
                Task description (optional)
              </label>
              <textarea
                id="new-task-description"
                rows={2}
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Add a description (optional)"
                className="w-full resize-none bg-transparent text-sm text-zinc-600 placeholder:text-zinc-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3 border-t border-zinc-100 pt-3">
            <div className="min-h-4 text-xs text-red-600" id="create-task-error">
              {createError}
            </div>
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 active:bg-indigo-800"
            >
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M8 3.5v9M3.5 8h9" />
              </svg>
              Add task
            </button>
          </div>
        </form>

        {/* Filter Bar */}
        <div className="mb-4 flex items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Filter tasks"
            className="inline-flex w-full rounded-lg border border-zinc-200/80 bg-zinc-100/80 p-1 sm:w-auto"
          >
            {FILTERS.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors sm:flex-none sm:px-3 ${
                    active
                      ? "bg-white text-zinc-950 shadow-xs"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none tabular-nums ${
                      active
                        ? "bg-indigo-50 text-indigo-700"
                        : "bg-zinc-200/70 text-zinc-500"
                    }`}
                  >
                    {counts[tab.id]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Task List */}
        <main aria-label="Tasks">
          {tasks === null ? (
            <div className="space-y-2.5" aria-busy="true" aria-label="Loading tasks">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="h-18 animate-pulse rounded-xl border border-zinc-200/70 bg-white"
                />
              ))}
            </div>
          ) : visibleTasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-200 bg-white/70 px-4 py-12 text-center">
              <p className="text-sm font-medium text-zinc-700">
                {filter === "all"
                  ? "No tasks yet"
                  : filter === "active"
                    ? "No active tasks"
                    : "No completed tasks"}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {filter === "all"
                  ? "Add your first task above to start testing TaskFlow."
                  : filter === "active"
                    ? "Everything is checked off."
                    : "Mark a task complete to see it here."}
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {visibleTasks.map((task) => {
                const isEditing = editingId === task.id;

                if (isEditing) {
                  return (
                    <li
                      key={task.id}
                      className="rounded-xl border border-indigo-300 bg-white p-3.5 shadow-xs ring-2 ring-indigo-500/15 sm:p-4"
                    >
                      <form
                        onSubmit={(e) => handleSaveEdit(e, task.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Escape") cancelEditing();
                        }}
                        noValidate
                        className="space-y-2.5"
                      >
                        <div>
                          <label
                            htmlFor={`edit-title-${task.id}`}
                            className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-zinc-500"
                          >
                            Title
                          </label>
                          <input
                            id={`edit-title-${task.id}`}
                            type="text"
                            autoFocus
                            value={editTitle}
                            onChange={(e) => {
                              setEditTitle(e.target.value);
                              if (editError) setEditError("");
                            }}
                            aria-invalid={Boolean(editError)}
                            className="w-full rounded-lg border border-zinc-200 bg-zinc-50/50 px-3 py-2 text-sm font-medium text-zinc-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`edit-desc-${task.id}`}
                            className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-zinc-500"
                          >
                            Description
                          </label>
                          <textarea
                            id={`edit-desc-${task.id}`}
                            rows={2}
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                            placeholder="Optional description"
                            className="w-full resize-none rounded-lg border border-zinc-200 bg-zinc-50/50 px-3 py-2 text-sm text-zinc-700 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
                          />
                        </div>

                        {editError && (
                          <p className="text-xs text-red-600">{editError}</p>
                        )}

                        <div className="flex items-center justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={cancelEditing}
                            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
                          >
                            Save changes
                          </button>
                        </div>
                      </form>
                    </li>
                  );
                }

                return (
                  <li
                    key={task.id}
                    className={`group rounded-xl border bg-white p-3.5 transition-colors sm:p-4 ${
                      task.completed
                        ? "border-zinc-200/70 bg-zinc-50/60"
                        : "border-zinc-200 hover:border-zinc-300"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => handleToggle(task.id)}
                        aria-pressed={task.completed}
                        aria-label={
                          task.completed
                            ? `Mark "${task.title}" as incomplete`
                            : `Mark "${task.title}" as complete`
                        }
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                          task.completed
                            ? "border-indigo-600 bg-indigo-600 text-white"
                            : "border-zinc-300 bg-white text-transparent hover:border-indigo-500"
                        }`}
                      >
                        <svg
                          className="h-3.5 w-3.5"
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                        </svg>
                      </button>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-medium leading-snug break-words ${
                            task.completed
                              ? "text-zinc-400 line-through"
                              : "text-zinc-900"
                          }`}
                        >
                          {task.title}
                        </p>
                        {task.description && (
                          <p
                            className={`mt-1 whitespace-pre-wrap text-xs leading-relaxed break-words ${
                              task.completed ? "text-zinc-400" : "text-zinc-500"
                            }`}
                          >
                            {task.description}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditing(task)}
                          aria-label={`Edit "${task.title}"`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                        >
                          <svg
                            className="h-4 w-4"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M11.3 2.7a1.5 1.5 0 0 1 2.1 2.1L5.8 12.4 2.5 13.5l1.1-3.3 7.7-7.5Z" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(task)}
                          aria-label={`Delete "${task.title}"`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                        >
                          <svg
                            className="h-4 w-4"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M2.5 4.5h11M6 4.5V3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M12.5 4.5l-.6 8.2a1.2 1.2 0 0 1-1.2 1.1H5.3a1.2 1.2 0 0 1-1.2-1.1l-.6-8.2" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </main>
      </div>

      {/* Delete Confirmation Dialog */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-[1px]"
          onClick={() => setPendingDelete(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            aria-describedby="delete-dialog-description"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-5 shadow-lg"
          >
            <h2
              id="delete-dialog-title"
              className="text-base font-semibold text-zinc-950"
            >
              Delete task?
            </h2>
            <p
              id="delete-dialog-description"
              className="mt-1.5 text-sm text-zinc-600 break-words"
            >
              “{pendingDelete.title}” will be permanently removed from this
              browser.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                ref={cancelDeleteRef}
                type="button"
                onClick={() => setPendingDelete(null)}
                className="rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
              >
                Delete task
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
