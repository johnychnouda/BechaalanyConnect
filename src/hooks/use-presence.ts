import { useEffect, useState } from 'react';

/** Matches the closing transition of `.overlay-fade` and `.overlay-panel` in globals.css. */
export const OVERLAY_EXIT_MS = 160;

/** True while something is open, and for a moment after it closes so that it can animate out. */
export function usePresence(isOpen: boolean, exitMs = OVERLAY_EXIT_MS): boolean {
  const [present, setPresent] = useState(isOpen);
  if (isOpen && !present) setPresent(true);

  useEffect(() => {
    if (isOpen || !present) return;
    const timer = setTimeout(() => setPresent(false), exitMs);
    return () => clearTimeout(timer);
  }, [isOpen, present, exitMs]);

  return isOpen || present;
}
