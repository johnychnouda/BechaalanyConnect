import { useEffect, type RefObject } from 'react';

/** Movement before the gesture is read as a swipe rather than a tap or a scroll. */
const THRESHOLD_PX = 10;
/** Only the last moments of the drag say how fast the finger was moving when it left. */
const VELOCITY_WINDOW_MS = 100;
const DECELERATION = 0.998;

/** How much further a flick at this speed (px/s) would travel. */
const project = (velocity: number) => ((velocity / 1000) * DECELERATION) / (1 - DECELERATION);

/** Past its open position the panel follows the finger less and less. */
const rubberband = (overshoot: number, size: number) => (overshoot * size * 0.55) / (size + 0.55 * overshoot);

/**
 * Lets a finger push a side drawer back to the edge it came from. The panel stays under the
 * finger, and on release it closes or reopens depending on where the movement was heading.
 *
 * The panel needs `touch-action: pan-y`, so that the browser keeps vertical scrolling.
 */
export function useSwipeToClose(
  panelRef: RefObject<HTMLElement>,
  backdropRef: RefObject<HTMLElement>,
  isOpen: boolean,
  side: 'left' | 'right',
  onClose: () => void
) {
  useEffect(() => {
    const panel = panelRef.current;
    const backdrop = backdropRef.current;
    if (!isOpen || !panel || !backdrop) return;

    // Towards the drawer's own edge is positive, on both sides.
    const direction = side === 'left' ? -1 : 1;
    let drag: { id: number; x: number; y: number; from: number; active: boolean } | null = null;
    let samples: { at: number; x: number }[] = [];

    const place = (offset: number) => {
      const width = panel.offsetWidth;
      const shown = offset >= 0 ? Math.min(offset, width) : -rubberband(-offset, width);
      panel.style.transform = `translateX(${shown * direction}px)`;
      backdrop.style.opacity = String(1 - Math.max(shown, 0) / width);
    };

    /** Hands the position back to the stylesheet, which animates from where the panel is now. */
    const release = (duration = '') => {
      for (const element of [panel, backdrop]) {
        element.style.transition = '';
        element.style.transitionDuration = duration;
        element.style.transform = '';
        element.style.opacity = '';
      }
    };

    const onDown = (event: PointerEvent) => {
      // A mouse has the backdrop and the close button; dragging with it selects text.
      if (drag || event.pointerType === 'mouse' || !event.isPrimary) return;
      // In a text field a sideways drag moves the cursor.
      if ((event.target as Element).closest('input, textarea, select')) return;
      // The panel may still be sliding in: start from where it is, not from where it is going.
      const from = new DOMMatrixReadOnly(getComputedStyle(panel).transform).m41 * direction;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, from, active: false };
      samples = [{ at: event.timeStamp, x: event.clientX }];
    };

    const onMove = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x;
      if (!drag.active) {
        const dy = event.clientY - drag.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < THRESHOLD_PX) return;
        if (Math.abs(dy) >= Math.abs(dx)) {
          drag = null;
          return;
        }
        // Counted from here, so that the panel does not jump by the threshold.
        drag = { ...drag, x: event.clientX, active: true };
        // Also keeps the link under the finger from being clicked at the end.
        panel.setPointerCapture(drag.id);
        panel.style.transition = 'none';
        backdrop.style.transition = 'none';
      }
      samples = [...samples.filter(s => event.timeStamp - s.at < VELOCITY_WINDOW_MS), { at: event.timeStamp, x: event.clientX }];
      place(drag.from + (event.clientX - drag.x) * direction);
    };

    const onUp = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      const { active, from, x } = drag;
      drag = null;
      if (!active) return;

      const recent = samples.filter(s => event.timeStamp - s.at < VELOCITY_WINDOW_MS);
      const first = recent[0];
      const elapsed = first ? event.timeStamp - first.at : 0;
      const velocity = elapsed > 0 ? ((event.clientX - first.x) / elapsed) * 1000 * direction : 0;
      const offset = from + (event.clientX - x) * direction;
      const width = panel.offsetWidth;
      const closes = offset + project(velocity) > width / 2;

      if (!closes) {
        release();
        return;
      }
      // A fast flick finishes fast.
      const ms = Math.min(300, Math.max(120, ((width - offset) / Math.max(velocity, 1)) * 1000));
      release(`${Math.round(ms)}ms`);
      onClose();
    };

    // The browser took the gesture over (a scroll, a call): go back to open.
    const onCancel = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      const wasActive = drag.active;
      drag = null;
      if (wasActive) release();
    };

    // The next opening is a plain one again.
    panel.style.transitionDuration = '';
    backdrop.style.transitionDuration = '';

    panel.addEventListener('pointerdown', onDown);
    panel.addEventListener('pointermove', onMove);
    panel.addEventListener('pointerup', onUp);
    panel.addEventListener('pointercancel', onCancel);
    return () => {
      panel.removeEventListener('pointerdown', onDown);
      panel.removeEventListener('pointermove', onMove);
      panel.removeEventListener('pointerup', onUp);
      panel.removeEventListener('pointercancel', onCancel);
      // Closed some other way in the middle of a drag.
      if (drag?.active) release();
    };
  }, [isOpen, side, panelRef, backdropRef, onClose]);
}
