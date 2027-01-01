/** The Magic Remote pointer, or a mouse: hover, click, long press, dragging tiles and the wheel. */
import { focus, focusableAt, focused, focusKey } from '../core/focus';
import { moveTo, movingKey, startMoving, stopMoving } from '../features/tiles/mover';
import { currentScreen, screenElement } from '../screens/screens';
import { scrollBy } from '../screens/scroller';
import { scrollPane, turnWithPointer } from '../screens/settings';
import { isMenuOpen } from '../ui/menu';
import { activate, currentTileList, goBack, openContextMenu } from './actions';
import { markTouched, step } from './navigator';
import { HOLD_MS, showPress } from './press';

/** A shaky hand must not start a drag. */
const DRAG_DISTANCE = 24;
/** Lets the tiles slide before the next swap, so that they do not jump back and forth. */
const SWAP_MS = 220;
const WHEEL_MS = 130;
/** One turn of the wheel: a row of tiles. */
const WHEEL_DISTANCE = 230;
/** A little longer than the scrolling itself. */
const SCROLL_MS = 360;
/** After a key the pointer takes over again only when it is really moved: a hand on the remote always shakes. */
const WAKE_DISTANCE = 70;
const WAKE_MS = 500;

interface Point {
  x: number;
  y: number;
}

interface Press extends Point {
  /** The tile under the pointer, if any. */
  tileKey: string | null;
  isDragging: boolean;
}

let press: Press | null = null;
let holdTimer = 0;
/** A drag or a long press has used up the click that follows it. */
let ignoreClick = false;
let lastPosition = '';
/** Where the pointer is while it is in charge; null while the keys are. */
let pointer: Point | null = null;
/** Where and when the pointer began to move while the keys were in charge. */
let waking: (Point & { since: number }) | null = null;
let scrollTimer = 0;
let lastSwap = 0;
let lastWheel = 0;

/** A key was pressed. Gives the place of the pointer if it was in charge until now. */
export function leavePointer(): Point | null {
  const last = pointer;
  pointer = waking = null;
  clearTimeout(scrollTimer);
  return last;
}

function isAwake({ clientX: x, clientY: y }: MouseEvent): boolean {
  if (!pointer) {
    const now = performance.now();
    if (!waking || now - waking.since > WAKE_MS) waking = { x, y, since: now };
    if (Math.hypot(x - waking.x, y - waking.y) < WAKE_DISTANCE) return false;
    waking = null;
  }
  pointer = { x, y };
  return true;
}

export function listenToPointer(): void {
  document.addEventListener('mousedown', onDown);
  document.addEventListener('mousemove', onMove);
  document.addEventListener('mouseup', onUp);
  document.addEventListener('click', onClick);
  document.addEventListener('contextmenu', onContextMenu);
  // The TV hides a pointer that has not moved for a while; from then on the arrows are in charge.
  document.addEventListener('cursorStateChange', (event) => {
    if (!(event as CustomEvent<{ visibility?: boolean }>).detail?.visibility) leavePointer();
  });
  document.addEventListener('wheel', onWheel, { passive: true });
}

function onDown(event: MouseEvent): void {
  markTouched();
  pointer = { x: event.clientX, y: event.clientY };
  ignoreClick = false;
  if (event.button !== 0) return;
  const element = focusableAt(event.target);
  showPress(element);
  const isMovable = !movingKey() && !isMenuOpen() && element?.classList.contains('tile');
  const tile = isMovable ? element : null;
  press = { x: event.clientX, y: event.clientY, tileKey: tile && focusKey(tile), isDragging: false };
  if (!tile) return;
  focus(tile, 'pointer');
  holdTimer = window.setTimeout(() => {
    if (!openContextMenu()) return;
    showPress(null);
    ignoreClick = true;
    press = null;
  }, HOLD_MS);
}

function onMove(event: MouseEvent): void {
  // Without real movement the page has only moved under a resting pointer.
  const position = `${event.screenX},${event.screenY}`;
  if (position === lastPosition) return;
  if (lastPosition) markTouched();
  lastPosition = position;

  if (press?.tileKey) return drag(event, press, press.tileKey);
  if (movingKey() || !isAwake(event)) return;
  hover(event.target);
}

function hover(target: EventTarget | null): void {
  const element = focusableAt(target);
  if (element && element !== focused()) focus(element, 'pointer');
}

function drag(event: MouseEvent, { x, y, isDragging }: Press, tileKey: string): void {
  if (!isDragging) {
    if (Math.hypot(event.clientX - x, event.clientY - y) < DRAG_DISTANCE) return;
    clearTimeout(holdTimer);
    press = { x, y, tileKey, isDragging: true };
    startMoving(tileKey, currentTileList());
  }
  const target = focusableAt(event.target);
  if (!target?.classList.contains('tile') || focusKey(target) === tileKey) return;
  if (Date.now() - lastSwap < SWAP_MS) return;
  lastSwap = Date.now();
  moveTo(focusKey(target));
}

function onUp(): void {
  showPress(null);
  clearTimeout(holdTimer);
  if (press?.isDragging) {
    ignoreClick = true;
    stopMoving();
  }
  press = null;
}

function onClick(event: MouseEvent): void {
  if (ignoreClick) {
    ignoreClick = false;
    return;
  }
  const arrow = (event.target as Element).closest<HTMLElement>('[data-turn]');
  const element = focusableAt(event.target);
  if (arrow && !isMenuOpen()) {
    if (element) focus(element, 'pointer');
    turnWithPointer(arrow);
  } else if (movingKey()) {
    stopMoving();
  } else if (element) {
    focus(element, 'pointer');
    activate(element, 'pointer');
  } else if (isMenuOpen()) {
    goBack();
  }
}

function onContextMenu(event: MouseEvent): void {
  event.preventDefault();
  clearTimeout(holdTimer);
  const element = focusableAt(event.target);
  if (!element || movingKey()) return;
  focus(element, 'pointer');
  openContextMenu();
}

/** Scrolls the page itself; the highlight then goes to what has come under the pointer. */
function onWheel(event: WheelEvent): void {
  if (Date.now() - lastWheel < WHEEL_MS || movingKey()) return;
  lastWheel = Date.now();
  const direction = event.deltaY > 0 ? 1 : -1;
  if (isMenuOpen()) return step(direction > 0 ? 'down' : 'up');
  const { clientX: x, clientY: y } = event;
  pointer = { x, y };
  if (currentScreen() === 'settings') scrollPane(direction * WHEEL_DISTANCE);
  else scrollScreen(direction * WHEEL_DISTANCE);
  clearTimeout(scrollTimer);
  scrollTimer = window.setTimeout(() => hover(document.elementFromPoint(x, y)), SCROLL_MS);
}

function scrollScreen(distance: number): void {
  const content = screenElement().querySelector<HTMLElement>('.scroller');
  if (content) scrollBy(content, distance);
}
