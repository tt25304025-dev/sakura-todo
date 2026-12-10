import "./style.css";
import { gsap } from "gsap";
import {
  bindMagnetic,
  celebrate,
  countTo,
  prefersReducedMotion,
  setRing,
  startParticles,
} from "./effects.ts";
import { applyTheme, initialTheme, saveTheme, type Theme } from "./theme.ts";
import {
  addTodo,
  clearCompleted,
  deleteTodo,
  filterTodos,
  getStats,
  loadTodos,
  MAX_TEXT_LENGTH,
  PRIORITIES,
  reorderTodos,
  saveTodos,
  setPriority,
  STORAGE_KEY,
  toggleTodo,
  updateTodoText,
  type Filter,
  type Priority,
  type Todo,
} from "./todo.ts";

let todos: Todo[] = loadTodos();
let filter: Filter = "all";
let editingId: string | null = null;
let newPriority: Priority = "medium";
let theme: Theme = initialTheme();
let pendingEnterId: string | null = null;

applyTheme(theme);

const motion = (seconds: number) => (prefersReducedMotion() ? 0 : seconds);

const ICONS = {
  check: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>`,
  edit: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/></svg>`,
  grip: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/></svg>`,
  sun: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>`,
  empty: `<svg class="empty-art" viewBox="0 0 160 120" aria-hidden="true">
    <defs><linearGradient id="eg" x1="0" x2="1"><stop offset="0" stop-color="#f59e0b"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs>
    <rect x="34" y="26" width="92" height="72" rx="14" fill="none" stroke="url(#eg)" stroke-width="2.5"/>
    <path d="M52 52h56M52 66h36" stroke="url(#eg)" stroke-width="3" stroke-linecap="round"/>
    <circle cx="122" cy="30" r="10" fill="url(#eg)" opacity=".9"/>
    <path d="M118 30l3 3 6-6" stroke="#0b0b0d" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  </svg>`,
};

const PRIORITY_LABEL: Record<Priority, string> = { low: "Low", medium: "Medium", high: "High" };

const app = document.querySelector<HTMLDivElement>("#app")!;

app.innerHTML = `
<canvas id="particles" class="particles" aria-hidden="true"></canvas>
<div class="orb orb-a" aria-hidden="true"></div>
<div class="orb orb-b" aria-hidden="true"></div>
<canvas id="confetti" class="confetti" aria-hidden="true"></canvas>

<main class="shell">
  <header class="topbar">
    <div class="brand">
      <span class="logo" aria-hidden="true"></span>
      <div>
        <h1>Todo</h1>
        <p class="subtitle" id="date"></p>
      </div>
    </div>
    <button type="button" id="theme-toggle" class="icon-round" data-magnetic aria-label="Switch theme"></button>
  </header>

  <section class="dashboard" aria-label="Task overview">
    <div class="ring-card glass">
      <svg class="ring" viewBox="0 0 120 120" aria-hidden="true">
        <circle class="ring-track" cx="60" cy="60" r="50" />
        <circle id="ring" class="ring-fill" cx="60" cy="60" r="50" transform="rotate(-90 60 60)" />
      </svg>
      <div class="ring-label">
        <span class="ring-num"><span id="percent" class="ring-value">0</span><span class="ring-unit">%</span></span>
        <span class="ring-caption">done</span>
      </div>
    </div>
    <div class="stats">
      <div class="stat glass"><span class="stat-label">Total</span><span class="stat-value" id="stat-total">0</span></div>
      <div class="stat glass"><span class="stat-label">Active</span><span class="stat-value" id="stat-active">0</span></div>
      <div class="stat glass"><span class="stat-label">Done</span><span class="stat-value" id="stat-done">0</span></div>
      <div class="stat glass stat-urgent"><span class="stat-label">High priority</span><span class="stat-value" id="stat-high">0</span></div>
    </div>
  </section>

  <section class="panel glass">
    <form id="add-form" class="add-form" autocomplete="off">
      <input id="new-todo" type="text" placeholder="What needs doing?" aria-label="New task" maxlength="${MAX_TEXT_LENGTH}" />
      <button type="submit" class="btn btn-primary" data-magnetic>Add task</button>
      <div class="priority-picker" role="radiogroup" aria-label="Priority">
        ${PRIORITIES.map(
          (p) =>
            `<button type="button" role="radio" data-new-priority="${p}" class="pill pill-${p}" aria-checked="false">${PRIORITY_LABEL[p]}</button>`,
        ).join("")}
      </div>
    </form>

    <nav class="segmented" aria-label="Filter tasks">
      <button type="button" data-filter="all" class="seg">All</button>
      <button type="button" data-filter="active" class="seg">Active</button>
      <button type="button" data-filter="completed" class="seg">Completed</button>
    </nav>

    <ul id="list" class="list" aria-live="polite"></ul>
    <div id="empty" class="empty" hidden></div>

    <footer class="panel-footer">
      <span class="hint" id="hint">Drag the grip to reorder. Double-click a task to edit.</span>
      <button type="button" id="clear-completed" class="btn btn-ghost">Clear completed</button>
    </footer>
  </section>
</main>
`;

