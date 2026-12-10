export type Priority = "low" | "medium" | "high";

export interface Todo {
  id: string;
  text: string;
  completed: boolean;
  createdAt: number;
  priority: Priority;
}

export const STORAGE_KEY = "todo-app.tasks.v1";
export const MAX_TEXT_LENGTH = 200;
export const PRIORITIES: readonly Priority[] = ["low", "medium", "high"];

export type Filter = "all" | "active" | "completed";

export interface Stats {
  total: number;
  done: number;
  active: number;
  highPending: number;
  percent: number;
}

export function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Trims input and returns null when there is nothing meaningful to save. */
export function normalizeText(text: string): string | null {
  const trimmed = text.trim().replace(/\s+/g, " ");
  return trimmed.length > 0 ? trimmed : null;
}

function isPriority(value: unknown): value is Priority {
  return typeof value === "string" && (PRIORITIES as readonly string[]).includes(value);
}

/** Accepts tasks saved before priorities existed and fills in the default. */
function parseTodo(value: unknown): Todo | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  if (
    typeof v.id !== "string" ||
    typeof v.text !== "string" ||
    typeof v.completed !== "boolean" ||
    typeof v.createdAt !== "number"
  ) {
    return null;
  }
  return {
    id: v.id,
    text: v.text,
    completed: v.completed,
    createdAt: v.createdAt,
    priority: isPriority(v.priority) ? v.priority : "medium",
  };
}

/** Loads tasks from storage. Corrupt or missing data yields an empty list. */
export function loadTodos(storage: Storage = localStorage): Todo[] {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(parseTodo).filter((t): t is Todo => t !== null);
  } catch {
    return [];
  }
}

export function saveTodos(todos: Todo[], storage: Storage = localStorage): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(todos));
  } catch {
    // Storage may be full or unavailable (e.g. private mode); keep the app usable.
  }
}

export function addTodo(
  todos: Todo[],
  text: string,
  priority: Priority = "medium",
  now = Date.now(),
): Todo[] {
  const clean = normalizeText(text);
  if (!clean) return todos;
  return [{ id: createId(), text: clean, completed: false, createdAt: now, priority }, ...todos];
}

export function updateTodoText(todos: Todo[], id: string, text: string): Todo[] {
  const clean = normalizeText(text);
  if (!clean) return todos;
  return todos.map((t) => (t.id === id ? { ...t, text: clean } : t));
}

export function setPriority(todos: Todo[], id: string, priority: Priority): Todo[] {
  return todos.map((t) => (t.id === id ? { ...t, priority } : t));
}

export function toggleTodo(todos: Todo[], id: string): Todo[] {
  return todos.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t));
}

export function deleteTodo(todos: Todo[], id: string): Todo[] {
  return todos.filter((t) => t.id !== id);
}

export function clearCompleted(todos: Todo[]): Todo[] {
  return todos.filter((t) => !t.completed);
}

/** Moves the task with `id` so it sits at `toIndex` in the full list. */
export function reorderTodos(todos: Todo[], id: string, toIndex: number): Todo[] {
  const from = todos.findIndex((t) => t.id === id);
  if (from === -1) return todos;
  const next = [...todos];
  const [moved] = next.splice(from, 1);
  next.splice(Math.max(0, Math.min(toIndex, next.length)), 0, moved);
  return next;
}

export function filterTodos(todos: Todo[], filter: Filter): Todo[] {
  switch (filter) {
    case "active":
      return todos.filter((t) => !t.completed);
    case "completed":
      return todos.filter((t) => t.completed);
    default:
      return todos;
  }
}

export function getStats(todos: Todo[]): Stats {
  const total = todos.length;
  const done = todos.filter((t) => t.completed).length;
  const active = total - done;
  const highPending = todos.filter((t) => !t.completed && t.priority === "high").length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return { total, done, active, highPending, percent };
}
