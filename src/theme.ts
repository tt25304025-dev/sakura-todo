export type Theme = "dark" | "light";

export const THEME_KEY = "todo-app.theme";

export function initialTheme(storage: Storage = localStorage): Theme {
  try {
    const saved = storage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // Storage unavailable; fall through to the default.
  }
  return "dark";
}

export function saveTheme(theme: Theme, storage: Storage = localStorage): void {
  try {
    storage.setItem(THEME_KEY, theme);
  } catch {
    // Non-fatal: the preference simply won't persist.
  }
}

export function applyTheme(theme: Theme, root: HTMLElement = document.documentElement): void {
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
}
