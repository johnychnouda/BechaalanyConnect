import { useEffect, useState } from 'react';

/** Whether any part of an element is inside the screen, less `margin` (as in CSS `margin`). */
export function useInView(margin = '0px'): [(element: HTMLElement | null) => void, boolean] {
  // State and not a ref: the element can appear after the first render.
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (!element) return;
    // The last entry is the current one: a busy phone can deliver several changes together.
    const observer = new IntersectionObserver((entries) => setInView(entries[entries.length - 1].isIntersecting), { rootMargin: margin });
    observer.observe(element);
    return () => {
      observer.disconnect();
      setInView(false);
    };
  }, [element, margin]);

  return [setElement, inView];
}
