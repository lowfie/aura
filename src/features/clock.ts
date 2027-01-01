import { h } from '../core/dom';
import { locale } from '../i18n';
import { formatDate } from '../i18n/dates';
import { settings } from '../state/settings';
import { icon } from '../ui/icons';

/** Date with digital and analog time; CSS shows what the chosen style needs. */
export function clockWidget(): HTMLElement {
  const digits = h('div.clock-digits', h('span.hours'), h('i', ':'), h('span.minutes'), h('small.day-period'));
  const widget = h('div.clock', h('div.clock-date'), digits, icon('dial', 'clock-dial'));
  widget.hidden = !settings.clock;
  updateClocks(widget);
  return widget;
}

/** The small time in the top bar. */
export function barClock(): HTMLElement {
  return h('div.bar-clock', formatTime(new Date()));
}

const MINUTE = 60_000;
let shownMinute = 0;

/** Called every second, but touches the page only when a clock has to change. */
export function tickClocks(): void {
  const now = new Date();
  const minute = Math.floor(now.getTime() / MINUTE);
  if (minute !== shownMinute) {
    shownMinute = minute;
    updateClocks(document);
  } else if (settings.clock && settings.clockStyle === 'analog') {
    turnHands(document, now);
  }
}

export function clockTexts(now: Date) {
  const time = formatTime(now);
  const [, hours, minutes, dayPeriod] = /^(\d+)\D(\d+)\s*(.*)$/.exec(time) ?? ['', time, '', ''];
  return { time, hours, minutes, dayPeriod, day: formatDay(now) };
}

/** Brings every clock inside the element up to date. */
export function updateClocks(root: ParentNode): void {
  const now = new Date();
  const { time, hours, minutes, dayPeriod, day } = clockTexts(now);
  setText(root, '.bar-clock', time);
  setText(root, '.hours', hours);
  setText(root, '.minutes', minutes);
  setText(root, '.day-period', dayPeriod);
  setText(root, '.clock-date', day);
  turnHands(root, now);
}

function setText(root: ParentNode, selector: string, text: string): void {
  root.querySelectorAll(selector).forEach((element) => {
    if (element.textContent !== text) element.textContent = text;
  });
}

function turnHands(root: ParentNode, now: Date): void {
  const minutes = now.getMinutes() + now.getSeconds() / 60;
  const hours = (now.getHours() % 12) + minutes / 60;
  const angles = { hour: hours * 30, minute: minutes * 6, second: now.getSeconds() * 6 };
  for (const [hand, angle] of Object.entries(angles)) {
    root
      .querySelectorAll(`.clock-dial .${hand}`)
      .forEach((line) => line.setAttribute('transform', `rotate(${angle} 100 100)`));
  }
}

function formatTime(date: Date): string {
  const format = { hour: 'numeric', minute: '2-digit', hour12: !settings.h24 } as const;
  return formatDate(date, settings.h24 ? locale() : 'en-US', format);
}

function formatDay(date: Date): string {
  const text = formatDate(date, locale(), { weekday: 'long', day: 'numeric', month: 'long' });
  return text.charAt(0).toUpperCase() + text.slice(1);
}
