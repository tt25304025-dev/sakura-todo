import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import {
  addTodo,
  clearCompleted,
  deleteTodo,
  filterTodos,
  getStats,
  loadTodos,
  normalizeText,
  reorderTodos,
  saveTodos,
  setPriority,
  STORAGE_KEY,
  toggleTodo,
  updateTodoText,
  type Todo,
} from "./todo.ts";

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  getItem(k: string) {
    return this.map.get(k) ?? null;
  }
  key(i: number) {
    return [...this.map.keys()][i] ?? null;
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
  setItem(k: string, v: string) {
    this.map.set(k, String(v));
  }
}

describe("normalizeText", () => {
  it("trims and collapses whitespace", () => {
    expect(normalizeText("  buy   milk \n now ")).toBe("buy milk now");
  });
  it("rejects blank input", () => {
    expect(normalizeText("   ")).toBeNull();
  });
});

describe("task operations", () => {
  let todos: Todo[];
  beforeEach(() => {
    todos = addTodo([], "first", "medium", 1);
    todos = addTodo(todos, "second", "high", 2);
  });

  it("adds new tasks to the top, incomplete, with a priority", () => {
    expect(todos[0].text).toBe("second");
    expect(todos[0].completed).toBe(false);
    expect(todos[0].priority).toBe("high");
    expect(todos).toHaveLength(2);
  });

  it("defaults the priority to medium", () => {
    expect(addTodo([], "plain")[0].priority).toBe("medium");
  });

  it("ignores empty additions", () => {
    expect(addTodo(todos, "   ")).toBe(todos);
  });

  it("edits text and ignores blank edits", () => {
    const id = todos[0].id;
    expect(updateTodoText(todos, id, "renamed")[0].text).toBe("renamed");
    expect(updateTodoText(todos, id, "  ")[0].text).toBe("second");
  });

  it("changes priority", () => {
    const id = todos[0].id;
    expect(setPriority(todos, id, "low")[0].priority).toBe("low");
  });

  it("toggles completion", () => {
    const id = todos[1].id;
    expect(toggleTodo(todos, id)[1].completed).toBe(true);
    expect(toggleTodo(toggleTodo(todos, id), id)[1].completed).toBe(false);
  });

  it("deletes a task", () => {
    expect(deleteTodo(todos, todos[0].id)).toHaveLength(1);
  });

  it("clears only completed tasks", () => {
    const next = toggleTodo(todos, todos[0].id);
    const cleared = clearCompleted(next);
    expect(cleared).toHaveLength(1);
    expect(cleared[0].text).toBe("first");
  });

  it("filters by status", () => {
    const next = toggleTodo(todos, todos[0].id);
    expect(filterTodos(next, "all")).toHaveLength(2);
    expect(filterTodos(next, "active").map((t) => t.text)).toEqual(["first"]);
    expect(filterTodos(next, "completed").map((t) => t.text)).toEqual(["second"]);
  });

  it("reorders tasks to a target index", () => {
    const ids = todos.map((t) => t.id);
    const three = addTodo(todos, "third", "low", 3);
    const moved = reorderTodos(three, three[2].id, 0);
    expect(moved[0].text).toBe("first");
    expect(moved.map((t) => t.id)).toContain(ids[0]);
    expect(reorderTodos(three, "missing", 0)).toBe(three);
  });

  it("clamps out-of-range reorder indexes", () => {
    const first = todos[0].id;
    expect(reorderTodos(todos, first, 99).at(-1)!.id).toBe(first);
    expect(reorderTodos(todos, todos[1].id, -5)[0].id).toBe(todos[1].id);
  });
});

describe("stats", () => {
  it("summarises counts, progress and high-priority work", () => {
    let todos = addTodo([], "a", "high", 1);
    todos = addTodo(todos, "b", "low", 2);
    todos = addTodo(todos, "c", "high", 3);
    todos = toggleTodo(todos, todos[0].id);
    expect(getStats(todos)).toEqual({
      total: 3,
      done: 1,
      active: 2,
      highPending: 1,
      percent: 33,
    });
  });

  it("returns zeros for an empty list", () => {
    expect(getStats([])).toEqual({ total: 0, done: 0, active: 0, highPending: 0, percent: 0 });
  });
});

describe("localStorage persistence", () => {
  let storage: MemoryStorage;
  beforeEach(() => {
    storage = new MemoryStorage();
  });

  it("round-trips tasks", () => {
    const todos = addTodo([], "persist me", "high", 5);
    saveTodos(todos, storage);
    expect(loadTodos(storage)).toEqual(todos);
  });

  it("returns an empty list when nothing is stored", () => {
    expect(loadTodos(storage)).toEqual([]);
  });

  it("recovers from corrupt JSON", () => {
    storage.setItem(STORAGE_KEY, "{not json");
    expect(loadTodos(storage)).toEqual([]);
  });

  it("migrates tasks saved before priorities existed", () => {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify([{ id: "old", text: "legacy", completed: true, createdAt: 1 }]),
    );
    const [task] = loadTodos(storage);
    expect(task).toEqual({
      id: "old",
      text: "legacy",
      completed: true,
      createdAt: 1,
      priority: "medium",
      due: null,
      completedAt: null,
    });
  });

  it("drops malformed entries but keeps valid ones", () => {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        { id: "a", text: "ok", completed: false, createdAt: 1 },
        { id: "b", text: 42 },
        null,
      ]),
    );
    expect(loadTodos(storage).map((t) => t.id)).toEqual(["a"]);
  });

  it("does not throw when storage rejects writes", () => {
    const failing = new MemoryStorage();
    vi.spyOn(failing, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    expect(() => saveTodos(addTodo([], "x"), failing)).not.toThrow();
  });
});
