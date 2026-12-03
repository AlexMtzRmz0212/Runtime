"use client";

/** "Try again" for error screens: reloads the page. Usage: <RetryButton />. */
export function RetryButton() {
  return (
    <button type="button" className="btn" onClick={() => window.location.reload()}>
      Try again
    </button>
  );
}
