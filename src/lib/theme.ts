export type ThemeMode = "light" | "dark";

export const THEME_STORAGE_KEY = "za:theme:v2";
export const THEME_CHANGE_EVENT = "za:theme-change";

/**
 * Runs synchronously in <head> before first paint.
 * Defaults to the light gallery canvas (#F7F7F7) with dark inverted footer (#212121).
 */
export const themeInitScript = `(function(){var r=document.documentElement;try{var saved=localStorage.getItem("${THEME_STORAGE_KEY}");var t=(saved==="light"||saved==="dark")?saved:"light";r.dataset.theme=t;r.style.colorScheme=t;}catch(e){r.dataset.theme="light";r.style.colorScheme="light";}})();`;

export function getStoredTheme(): ThemeMode {
  if (typeof document === "undefined") return "light";
  const attr = document.documentElement.dataset.theme;
  if (attr === "light" || attr === "dark") return attr;
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // ignore storage errors
  }
  return "light";
}

export function applyTheme(theme: ThemeMode): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new CustomEvent<ThemeMode>(THEME_CHANGE_EVENT, { detail: theme }));
}
