export type Priority = "low" | "medium" | "high";

export interface Todo {
  id: string;
  text: string;
  completed: boolean;
  createdAt: number;
  priority: Priority;
  /** Local calendar date as YYYY-MM-DD, or null when unscheduled. */
  due: string | null;
  /** Epoch ms when the task was completed; null if active or completed before tracking began. */
  completedAt: number | null;
}

export const STORAGE_KEY = "todo-app.tasks.v1";
export const MAX_TEXT_LENGTH = 200;
export const PRIORITIES: readonly Priority[] = ["low", "medium", "high"];

/** Views selected from the sidebar or the stat cards. */
export type Filter = "all" | "active" | "completed" | "today" | "upcoming";
export type SortMode = "manual" | "priority" | "due";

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

/** Local calendar date for a timestamp, as YYYY-MM-DD. */
export function dateKey(time: number | Date = Date.now()): string {
  const d = time instanceof Date ? time : new Date(time);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function isDateKey(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isPriority(value: unknown): value is Priority {
  return typeof value === "string" && (PRIORITIES as readonly string[]).includes(value);
}

/** Accepts tasks saved by earlier versions and fills in defaults for newer fields. */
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
    due: isDateKey(v.due) ? v.due : null,
    completedAt: typeof v.completedAt === "number" ? v.completedAt : null,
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
  due: string | null = null,
): Todo[] {
  const clean = normalizeText(text);
  if (!clean) return todos;
  const task: Todo = {
    id: createId(),
    text: clean,
    completed: false,
    createdAt: now,
    priority,
    due: isDateKey(due) ? due : null,
    completedAt: null,
  };
  return [task, ...todos];
}

export function updateTodoText(todos: Todo[], id: string, text: string): Todo[] {
  const clean = normalizeText(text);
  if (!clean) return todos;
  return todos.map((t) => (t.id === id ? { ...t, text: clean } : t));
}

export function setPriority(todos: Todo[], id: string, priority: Priority): Todo[] {
  return todos.map((t) => (t.id === id ? { ...t, priority } : t));
}

export function setDueDate(todos: Todo[], id: string, due: string | null): Todo[] {
  return todos.map((t) => (t.id === id ? { ...t, due: isDateKey(due) ? due : null } : t));
}

export function toggleTodo(todos: Todo[], id: string, now = Date.now()): Todo[] {
  return todos.map((t) => {
    if (t.id !== id) return t;
    const completed = !t.completed;
    return { ...t, completed, completedAt: completed ? now : null };
  });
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

export function filterTodos(todos: Todo[], filter: Filter, today = dateKey()): Todo[] {
  switch (filter) {
    case "active":
      return todos.filter((t) => !t.completed);
    case "completed":
      return todos.filter((t) => t.completed);
    case "today":
      return todos.filter((t) => !t.completed && t.due === today);
    case "upcoming":
      return todos.filter((t) => !t.completed && t.due !== null && t.due > today);
    default:
      return todos;
  }
}

const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

/** Returns a new ordered list for display. Only "manual" is the stored order. */
export function sortTodos(todos: Todo[], mode: SortMode): Todo[] {
  if (mode === "manual") return todos;
  const copy = [...todos];
  if (mode === "priority") {
    return copy.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
  }
  // Due date: earliest first, unscheduled last.
  return copy.sort((a, b) => {
    if (a.due === b.due) return 0;
    if (a.due === null) return 1;
    if (b.due === null) return -1;
    return a.due < b.due ? -1 : 1;
  });
}

export function getStats(todos: Todo[]): Stats {
  const total = todos.length;
  const done = todos.filter((t) => t.completed).length;
  const active = total - done;
  const highPending = todos.filter((t) => !t.completed && t.priority === "high").length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return { total, done, active, highPending, percent };
}

export function priorityCounts(todos: Todo[]): Record<Priority, number> {
  const counts: Record<Priority, number> = { low: 0, medium: 0, high: 0 };
  for (const t of todos) {
    if (!t.completed) counts[t.priority] += 1;
  }
  return counts;
}

/** Monday-first week containing `now`: true for each day that has at least one completion. */
export function weekCompletions(todos: Todo[], now = new Date()): boolean[] {
  const mondayIndex = (now.getDay() + 6) % 7;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - mondayIndex);
  const days: string[] = Array.from({ length: 7 }, (_, i) =>
    dateKey(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)),
  );
  const done = new Set(
    todos.filter((t) => t.completedAt !== null).map((t) => dateKey(t.completedAt as number)),
  );
  return days.map((d) => done.has(d));
}

/** Completions per day over the last `days` days, oldest first (for analytics charts). */
export function dailyCompletions(todos: Todo[], days = 7, now = new Date()): number[] {
  const counts = new Map<string, number>();
  for (const t of todos) {
    if (t.completedAt === null) continue;
    const key = dateKey(t.completedAt);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1 - i));
    return counts.get(dateKey(d)) ?? 0;
  });
}

/** Human label for a due date relative to `today`. */
export function dueLabel(due: string, today = dateKey()): string {
  if (due === today) return "Today";
  const t = new Date(`${today}T00:00:00`);
  const tomorrow = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1);
  if (due === dateKey(tomorrow)) return "Tomorrow";
  const d = new Date(`${due}T00:00:00`);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
