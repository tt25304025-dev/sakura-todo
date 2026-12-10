export interface Todo {
  id: string;
  text: string;
  completed: boolean;
  createdAt: number;
}

export const STORAGE_KEY = "todo-app.tasks.v1";

export type Filter = "all" | "active" | "completed";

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

function isTodo(value: unknown): value is Todo {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.text === "string" &&
    typeof v.completed === "boolean" &&
    typeof v.createdAt === "number"
  );
}

/** Loads tasks from storage. Corrupt or missing data yields an empty list. */
export function loadTodos(storage: Storage = localStorage): Todo[] {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isTodo) : [];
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

export function addTodo(todos: Todo[], text: string, now = Date.now()): Todo[] {
  const clean = normalizeText(text);
  if (!clean) return todos;
  return [{ id: createId(), text: clean, completed: false, createdAt: now }, ...todos];
}

export function updateTodoText(todos: Todo[], id: string, text: string): Todo[] {
  const clean = normalizeText(text);
  if (!clean) return todos;
  return todos.map((t) => (t.id === id ? { ...t, text: clean } : t));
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
