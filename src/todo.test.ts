import { describe, expect, it, beforeEach } from "vite-plus/test";
import {
  addTodo,
  clearCompleted,
  deleteTodo,
  filterTodos,
  loadTodos,
  normalizeText,
  saveTodos,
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
    todos = addTodo([], "first", 1);
    todos = addTodo(todos, "second", 2);
  });

  it("adds new tasks to the top, incomplete", () => {
    expect(todos[0].text).toBe("second");
    expect(todos[0].completed).toBe(false);
    expect(todos).toHaveLength(2);
  });

  it("ignores empty additions", () => {
    expect(addTodo(todos, "   ")).toBe(todos);
  });

  it("edits text and ignores blank edits", () => {
    const id = todos[0].id;
    expect(updateTodoText(todos, id, "renamed")[0].text).toBe("renamed");
    expect(updateTodoText(todos, id, "  ")[0].text).toBe("second");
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
});

describe("localStorage persistence", () => {
  let storage: MemoryStorage;
  beforeEach(() => {
    storage = new MemoryStorage();
  });

  it("round-trips tasks", () => {
    const todos = addTodo([], "persist me", 5);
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
    failing.setItem = () => {
      throw new Error("QuotaExceededError");
    };
    expect(() => saveTodos(addTodo([], "x"), failing)).not.toThrow();
  });
});