const particles = app.querySelector<HTMLCanvasElement>("#particles")!;
const confettiCanvas = app.querySelector<HTMLCanvasElement>("#confetti")!;
const form = app.querySelector<HTMLFormElement>("#add-form")!;
const input = app.querySelector<HTMLInputElement>("#new-todo")!;
const list = app.querySelector<HTMLUListElement>("#list")!;
const empty = app.querySelector<HTMLDivElement>("#empty")!;
const clearBtn = app.querySelector<HTMLButtonElement>("#clear-completed")!;
const hint = app.querySelector<HTMLSpanElement>("#hint")!;
const themeBtn = app.querySelector<HTMLButtonElement>("#theme-toggle")!;
const ring = app.querySelector<SVGCircleElement>("#ring")!;
const percentEl = app.querySelector<HTMLElement>("#percent")!;
const dateEl = app.querySelector<HTMLElement>("#date")!;
const statEls = {
  total: app.querySelector<HTMLElement>("#stat-total")!,
  active: app.querySelector<HTMLElement>("#stat-active")!,
  done: app.querySelector<HTMLElement>("#stat-done")!,
  high: app.querySelector<HTMLElement>("#stat-high")!,
};
const filterNav = app.querySelector<HTMLElement>(".segmented")!;
const priorityButtons = app.querySelectorAll<HTMLButtonElement>("[data-new-priority]");

dateEl.textContent = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "short",
  day: "numeric",
}).format(new Date());

startParticles(particles);
bindMagnetic(app);

function commit(next: Todo[]) {
  todos = next;
  saveTodos(todos);
  render();
}

function button(label: string, className: string, action: string, id: string, aria?: string) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = className;
  b.dataset.action = action;
  b.dataset.id = id;
  b.textContent = label;
  if (aria) b.setAttribute("aria-label", aria);
  return b;
}

function iconButton(svg: string, action: string, id: string, aria: string, danger = false) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = `icon-btn${danger ? " danger" : ""}`;
  b.dataset.action = action;
  b.dataset.id = id;
  b.setAttribute("aria-label", aria);
  b.title = aria;
  b.innerHTML = svg;
  return b;
}

