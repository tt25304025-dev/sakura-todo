import "./style.css";
import {
  addTodo,
  clearCompleted,
  deleteTodo,
  filterTodos,
  loadTodos,
  normalizeText,
  saveTodos,
  toggleTodo,
  updateTodoText,
  type Filter,
  type Todo,
} from "./todo.ts";

let todos: Todo[] = loadTodos();
let filter: Filter = "all";
let editingId: string | null = null;

const app = document.querySelector<HTMLDivElement>("#app")!;

app.innerHTML = `
<main class="card">
  <header>
    <h1>Todo</h1>
    <p class="subtitle" id="summary"></p>
  </header>

  <form id="add-form" class="add-form" autocomplete="off">
    <input id="new-todo" type="text" placeholder="What needs to be done?" aria-label="New task" maxlength="200" />
    <button type="submit" class="btn btn-primary">Add</button>
  </form>

  <nav class="filters" aria-label="Filter tasks">
    <button type="button" data-filter="all" class="chip">All</button>
    <button type="button" data-filter="active" class="chip">Active</button>
    <button type="button" data-filter="completed" class="chip">Completed</button>
  </nav>

  <ul id="list" class="list" aria-live="polite"></ul>
  <p id="empty" class="empty" hidden></p>

  <footer>
    <button type="button" id="clear-completed" class="btn btn-ghost">Clear completed</button>
  </footer>
</main>
`;

const form = app.querySelector<HTMLFormElement>("#add-form")!;
const input = app.querySelector<HTMLInputElement>("#new-todo")!;
const list = app.querySelector<HTMLUListElement>("#list")!;
const empty = app.querySelector<HTMLParagraphElement>("#empty")!;
const summary = app.querySelector<HTMLParagraphElement>("#summary")!;
const clearBtn = app.querySelector<HTMLButtonElement>("#clear-completed")!;
const filterButtons = app.querySelectorAll<HTMLButtonElement>("[data-filter]");

function commit(next: Todo[]) {
  todos = next;
  saveTodos(todos);
  render();
}

function button(
  label: string,
  className: string,
  action: string,
  id: string,
  aria?: string,
): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = className;
  b.dataset.action = action;
  b.dataset.id = id;
  b.textContent = label;
  if (aria) b.setAttribute("aria-label", aria);
  return b;
}

function renderItem(todo: Todo): HTMLLIElement {
  const li = document.createElement("li");
  li.className = "item" + (todo.completed ? " done" : "");
  li.dataset.id = todo.id;

  if (editingId === todo.id) {
    const edit = document.createElement("input");
    edit.type = "text";
    edit.className = "edit-input";
    edit.value = todo.text;
    edit.maxLength = 200;
    edit.setAttribute("aria-label", "Edit task");
    edit.dataset.id = todo.id;
    li.append(
      edit,
      button("Save", "btn btn-small btn-primary", "save", todo.id),
      button("Cancel", "btn btn-small", "cancel", todo.id),
    );
    return li;
  }

  const check = document.createElement("input");
  check.type = "checkbox";
  check.className = "check";
  check.checked = todo.completed;
  check.dataset.action = "toggle";
  check.dataset.id = todo.id;
  check.setAttribute(
    "aria-label",
    `Mark "${todo.text}" as ${todo.completed ? "active" : "completed"}`,
  );

  const label = document.createElement("span");
  label.className = "text";
  label.textContent = todo.text;
  label.title = "Double-click to edit";
  label.dataset.action = "edit";
  label.dataset.id = todo.id;

  const actions = document.createElement("div");
  actions.className = "item-actions";
  actions.append(
    button("Edit", "icon-btn", "edit", todo.id, `Edit "${todo.text}"`),
    button("Delete", "icon-btn danger", "delete", todo.id, `Delete "${todo.text}"`),
  );

  li.append(check, label, actions);
  return li;
}

function render() {
  const visible = filterTodos(todos, filter);
  const remaining = todos.filter((t) => !t.completed).length;

  list.replaceChildren(...visible.map(renderItem));

  summary.textContent =
    todos.length === 0
      ? "Nothing here yet"
      : `${remaining} of ${todos.length} task${todos.length === 1 ? "" : "s"} left`;

  if (visible.length === 0) {
    empty.hidden = false;
    empty.textContent =
      todos.length === 0
        ? "Add your first task above."
        : filter === "completed"
          ? "No completed tasks yet."
          : filter === "active"
            ? "All done. Nice work!"
            : "No tasks match this filter.";
  } else {
    empty.hidden = true;
  }

  filterButtons.forEach((b) => {
    const active = b.dataset.filter === filter;
    b.classList.toggle("active", active);
    b.setAttribute("aria-pressed", String(active));
  });

  clearBtn.disabled = !todos.some((t) => t.completed);

  if (editingId) {
    const editInput = list.querySelector<HTMLInputElement>(".edit-input");
    editInput?.focus();
    editInput?.setSelectionRange(editInput.value.length, editInput.value.length);
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!normalizeText(input.value)) return;
  commit(addTodo(todos, input.value));
  input.value = "";
  input.focus();
});

function startEdit(id: string) {
  editingId = id;
  render();
}

function finishEdit(id: string, value: string | null) {
  editingId = null;
  if (value !== null && normalizeText(value)) {
    commit(updateTodoText(todos, id, value));
  } else {
    render();
  }
}

list.addEventListener("click", (e) => {
  const target = e.target as HTMLElement;
  const el = target.closest<HTMLElement>("[data-action]");
  if (!el) return;
  const id = el.dataset.id!;

  switch (el.dataset.action) {
    case "toggle":
      commit(toggleTodo(todos, id));
      break;
    case "edit":
      startEdit(id);
      break;
    case "delete":
      commit(deleteTodo(todos, id));
      break;
    case "save": {
      const value =
        list.querySelector<HTMLInputElement>(`.edit-input[data-id="${id}"]`)?.value ?? null;
      finishEdit(id, value);
      break;
    }
    case "cancel":
      finishEdit(id, null);
      break;
  }
});

list.addEventListener("dblclick", (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-action="edit"]');
  if (el) startEdit(el.dataset.id!);
});

list.addEventListener("keydown", (e) => {
  const target = e.target as HTMLElement;
  if (!target.classList.contains("edit-input")) return;
  const id = (target as HTMLInputElement).dataset.id!;
  if (e.key === "Enter") {
    e.preventDefault();
    finishEdit(id, (target as HTMLInputElement).value);
  } else if (e.key === "Escape") {
    e.preventDefault();
    finishEdit(id, null);
  }
});

// Clicking outside an open editor saves it, matching common todo app behaviour.
list.addEventListener("focusout", (e) => {
  const target = e.target as HTMLElement;
  if (!target.classList.contains("edit-input")) return;
  const related = (e as FocusEvent).relatedTarget as HTMLElement | null;
  if (related && related.closest(".item")?.contains(target)) return;
  if (editingId === (target as HTMLInputElement).dataset.id) {
    finishEdit((target as HTMLInputElement).dataset.id!, (target as HTMLInputElement).value);
  }
});

filterButtons.forEach((b) =>
  b.addEventListener("click", () => {
    filter = b.dataset.filter as Filter;
    render();
  }),
);

clearBtn.addEventListener("click", () => commit(clearCompleted(todos)));

// Keep multiple open tabs in sync.
window.addEventListener("storage", (e) => {
  if (e.key === null || e.key.startsWith("todo-app.")) {
    todos = loadTodos();
    render();
  }
});

render();
