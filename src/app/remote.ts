/** The remote control, or a keyboard on a computer. */
import { focused, type Direction } from '../core/focus';
import { activate, goBack, goHome, openContextMenu } from './actions';
import { markTouched, returnHighlight, step, turnPage } from './navigator';
import { leavePointer } from './pointer';
import { prepareSettingsAgain } from './prepare';
import { HOLD_MS, showPress } from './press';

// webOS reports its own keys only through keyCode.
const ARROWS: Record<number, Direction> = { 37: 'left', 38: 'up', 39: 'right', 40: 'down' };
const OK = 13;
const TV_BACK = 461;
const TV_HOME = 1013;
const ESCAPE = 27;
const BACKSPACE = 8;
/** Channel up and down turn whole pages; on a keyboard Page Up and Page Down. */
const PAGES: Record<number, 'up' | 'down'> = { 33: 'up', 34: 'down' };
const BACK_KEYS = [TV_BACK, ESCAPE, BACKSPACE];

/** Repeats of a held key that the TV could not handle in time; without this the highlight runs on after the release. */
const STALE_MS = 100;
/** The fastest that a held key moves the highlight. */
const REPEAT_MS = 110;

let holdTimer = 0;
let lastStep = 0;
/** OK is down and has not turned into a long press. */
let isPressing = false;

export function listenToRemote(): void {
  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup', onKeyUp);
}

function onKeyDown(event: KeyboardEvent): void {
  if (event.keyCode === TV_HOME) {
    cancelPress();
    goHome();
    return prepareSettingsAgain();
  }
  if (document.activeElement instanceof HTMLInputElement) return leaveInput(event, document.activeElement);

  const direction = ARROWS[event.keyCode];
  const page = PAGES[event.keyCode];
  // Others are not for the launcher. The TV itself sends some when the pointer appears: it must stay in charge.
  if (!direction && !page && event.keyCode !== OK && !BACK_KEYS.includes(event.keyCode)) return;
  markTouched();
  const pointer = leavePointer();
  if (direction) {
    cancelPress();
    if (!isTooSoon(event) && !(pointer && returnHighlight(pointer)))
      step(direction, { canLeave: !event.repeat && !pointer });
  } else if (page) {
    if (!isTooSoon(event)) turnPage(page);
  } else if (event.keyCode === OK) {
    if (!event.repeat) startPress();
  } else {
    cancelPress();
    goBack();
  }
  event.preventDefault();
}

function isTooSoon({ repeat, timeStamp }: KeyboardEvent): boolean {
  const now = performance.now();
  if (repeat && (now - timeStamp > STALE_MS || now - lastStep < REPEAT_MS)) return true;
  lastStep = now;
  return false;
}

/** While text is typed, only Back and the vertical arrows belong to the launcher. The arrows lead on, to what was found. */
function leaveInput(event: KeyboardEvent, input: HTMLInputElement): void {
  const direction = ARROWS[event.keyCode];
  const isVertical = direction === 'up' || direction === 'down';
  if (!isVertical && event.keyCode !== TV_BACK && event.keyCode !== ESCAPE) return;
  input.blur();
  if (isVertical) step(direction);
  event.preventDefault();
}

function onKeyUp(event: KeyboardEvent): void {
  if (event.keyCode !== OK || !isPressing) return;
  cancelPress();
  const element = focused();
  if (element) activate(element);
}

function startPress(): void {
  cancelPress();
  isPressing = true;
  showPress(focused());
  holdTimer = window.setTimeout(() => {
    // Without a menu a slow press is still a press.
    if (!openContextMenu()) return;
    isPressing = false;
    showPress(null);
  }, HOLD_MS);
}

function cancelPress(): void {
  clearTimeout(holdTimer);
  isPressing = false;
  showPress(null);
}