function renderItem(todo: Todo): HTMLLIElement {
  const li = document.createElement("li");
  li.className = `task p-${todo.priority}${todo.completed ? " done" : ""}`;
  li.dataset.id = todo.id;

  if (editingId === todo.id) {
    li.classList.add("editing");
    const edit = document.createElement("input");
    edit.type = "text";
    edit.className = "edit-input";
    edit.value = todo.text;
    edit.maxLength = MAX_TEXT_LENGTH;
    edit.setAttribute("aria-label", "Edit task");
    edit.dataset.id = todo.id;
    li.append(
      edit,
      button("Save", "btn btn-small btn-primary", "save", todo.id),
      button("Cancel", "btn btn-small btn-ghost", "cancel", todo.id),
    );
    return li;
  }

  const handle = document.createElement("button");
  handle.type = "button";
  handle.className = "handle";
  handle.dataset.action = "drag";
  handle.dataset.id = todo.id;
  handle.innerHTML = ICONS.grip;
  handle.setAttribute("aria-label", "Drag to reorder");
  handle.title = "Drag to reorder";

  const check = document.createElement("button");
  check.type = "button";
  check.className = "check";
  check.dataset.action = "toggle";
  check.dataset.id = todo.id;
  check.setAttribute("role", "checkbox");
  check.setAttribute("aria-checked", String(todo.completed));
  check.setAttribute("aria-label", `Mark "${todo.text}" as ${todo.completed ? "active" : "done"}`);
  check.innerHTML = ICONS.check;

  const body = document.createElement("div");
  body.className = "task-body";
  body.dataset.action = "edit";
  body.dataset.id = todo.id;
  body.title = "Double-click to edit";

  const text = document.createElement("span");
  text.className = "text";
  text.textContent = todo.text;

  const priority = document.createElement("button");
  priority.type = "button";
  priority.className = `pill pill-${todo.priority} pill-cycle`;
  priority.dataset.action = "priority";
  priority.dataset.id = todo.id;
  priority.textContent = PRIORITY_LABEL[todo.priority];
  priority.setAttribute("aria-label", `Priority ${PRIORITY_LABEL[todo.priority]}, click to change`);
  body.append(text, priority);

  const actions = document.createElement("div");
  actions.className = "item-actions";
  actions.append(
    iconButton(ICONS.edit, "edit", todo.id, `Edit "${todo.text}"`),
    iconButton(ICONS.trash, "delete", todo.id, `Delete "${todo.text}"`, true),
  );

  li.append(handle, check, body, actions);
  return li;
}

function emptyState(): { title: string; sub: string } | null {
  if (todos.length === 0) {
    return { title: "A clean slate", sub: "Add your first task above and watch it take shape." };
  }
  if (filterTodos(todos, filter).length > 0) return null;
  if (filter === "completed")
    return { title: "Nothing finished yet", sub: "Complete a task to see it here." };
  if (filter === "active")
    return { title: "All caught up", sub: "No active tasks. Enjoy the calm." };
  return { title: "No matches", sub: "Try a different filter." };
}

function render() {
  const visible = filterTodos(todos, filter);
  const stats = getStats(todos);

  list.replaceChildren(...visible.map(renderItem));
  list.classList.toggle("reorderable", filter === "all");
  hint.textContent =
    filter === "all"
      ? "Drag the grip to reorder. Double-click a task to edit."
      : "Switch to All to reorder tasks.";

  const message = emptyState();
  empty.hidden = message === null;
  if (message) {
    empty.innerHTML = `${ICONS.empty}<h2>${message.title}</h2><p>${message.sub}</p>`;
    if (!prefersReducedMotion()) {
      gsap.from(empty.children, {
        y: 12,
        opacity: 0,
        duration: 0.5,
        stagger: 0.08,
        ease: "back.out(1.6)",
      });
    }
  }

  filterNav.querySelectorAll<HTMLButtonElement>("[data-filter]").forEach((b) => {
    const active = b.dataset.filter === filter;
    b.classList.toggle("active", active);
    b.setAttribute("aria-pressed", String(active));
  });

  clearBtn.disabled = stats.done === 0;

  countTo(statEls.total, stats.total);
  countTo(statEls.active, stats.active);
  countTo(statEls.done, stats.done);
  countTo(statEls.high, stats.highPending);
  countTo(percentEl, stats.percent);
  setRing(ring, stats.percent);

  if (pendingEnterId) {
    const el = list.querySelector<HTMLElement>(`[data-id="${pendingEnterId}"]`);
    pendingEnterId = null;
    if (el && !prefersReducedMotion()) {
      gsap.from(el, { y: -14, opacity: 0, scale: 0.96, duration: 0.5, ease: "back.out(1.7)" });
    }
  }
}

