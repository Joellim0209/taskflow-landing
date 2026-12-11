export type TaskFilter = "all" | "active" | "completed";

export interface Task {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  createdAt: number;
}

export const STORAGE_KEY = "taskflow.tasks.v1";

export const SEED_TASKS: Task[] = [
  {
    id: "seed-1",
    title: "Review onboarding flow with design",
    description:
      "Walk through desktop and 375px mobile states before locking the backend schema.",
    completed: false,
    createdAt: 1733890000000,
  },
  {
    id: "seed-2",
    title: "Validate inline task editing and delete guard",
    description:
      "Confirm edits trim cleanly and accidental deletes require explicit confirmation.",
    completed: false,
    createdAt: 1733886400000,
  },
  {
    id: "seed-3",
    title: "Collect team feedback on filter tabs",
    description: "",
    completed: false,
    createdAt: 1733882800000,
  },
  {
    id: "seed-4",
    title: "Share Vercel preview link with the team",
    description: "Send prototype URL for async UX testing before sprint planning.",
    completed: true,
    createdAt: 1733879200000,
  },
];

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `task-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function isValidTask(value: unknown): value is Task {
  if (!value || typeof value !== "object") return false;
  const t = value as Record<string, unknown>;
  return (
    typeof t.id === "string" &&
    typeof t.title === "string" &&
    t.title.trim().length > 0 &&
    typeof t.description === "string" &&
    typeof t.completed === "boolean" &&
    typeof t.createdAt === "number"
  );
}

export function addTask(
  tasks: Task[],
  title: string,
  description = "",
): Task[] {
  const cleanTitle = title.trim();
  if (!cleanTitle) return tasks;

  const newTask: Task = {
    id: generateId(),
    title: cleanTitle,
    description: description.trim(),
    completed: false,
    createdAt: Date.now(),
  };
  return [newTask, ...tasks];
}

export function updateTask(
  tasks: Task[],
  id: string,
  updates: { title: string; description?: string },
): Task[] {
  const cleanTitle = updates.title.trim();
  if (!cleanTitle) return tasks;

  const cleanDescription = (updates.description ?? "").trim();
  return tasks.map((task) =>
    task.id === id
      ? { ...task, title: cleanTitle, description: cleanDescription }
      : task,
  );
}

export function toggleTask(tasks: Task[], id: string): Task[] {
  return tasks.map((task) =>
    task.id === id ? { ...task, completed: !task.completed } : task,
  );
}

export function deleteTask(tasks: Task[], id: string): Task[] {
  return tasks.filter((task) => task.id !== id);
}

export function filterTasks(tasks: Task[], filter: TaskFilter): Task[] {
  if (filter === "active") return tasks.filter((t) => !t.completed);
  if (filter === "completed") return tasks.filter((t) => t.completed);
  return tasks;
}

export function getTaskCounts(tasks: Task[]): Record<TaskFilter, number> {
  const completed = tasks.filter((t) => t.completed).length;
  return {
    all: tasks.length,
    active: tasks.length - completed,
    completed,
  };
}

// shortcut: client-only localStorage persistence with no cross-device sync; replace with API/DB calls once backend is ready
export function loadTasks(storage?: Pick<Storage, "getItem">): Task[] {
  const target =
    storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
  if (!target) return SEED_TASKS.map((t) => ({ ...t }));

  try {
    const raw = target.getItem(STORAGE_KEY);
    if (raw === null) return SEED_TASKS.map((t) => ({ ...t }));
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return SEED_TASKS.map((t) => ({ ...t }));
    return parsed.filter(isValidTask);
  } catch {
    return SEED_TASKS.map((t) => ({ ...t }));
  }
}

export function saveTasks(
  tasks: Task[],
  storage?: Pick<Storage, "setItem">,
): boolean {
  const target =
    storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
  if (!target) return false;

  try {
    target.setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch {
    return false;
  }
}
