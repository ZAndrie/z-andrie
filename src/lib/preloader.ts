/**
 * Preloader state helper.
 * The blocking click-to-enter preloader has been removed so visitors land
 * directly in the portfolio with zero scroll-locking or delay.
 */
export const PRELOADER_SESSION_KEY = "za:intro-seen";
export const PRELOADER_DONE_EVENT = "preloader:done";

export const preloaderInitScript = `(function(){document.documentElement.dataset.preloader="done";})();`;

/**
 * Runs `cb` immediately on the next frame so hero entrance animations stay smooth.
 */
export function whenRevealed(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const id = window.requestAnimationFrame(() => cb());
  return () => window.cancelAnimationFrame(id);
}