function updatePriorityPicker() {
  priorityButtons.forEach((b) => {
    const on = b.dataset.newPriority === newPriority;
    b.setAttribute("aria-checked", String(on));
    b.classList.toggle("selected", on);
  });
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const next = addTodo(todos, input.value, newPriority);
  if (next === todos) return; // blank input is ignored
  pendingEnterId = next[0].id;
  commit(next);
  input.value = "";
  input.focus();
});

priorityButtons.forEach((b) =>
  b.addEventListener("click", () => {
    newPriority = b.dataset.newPriority as Priority;
    updatePriorityPicker();
  }),
);

function startEdit(id: string) {
  editingId = id;
  render();
  const editInput = list.querySelector<HTMLInputElement>(".edit-input");
  editInput?.focus();
  editInput?.setSelectionRange(editInput.value.length, editInput.value.length);
}

function finishEdit(id: string, value: string | null) {
  editingId = null;
  if (value === null) {
    render();
  } else {
    commit(updateTodoText(todos, id, value)); // blank value leaves the task unchanged
  }
}

function toggle(id: string) {
  const wasAllDone = todos.length > 0 && todos.every((t) => t.completed);
  commit(toggleTodo(todos, id));
  const nowAllDone = todos.length > 0 && todos.every((t) => t.completed);
  if (!wasAllDone && nowAllDone) {
    celebrate(confettiCanvas);
  }
}

function remove(id: string) {
  const li = list.querySelector<HTMLElement>(`.task[data-id="${id}"]`);
  if (!li || prefersReducedMotion()) {
    commit(deleteTodo(todos, id));
    return;
  }
  gsap.to(li, {
    x: 60,
    opacity: 0,
    height: 0,
    paddingTop: 0,
    paddingBottom: 0,
    duration: 0.32,
    ease: "power2.in",
    onComplete: () => commit(deleteTodo(todos, id)),
  });
}

function cyclePriority(id: string) {
  const current = todos.find((t) => t.id === id);
  if (!current) return;
  const next = PRIORITIES[(PRIORITIES.indexOf(current.priority) + 1) % PRIORITIES.length];
  commit(setPriority(todos, id, next));
}

