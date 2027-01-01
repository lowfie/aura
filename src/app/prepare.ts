/**
 * Makes ready what is not open yet: after a while in the background all that was painted is gone.
 * It takes the TV a moment each time, which nobody sees as long as nothing moves. So the snow and
 * the lights begin only after it.
 */
import { focusMoved } from '../core/focus';
import { applyHoliday, prepareHoliday, setHolidayPaused } from '../features/holidays/decorations';
import { PAINTED_AHEAD, paintAhead, PAINTING_MS, wakeScreens } from '../screens/screens';
import { prepareSettings } from '../screens/settings';

const STEP_MS = PAINTING_MS + 100;
/** Nothing moves: the last press was this long ago. */
const QUIET_MS = 2500;
/** The snow does not wait longer than this for somebody who goes on pressing. */
const HOLIDAY_LIMIT_MS = 8000;
/** The highlight has arrived where Home sends it. */
const AFTER_HOME_MS = 500;

let stepTimer = 0;
let holidayTimer = 0;
let settingsTimer = 0;
let lastMove = -Infinity;
focusMoved.on(() => (lastMove = performance.now()));

/** To be called when the launcher has opened. */
export function prepareScreens(): void {
  stopPreparing();
  const steps = [
    prepareHoliday,
    () => {
      prepareSettings();
      applyHoliday(); // the snow on them is a layer of its own, and a new layer means painting again
    },
    ...PAINTED_AHEAD.map((screen) => () => paintAhead(screen)),
    () => {
      wakeScreens();
      startHoliday();
    },
  ];
  lastMove = -Infinity; // the focus that was just put in place is not a press
  stepTimer = window.setInterval(() => {
    if (document.hidden || performance.now() - lastMove < QUIET_MS) return;
    steps.shift()?.();
    if (!steps.length) clearInterval(stepTimer);
  }, STEP_MS);
  holidayTimer = window.setTimeout(startHoliday, HOLIDAY_LIMIT_MS);
}

/** After Home the settings begin with the first category again. Built only when they open, it would stop their slide. */
export function prepareSettingsAgain(): void {
  clearTimeout(settingsTimer);
  settingsTimer = window.setTimeout(() => {
    prepareSettings();
    paintAhead('settings');
  }, AFTER_HOME_MS);
}

export function stopPreparing(): void {
  clearTimeout(settingsTimer);
  clearInterval(stepTimer);
  clearTimeout(holidayTimer);
}

function startHoliday(): void {
  clearTimeout(holidayTimer);
  if (!document.hidden) setHolidayPaused(false);
}
