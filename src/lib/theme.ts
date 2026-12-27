export type ThemeMode = "light" | "dark";

export const THEME_STORAGE_KEY = "za:theme:v2";
export const THEME_CHANGE_EVENT = "za:theme-change";

/**
 * Runs synchronously in <head> before first paint.
 * Defaults to the light gallery canvas (#F7F7F7) with dark inverted footer (#1C1C1C).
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

type ViewTransitionLike = {
  ready: Promise<void>;
  finished: Promise<void>;
};

type DocumentWithViewTransition = Document & {
  startViewTransition?: (update: () => void) => ViewTransitionLike;
};

/**
 * Applies the next theme with a calm, origin-anchored radial aperture reveal
 * using the native View Transitions API, falling back smoothly to CSS transitions
 * on unsupported browsers or when reduced motion is preferred.
 */
export function applyThemeWithTransition(
  theme: ThemeMode,
  sourceEvent?: {
    clientX?: number;
    clientY?: number;
    currentTarget?: HTMLElement | null;
  }
): void {
  if (typeof document === "undefined") return;

  const doc = document as DocumentWithViewTransition;
  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!doc.startViewTransition || prefersReduced) {
    applyTheme(theme);
    return;
  }

  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;

  if (
    sourceEvent &&
    typeof sourceEvent.clientX === "number" &&
    typeof sourceEvent.clientY === "number" &&
    (sourceEvent.clientX !== 0 || sourceEvent.clientY !== 0)
  ) {
    x = sourceEvent.clientX;
    y = sourceEvent.clientY;
  } else if (sourceEvent?.currentTarget) {
    const rect = sourceEvent.currentTarget.getBoundingClientRect();
    x = rect.left + rect.width / 2;
    y = rect.top + rect.height / 2;
  }

  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  const root = document.documentElement;
  root.classList.add("theme-transitioning");

  try {
    const transition = doc.startViewTransition(() => {
      applyTheme(theme);
    });

    transition.ready
      .then(() => {
        root.animate(
          {
            clipPath: [
              `circle(0px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`,
              `circle(${endRadius.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`,
            ],
          },
          {
            duration: 560,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      })
      .catch(() => {
        // Fallback silently if transition is interrupted
      });

    transition.finished
      .finally(() => {
        root.classList.remove("theme-transitioning");
      })
      .catch(() => {
        root.classList.remove("theme-transitioning");
      });
  } catch {
    root.classList.remove("theme-transitioning");
    applyTheme(theme);
  }
}
