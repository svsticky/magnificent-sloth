// Tap detection for the kiosk touchscreen.
//
// - 'touchstart' fires as soon as a finger lands, so starting a scroll on an
//   element already triggered it (this removed cart items while scrolling).
// - Cheap screens can register a stray tap just after a scroll has stopped,
//   which landed on whatever product was underneath.
// - Some touchscreens are reported as a mouse; then touch events never fire
//   and a drag still ends in a click.
//
// onTap uses Pointer Events (touch and mouse alike) and only accepts a tap
// when the pointer stayed within TAP_MAX_MOVE_PX and nothing scrolled in the
// last SCROLL_GRACE_MS.

const TAP_MAX_MOVE_PX = 20;
const SCROLL_GRACE_MS = 300;

let lastScrollTime = 0;

// 'scroll' does not bubble, but a capturing listener on document sees the
// scroll of every element (main, the cart list, ...).
document.addEventListener('scroll', () => {
  lastScrollTime = Date.now();
}, { capture: true, passive: true });

module.exports.onTap = (element, handler) => {
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let moved = false;

  element.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) return;
    pointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    moved = false;
  });

  element.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointerId) return;
    if (Math.abs(e.clientX - startX) > TAP_MAX_MOVE_PX ||
        Math.abs(e.clientY - startY) > TAP_MAX_MOVE_PX) {
      moved = true;
    }
  });

  // The browser cancels the pointer when the gesture becomes a scroll.
  element.addEventListener('pointercancel', (e) => {
    if (e.pointerId === pointerId) pointerId = null;
  });

  element.addEventListener('pointerup', (e) => {
    if (e.pointerId !== pointerId) return;
    pointerId = null;
    if (moved) return;
    if (Date.now() - lastScrollTime < SCROLL_GRACE_MS) return;
    handler(e);
  });
};
