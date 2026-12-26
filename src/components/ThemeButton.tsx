"use client";

/** Follows the phone's own setting until someone presses it, then remembers their choice. */
export function ThemeButton({ label }: { label: string }) {
  function change() {
    const root = document.documentElement;
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = theme;
    try {
      localStorage.setItem("theme", theme);
    } catch {
      // Storage can be blocked. The choice then lasts for this page only.
    }
  }

  return (
    <button type="button" onClick={change} aria-label={label} title={label} className="grid size-11 place-items-center rounded-lg hover:bg-surface">
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path className="dark:hidden" strokeLinejoin="round" d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
        <g className="not-dark:hidden">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" />
        </g>
      </svg>
    </button>
  );
}