list.addEventListener("click", (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>("[data-action]");
  if (!el) return;
  const id = el.dataset.id!;

  switch (el.dataset.action) {
    case "toggle":
      toggle(id);
      break;
    case "edit":
      if (e.detail >= 2 || el.classList.contains("icon-btn")) startEdit(id);
      break;
    case "priority":
      cyclePriority(id);
      break;
    case "delete":
      remove(id);
      break;
    case "save": {
      const value = el.closest(".task")?.querySelector<HTMLInputElement>(".edit-input")?.value;
      finishEdit(id, value ?? null);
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
  const target = e.target as HTMLInputElement;
  if (!target.classList.contains("edit-input")) return;
  const id = target.dataset.id!;
  if (e.key === "Enter") {
    e.preventDefault();
    finishEdit(id, target.value);
  } else if (e.key === "Escape") {
    e.preventDefault();
    finishEdit(id, null);
  }
});

// Save and Cancel must not take focus on press. Safari and macOS Firefox don't focus
// buttons on click, so the input would blur first and the row would re-render before
// the click lands. Keeping focus in the input lets the click run as intended.
const keepFocusOnPress = (e: Event) => {
  if ((e.target as HTMLElement).closest('[data-action="save"], [data-action="cancel"]')) {
    e.preventDefault();
  }
};
list.addEventListener("mousedown", keepFocusOnPress);
list.addEventListener("pointerdown", keepFocusOnPress);

// Clicking outside an open editor saves it.
list.addEventListener("focusout", (e) => {
  const target = e.target as HTMLInputElement;
  if (!target.classList.contains("edit-input")) return;
  const related = (e as FocusEvent).relatedTarget as HTMLElement | null;
  if (related && related.closest(".task")?.contains(target)) return;
  if (editingId === target.dataset.id) {
    finishEdit(target.dataset.id!, target.value);
  }
});

/* ---------- Drag to reorder (pointer events, works on touch and mouse) ---------- */

let drag: {
  id: string;
  li: HTMLElement;
  startY: number;
  startIndex: number;
  step: number;
  target: number;
} | null = null;

list.addEventListener("pointerdown", (e) => {
  const handle = (e.target as HTMLElement).closest<HTMLElement>('[data-action="drag"]');
  if (!handle || filter !== "all" || editingId) return;
  const li = handle.closest<HTMLElement>(".task")!;
  const siblings = [...list.querySelectorAll<HTMLElement>(".task")];
  const gap = parseFloat(getComputedStyle(list).rowGap) || 0;
  drag = {
    id: handle.dataset.id!,
    li,
    startY: e.clientY,
    startIndex: siblings.indexOf(li),
    step: li.offsetHeight + gap,
    target: siblings.indexOf(li),
  };
  handle.setPointerCapture(e.pointerId);
  li.classList.add("dragging");
  gsap.to(li, { scale: 1.02, duration: motion(0.2), ease: "power2.out" });
});

list.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const dy = e.clientY - drag.startY;
  const count = list.querySelectorAll(".task").length;
  const target = Math.max(0, Math.min(count - 1, drag.startIndex + Math.round(dy / drag.step)));
  drag.target = target;
  gsap.set(drag.li, { y: dy });

  list.querySelectorAll<HTMLElement>(".task").forEach((sib, i) => {
    if (sib === drag!.li) return;
    let shift = 0;
    if (drag!.startIndex < target && i > drag!.startIndex && i <= target) shift = -drag!.step;
    if (drag!.startIndex > target && i >= target && i < drag!.startIndex) shift = drag!.step;
    gsap.to(sib, { y: shift, duration: motion(0.25), ease: "power2.out" });
  });
});

function endDrag() {
  if (!drag) return;
  const { id, li, startIndex, target } = drag;
  drag = null;
  li.classList.remove("dragging");
  if (target === startIndex) {
    gsap.to(li, { y: 0, scale: 1, duration: motion(0.3), ease: "back.out(1.6)" });
    list
      .querySelectorAll<HTMLElement>(".task")
      .forEach((s) => gsap.to(s, { y: 0, duration: motion(0.2) }));
    return;
  }
  // In "All" view the DOM order equals the stored order, so the index maps directly.
  commit(reorderTodos(todos, id, target));
}

list.addEventListener("pointerup", endDrag);
list.addEventListener("pointercancel", endDrag);

filterNav.addEventListener("click", (e) => {
  const el = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-filter]");
  if (!el) return;
  filter = el.dataset.filter as Filter;
  render();
});

clearBtn.addEventListener("click", () => commit(clearCompleted(todos)));

themeBtn.addEventListener("click", () => {
  const next: Theme = theme === "dark" ? "light" : "dark";
  const swap = () => {
    theme = next;
    applyTheme(theme);
    saveTheme(theme);
    themeBtn.innerHTML = theme === "dark" ? ICONS.sun : ICONS.moon;
    themeBtn.setAttribute("aria-label", `Switch to ${theme === "dark" ? "light" : "dark"} mode`);
  };
  // Circular reveal where supported; otherwise an instant swap.
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (doc.startViewTransition && !prefersReducedMotion()) {
    doc.startViewTransition(swap);
  } else {
    swap();
  }
});
themeBtn.innerHTML = theme === "dark" ? ICONS.sun : ICONS.moon;
themeBtn.setAttribute("aria-label", `Switch to ${theme === "dark" ? "light" : "dark"} mode`);

// Keep multiple open tabs in sync.
window.addEventListener("storage", (e) => {
  if (e.key === null || e.key === STORAGE_KEY) {
    todos = loadTodos();
    render();
  }
});

updatePriorityPicker();
render();
