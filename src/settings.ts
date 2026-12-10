import { PRIORITIES, type Priority } from "./todo.ts";

export const SETTINGS_KEY = "todo-app.settings.v1";

export interface Settings {
  name: string;
  defaultPriority: Priority;
  confetti: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  name: "Thushan",
  defaultPriority: "medium",
  confetti: true,
};

/** Merges saved values over defaults and ignores anything malformed. */
export function parseSettings(raw: unknown): Settings {
  const v = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const name =
    typeof v.name === "string" && v.name.trim().length > 0
      ? v.name.trim().slice(0, 40)
      : DEFAULT_SETTINGS.name;
  const defaultPriority = (PRIORITIES as readonly string[]).includes(v.defaultPriority as string)
    ? (v.defaultPriority as Priority)
    : DEFAULT_SETTINGS.defaultPriority;
  const confetti = typeof v.confetti === "boolean" ? v.confetti : DEFAULT_SETTINGS.confetti;
  return { name, defaultPriority, confetti };
}

export function loadSettings(storage: Storage = localStorage): Settings {
  try {
    const raw = storage.getItem(SETTINGS_KEY);
    return parseSettings(raw ? JSON.parse(raw) : {});
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Settings, storage: Storage = localStorage): void {
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Non-fatal: settings revert to defaults on reload.
  }
}

/** Greeting for the current hour. */
export function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return "Good Morning";
  if (h < 18) return "Good Afternoon";
  return "Good Evening";
}
