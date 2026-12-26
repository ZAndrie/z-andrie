export type ThemeMode = "dark" | "light";

export const THEME_STORAGE_KEY = "za:theme";
export const THEME_CHANGE_EVENT = "za:theme-change";

/**
 * Runs synchronously in <head> before first paint so dark/light theme never flashes.
 */
export const themeInitScript = `(function(){var r=document.documentElement;try{var saved=localStorage.getItem("${THEME_STORAGE_KEY}");var t=(saved==="light"||saved==="dark")?saved:"dark";r.dataset.theme=t;r.style.colorScheme=t;}catch(e){r.dataset.theme="dark";r.style.colorScheme="dark";}})();`;

export function getStoredTheme(): ThemeMode {
  if (typeof document === "undefined") return "dark";
  const attr = document.documentElement.dataset.theme;
  if (attr === "light" || attr === "dark") return attr;
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // ignore storage errors
  }
  return "dark";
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
