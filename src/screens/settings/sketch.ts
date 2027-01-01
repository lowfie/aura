/**
 * Draws the main or the apps screen as a small picture. A real copy of a screen has 300 elements, and
 * a TV needs a quarter of a second to paint it; this takes it a few milliseconds. All measures are
 * those of the 1920 x 1080 stage, see the styles of each part.
 */
import { pictureOf, svgUrl, type Picture } from '../../core/images';
import { STAGE_HEIGHT, STAGE_WIDTH } from '../../core/screen';
import { clockTexts } from '../../features/clock';
import { visibleInputs } from '../../features/devices';
import { figureDrawings } from '../../features/holidays/actors';
import { holidayStill } from '../../features/holidays/decorations';
import { BULBS, placeOf } from '../../features/holidays/garland';
import { CLOCK_FONTS, clockLook } from '../../features/theme';
import { glowOf } from '../../features/tiles/tile';
import { drawShade } from '../../features/wallpaper/shade';
import { cityName } from '../../features/weather/cities';
import { describeWeather } from '../../features/weather/conditions';
import { forecast } from '../../features/weather/forecast';
import { degrees, SHOWN_DAYS, SHOWN_HOURS } from '../../features/weather/widget';
import { locale, t } from '../../i18n';
import { formatDate } from '../../i18n/dates';
import { appIcon } from '../../platform/appIcons';
import { tv, type AppItem } from '../../platform/homeChooser';
import { favoriteApps, orderedApps } from '../../state/layout';
import { settings } from '../../state/settings';
import { iconMarkup, type IconName } from '../../ui/icons';

const LEFT = 90;
const RIGHT = STAGE_WIDTH - LEFT;
const WIDGET_TOP = 180;
const WIDGET_GAP = 28;
const DOCK_TOP = 700;
const TILE_GAP = 36;
const ROW_GAP = 26;
const NAME_HEIGHT = 48;
const VISIBLE_ROWS = 3;
const MAX_INPUTS = 4;

const RADIUS = { small: 14, medium: 26, large: 40 } as const;
/** The same colours as in theme.css. */
const THEMES = {
  dark: {
    text: '#f5f6fa',
    dimmed: 'rgba(240, 243, 255, 0.72)',
    panel: '17, 21, 35',
    alpha: { opLow: 0.72, opMid: 0.44, opHigh: 0.26 },
    sheen: 0.12,
    control: 'rgba(255, 255, 255, 0.14)',
    border: 'rgba(255, 255, 255, 0.14)',
    veil: 'rgba(0, 0, 0, 0.34)',
  },
  light: {
    text: '#14161c',
    dimmed: 'rgba(20, 22, 28, 0.66)',
    panel: '244, 246, 250',
    alpha: { opLow: 0.9, opMid: 0.74, opHigh: 0.58 },
    sheen: 0.4,
    control: 'rgba(20, 22, 28, 0.1)',
    border: 'rgba(255, 255, 255, 0.5)',
    veil: 'rgba(238, 241, 246, 0.72)',
  },
} as const;

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface TextStyle {
  size: number;
  weight?: number;
  color?: string;
  align?: CanvasTextAlign;
  family?: string;
  /** Space between the letters, in em like in CSS. */
  gap?: string;
  /** Longer texts are cut off. */
  width?: number;
}

export interface SketchOptions {
  screen: 'main' | 'apps';
  /** App to highlight on the apps screen. */
  appKey?: string;
  /** Called when a picture has arrived that was missing. */
  onLoad: () => void;
}

/** Draws from the current settings; the canvas is transparent where the wallpaper is. */
export function drawSketch(context: CanvasRenderingContext2D, { screen, appKey, onLoad }: SketchOptions): void {
  const theme = THEMES[settings.theme];
  const radius = RADIUS[settings.corners];
  const still = holidayStill();

  const scale = context.canvas.height / STAGE_HEIGHT;
  const picture = (url: string, height: number) => pictureOf(url, height * scale, onLoad);

  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, context.canvas.width, context.canvas.height);
  context.scale(context.canvas.width / STAGE_WIDTH, context.canvas.height / STAGE_HEIGHT);
  context.textBaseline = 'middle';
  drawShade(context, STAGE_WIDTH, STAGE_HEIGHT);
  if (screen === 'apps') {
    context.fillStyle = theme.veil;
    context.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  }
  drawParticles();
  if (screen === 'main') drawMain();
  else drawApps();
  drawBar();
  drawLights();

  // ---- screens ----

  function drawMain(): void {
    const isSide = settings.clockStyle === 'center' || settings.clockStyle === 'compact' || !settings.clock;
    const weather = drawWeather();
    drawInputs(isSide ? LEFT : null, weather ? weather.x - WIDGET_GAP : RIGHT);
    if (settings.clock) drawClock();

    const apps = favoriteApps(tv.apps);
    const { width, height } = tileSize();
    const rows = Math.max(1, Math.ceil(apps.length / settings.columns));
    const dockHeight = 66 + rows * (height + NAME_HEIGHT) + (rows - 1) * ROW_GAP;
    panel({ x: LEFT - 34, y: DOCK_TOP, width: RIGHT - LEFT + 68, height: dockHeight }, radius + 20);
    drawFigures();
    apps.forEach((app, i) => drawTile(app, tilePlace(i, DOCK_TOP + 34, width, height), i === 0));
  }

  function drawApps(): void {
    const apps = orderedApps(tv.apps);
    const { width, height } = tileSize();
    const row = Math.floor(
      Math.max(
        0,
        apps.findIndex(({ key }) => key === appKey),
      ) / settings.columns,
    );
    const hidden = Math.max(0, row - VISIBLE_ROWS + 1) * (height + NAME_HEIGHT + ROW_GAP);
    context.save();
    context.beginPath();
    context.rect(0, 136, STAGE_WIDTH, STAGE_HEIGHT);
    context.clip();
    text(t('tabApps'), LEFT, 211 - hidden, {
      size: 52,
      weight: 700,
      color: settings.theme === 'light' ? theme.text : '#fff',
    });
    apps.forEach((app, i) => drawTile(app, tilePlace(i, 286 - hidden, width, height), app.key === appKey));
    context.restore();
  }

  // ---- tiles ----

  function tileSize(): { width: number; height: number } {
    const width = (RIGHT - LEFT - TILE_GAP * (settings.columns - 1)) / settings.columns;
    return { width, height: width * 0.6 };
  }

  function tilePlace(index: number, top: number, width: number, height: number): Box {
    const row = Math.floor(index / settings.columns);
    const x = LEFT + (index % settings.columns) * (width + TILE_GAP);
    return { x, y: top + row * (height + NAME_HEIGHT + ROW_GAP), width, height };
  }

  function drawTile(app: AppItem, place: Box, isFocused: boolean): void {
    if (place.y > STAGE_HEIGHT || place.y + place.height < 0) return;
    const grow = isFocused ? 0.045 : 0;
    const box = {
      x: place.x - place.width * grow,
      y: place.y - place.height * grow,
      width: place.width * (1 + 2 * grow),
      height: place.height * (1 + 2 * grow),
    };
    const icon = appIcon(app.key);
    if (isFocused) drawLight(app, place);
    if (isFocused)
      fillBox(
        { x: box.x - 6, y: box.y - 6, width: box.width + 12, height: box.height + 12 },
        radius + 6,
        settings.accent,
      );
    fillBox(box, radius, icon?.edgeColor ?? app.color ?? '#38404f');
    const share = icon?.isWide ? 1 : icon?.edgeColor ? 0.82 : 0.62;
    const art = icon && picture(icon.url, place.height * share);
    if (art) drawInside(art, box, share);
    else if (!icon)
      text(app.title, box.x + box.width / 2, box.y + box.height / 2, {
        size: place.width * 0.115,
        weight: 650,
        color: '#fff',
        align: 'center',
        width: box.width - 36,
      });
    shine(box, radius, 0.17, box.height * 0.45);
    drawSnow(box, radius, isFocused);
    if (settings.labels === 'onFocus' && !isFocused) return;
    const isOnPanel = screen === 'main' || settings.theme === 'light';
    text(app.title, place.x + place.width / 2, place.y + place.height + 34, {
      size: 24,
      weight: isFocused ? 600 : 500,
      color: isFocused ? theme.text : isOnPanel ? theme.dimmed : THEMES.dark.dimmed,
      align: 'center',
      width: place.width,
    });
  }

  /** The light behind the highlighted tile, see features/ambient.ts. */
  function drawLight(app: AppItem, place: Box): void {
    const color = settings.ambient && glowOf(app);
    if (!color) return;
    context.save();
    context.globalAlpha = settings.theme === 'light' ? 0.6 : 0.72;
    context.translate(place.x + place.width / 2, place.y + place.height / 2 + 20);
    context.scale(470, 290);
    const light = context.createRadialGradient(0, 0, 0, 0, 0, 1);
    light.addColorStop(0, color);
    light.addColorStop(1, 'rgba(0, 0, 0, 0)');
    context.fillStyle = light;
    context.fillRect(-1, -1, 2, 2);
    context.restore();
  }

  /** Fits a picture into a share of the height, or fills the box with it. */
  function drawInside({ image, ratio }: Picture, box: Box, share: number): void {
    const height = box.height * share;
    const width = Math.min(box.width, ratio * height);
    context.drawImage(image, box.x + (box.width - width) / 2, box.y + (box.height - height) / 2, width, height);
  }

  // ---- widgets ----

  function drawClock(): void {
    const look = clockLook();
    const { hours, minutes, dayPeriod, day } = clockTexts(new Date());
    const { clockStyle: style } = settings;
    const isCard = style === 'card';
    const size = { center: 200, stacked: 172, card: 140 }[style as string] ?? 176;
    const digits: TextStyle = {
      size: size * look.scale,
      weight: look.weight,
      family: look.family,
      gap: look.gap,
      color: look.color.replace('var(--accent)', settings.accent).replace('var(--text)', theme.text),
    };
    const color = digits.color;
    const time = `${hours}:${minutes}`;
    context.save();
    context.globalAlpha = settings.clockOpacity / 100;
    const x = isCard ? LEFT + 44 : LEFT;
    const y = isCard ? WIDGET_TOP + 49 : WIDGET_TOP + 23;
    const middle = y + 23 + (digits.size * 1.1) / 2;
    if (style === 'center') {
      text(day, STAGE_WIDTH / 2, y, { size: 34, weight: 600, color, align: 'center' });
      text(time, STAGE_WIDTH / 2, middle, { ...digits, align: 'center' });
    } else if (style !== 'compact') {
      if (isCard) {
        const width = Math.max(textWidth(day, { size: 34, weight: 600 }), textWidth(time, digits)) + 88;
        panel({ x: LEFT, y: WIDGET_TOP, width, height: 90 + digits.size * 1.1 }, radius + 10);
      }
      text(day, x, y, { size: 34, weight: 600, color });
      if (style === 'analog') drawDial(LEFT, y + 41, 300 * look.dialScale, color ?? '#fff');
      else if (style === 'stacked') {
        text(hours, x, y + 37 + digits.size * 0.45, digits);
        text(minutes, x, y + 37 + digits.size * 1.35, { ...digits, color: settings.accent });
      } else {
        if (style === 'outline') outline(time, x, middle, digits);
        else text(time, x, middle, digits);
        if (dayPeriod)
          text(dayPeriod, x + textWidth(time, digits) + 24, middle + digits.size * 0.25, {
            ...digits,
            size: digits.size * 0.26,
          });
      }
    }
    context.restore();
  }

  function drawDial(x: number, y: number, size: number, color: string): void {
    const now = new Date();
    const middle = { x: x + size / 2, y: y + size / 2 };
    const hand = (turn: number, length: number, width: number, paint: string) => {
      const angle = turn * Math.PI * 2;
      context.beginPath();
      context.moveTo(middle.x, middle.y);
      context.lineTo(middle.x + Math.sin(angle) * length * size, middle.y - Math.cos(angle) * length * size);
      context.strokeStyle = paint;
      context.lineWidth = width;
      context.lineCap = 'round';
      context.stroke();
    };
    context.beginPath();
    context.arc(middle.x, middle.y, size * 0.48, 0, Math.PI * 2);
    context.strokeStyle = color;
    context.lineWidth = 5;
    context.stroke();
    for (let hour = 0; hour < 12; hour++) {
      const angle = (hour / 12) * Math.PI * 2;
      circle(middle.x + Math.sin(angle) * size * 0.4, middle.y - Math.cos(angle) * size * 0.4, 5, color);
    }
    const minutes = now.getMinutes() / 60;
    hand(((now.getHours() % 12) + minutes) / 12, 0.23, 12, color);
    hand(minutes, 0.35, 8, color);
    hand(now.getSeconds() / 60, 0.37, 4, settings.accent);
  }

  function drawInputs(left: number | null, right: number): void {
    const inputs = visibleInputs().slice(0, MAX_INPUTS);
    if (settings.devices === 'off' || !inputs.length) return;
    const isCards = settings.devices === 'cards';
    const width = isCards ? 440 : 380;
    const height = 84 + (isCards ? Math.ceil(inputs.length / 2) * 134 - 12 : inputs.length * 58);
    const x = left ?? right - width;
    panel({ x, y: WIDGET_TOP, width, height }, radius);
    text(t('devices'), x + 30, WIDGET_TOP + 37, { size: 22, color: theme.dimmed });
    inputs.forEach(({ title, connected }, i) => {
      const color = connected ? theme.text : theme.dimmed;
      const cell = isCards
        ? { x: x + 22 + (i % 2) * 204, y: WIDGET_TOP + 63 + Math.floor(i / 2) * 134, width: 192, height: 122 }
        : { x: x + 22, y: WIDGET_TOP + 63 + i * 58, width: 336, height: 58 };
      if (isCards) fillBox(cell, Math.min(radius, 20), theme.control);
      drawIcon('hdmi', cell.x + 33, cell.y + (isCards ? 34 : 29), 34, color);
      const place = isCards ? { x: cell.x + 16, y: cell.y + 82 } : { x: cell.x + 66, y: cell.y + 29 };
      text(title, place.x, place.y, { size: 24, color, width: isCards ? 160 : 220 });
      if (connected) circle(cell.x + cell.width - 23, cell.y + (isCards ? 25 : 29), 7, '#34d058');
    });
  }

  /** Gives the place it takes, or null when there is nothing to show. */
  function drawWeather(): Box | null {
    const data = forecast();
    if (!settings.weather || !data) return null;
    const style = settings.weatherStyle;
    const isBare = style === 'minimal';
    const isLine = style === 'line';
    const color = isBare ? '#fff' : theme.text;
    const dimmed = isBare ? 'rgba(255, 255, 255, 0.75)' : theme.dimmed;

    const condition = describeWeather(data.code, data.isDay);
    const iconSize = isLine ? 52 : isBare ? 100 : 76;
    const now = degrees(data.temperature);
    const nowStyle: TextStyle = { size: isLine ? 46 : isBare ? 100 : 72, weight: 300, color };
    const notes: [string, TextStyle][] = [
      [cityName(settings.city).split(',')[0], { size: 26, weight: 600, color }],
      [t(condition.text), { size: 22, color: dimmed }],
    ];
    if (!isLine) notes.push([`${t('feels')} ${degrees(data.feelsLike)}`, { size: 22, color: dimmed }]);

    // As wide as its first line, like the real one.
    const padding = isBare ? 0 : isLine ? 28 : 32;
    const beforeNotes = iconSize + 44 + textWidth(now, nowStyle);
    const width = 2 * padding + beforeNotes + Math.max(...notes.map((note) => textWidth(...note)));
    const height = { full: 328, hours: 284, details: 260, line: 92, minimal: 130 }[style];
    const box = { x: RIGHT - width, y: WIDGET_TOP, width, height };
    const middle = box.y + (isLine ? 46 : isBare ? 50 : 72);
    if (!isBare) panel(box, radius);
    drawIcon(condition.icon, box.x + padding + iconSize / 2, middle, iconSize, color);
    text(now, box.x + padding + iconSize + 22, middle, nowStyle);
    notes.forEach(([content, noteStyle], i) => {
      text(content, box.x + padding + beforeNotes, middle + (i - (notes.length - 1) / 2) * 31, noteStyle);
    });
    if (isLine || isBare) return box;

    context.fillStyle = theme.border;
    context.fillRect(box.x + 32, box.y + 139, box.width - 64, 2);
    if (style === 'details') {
      const facts = [
        [t('wind'), `${Math.round(data.wind)} ${t('ms')}`],
        [t('humidity'), `${Math.round(data.humidity)}%`],
        [t('sunrise'), data.sunrise],
        [t('sunset'), data.sunset],
      ];
      facts.forEach(([label, value], i) => {
        const cell = (box.width - 64 - 36) / 2;
        const at = { x: box.x + 32 + (i % 2) * (cell + 36), y: box.y + 173 + Math.floor(i / 2) * 46 };
        text(label, at.x, at.y, { size: 24, color: dimmed, width: cell - 64 });
        text(value, at.x + cell, at.y, { size: 24, color, align: 'right' });
      });
      return box;
    }
    const columns =
      style === 'full'
        ? data.days.slice(1, 1 + SHOWN_DAYS).map((day) => ({
            title: formatDate(new Date(`${day.date}T12:00`), locale(), { weekday: 'short' }),
            icon: describeWeather(day.code).icon,
            value: day.max,
            note: degrees(day.min),
          }))
        : SHOWN_HOURS.map((index) => data.hours[index])
            .filter(Boolean)
            .map((hour) => ({
              title: hour.time,
              icon: describeWeather(hour.code, hour.isDay).icon,
              value: hour.temperature,
              note: '',
            }));
    columns.forEach(({ title, icon, value, note }, i) => {
      const at = box.x + 32 + ((i + 0.5) * (box.width - 64)) / columns.length;
      text(title, at, box.y + 172, { size: 22, color: dimmed, align: 'center' });
      drawIcon(icon, at, box.y + 207, 34, color);
      text(degrees(value), at, box.y + 243, { size: 24, color, align: 'center' });
      text(note, at, box.y + 278, { size: 22, color: dimmed, align: 'center' });
    });
    return box;
  }

  // ---- top bar and holidays ----

  function drawBar(): void {
    const tabs = [t('tabMain'), t('tabApps')];
    const widths = tabs.map((label) => textWidth(label, { size: 26 }) + 60);
    const active = screen === 'main' ? 0 : 1;
    const left = { x: LEFT, y: 44, width: widths[0] + widths[1] + 20, height: 76 };
    panel(left, 38, 0.1);
    let x = LEFT + 7;
    tabs.forEach((label, i) => {
      if (i === active) fillBox({ x, y: 51, width: widths[i], height: 62 }, 31, theme.control);
      text(label, x + widths[i] / 2, 82, {
        size: 26,
        color: i === active ? theme.text : theme.dimmed,
        align: 'center',
      });
      x += widths[i] + 6;
    });
    const icons: IconName[] = ['wifi', 'tv', 'gear'];
    if (settings.inputs && visibleInputs().length) icons.unshift('hdmi');
    const width = icons.length * 82 + 8;
    panel({ x: RIGHT - width, y: 44, width, height: 76 }, 38, 0.1);
    icons.forEach((name, i) => drawIcon(name, RIGHT - width + 45 + i * 82, 82, 34, theme.dimmed));
    if (screen === 'apps' || !settings.clock || settings.clockStyle === 'compact') {
      const color = screen === 'apps' ? theme.text : '#fff';
      text(clockTexts(new Date()).time, STAGE_WIDTH / 2, 82, { size: 30, weight: 600, color, align: 'center' });
    }
  }

  function drawParticles(): void {
    for (const { drawing, x, y, size, angle } of still?.particles ?? []) {
      const flake = picture(drawing, size);
      if (!flake) continue;
      context.save();
      context.translate(x, y);
      context.rotate(angle);
      context.drawImage(flake.image, -size / 2, -size / 2, size, size);
      context.restore();
    }
  }

  function drawFigures(): void {
    let right = STAGE_WIDTH - 130;
    for (const { size, markup } of figureDrawings().reverse()) {
      const figure = picture(svgUrl(markup), size);
      if (figure) context.drawImage(figure.image, right - size, DOCK_TOP + 6 - size, size, size);
      right -= size;
    }
  }

  function drawLights(): void {
    const colors = still?.lights ?? [];
    if (!colors.length) return;
    for (let i = 0; i < BULBS; i++) {
      const { x, y } = placeOf(i);
      const color = colors[i % colors.length];
      circle(x, y + 16, 26, `${color}40`);
      circle(x, y + 16, 11, color);
    }
  }

  function drawSnow({ x, y, width }: Box, corner: number, isBare = false): void {
    if (!still?.hasSnow || isBare) return;
    context.beginPath();
    context.moveTo(x + corner * 0.6, y);
    context.lineTo(x + width - corner * 0.6, y);
    context.strokeStyle = '#eef4fd';
    context.lineWidth = 14;
    context.lineCap = 'round';
    context.stroke();
  }

  // ---- pen ----

  function panel(box: Box, corner: number, extraAlpha = 0): void {
    fillBox(box, corner, `rgba(${theme.panel}, ${theme.alpha[settings.opacity] + extraAlpha})`);
    shine(box, corner, theme.sheen);
    drawSnow(box, corner);
  }

  /** Light from above on glass and tiles. */
  function shine(box: Box, corner: number, strength: number, height = 120): void {
    const light = context.createLinearGradient(0, box.y, 0, box.y + height);
    light.addColorStop(0, `rgba(255, 255, 255, ${strength})`);
    light.addColorStop(1, 'rgba(255, 255, 255, 0)');
    fillBox(box, corner, light);
  }

  function fillBox({ x, y, width, height }: Box, corner: number, color: string | CanvasGradient): void {
    const r = Math.min(corner, height / 2, width / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + width, y, x + width, y + height, r);
    context.arcTo(x + width, y + height, x, y + height, r);
    context.arcTo(x, y + height, x, y, r);
    context.arcTo(x, y, x + width, y, r);
    context.fillStyle = color;
    context.fill();
  }

  function circle(x: number, y: number, r: number, color: string): void {
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fillStyle = color;
    context.fill();
  }

  function drawIcon(name: IconName, x: number, y: number, size: number, color: string): void {
    const art = picture(svgUrl(iconMarkup(name, color)), size);
    if (art) context.drawImage(art.image, x - size / 2, y - size / 2, size, size);
  }

  function setFont({ size, weight = 500, family = 'Inter', align = 'left', gap = '0em' }: TextStyle): void {
    context.font = `${weight} ${size}px '${family}', Inter, sans-serif`;
    context.textAlign = align;
    context.letterSpacing = `${parseFloat(gap) * size}px`;
  }

  function textWidth(content: string, style: TextStyle): number {
    setFont(style);
    return context.measureText(content).width;
  }

  function text(content: string, x: number, y: number, style: TextStyle): void {
    setFont(style);
    context.fillStyle = style.color ?? theme.text;
    context.fillText(shorten(content, style.width), x, y);
  }

  function outline(content: string, x: number, y: number, style: TextStyle): void {
    setFont(style);
    context.strokeStyle = style.color ?? theme.text;
    context.lineWidth = 5;
    context.strokeText(content, x, y);
  }

  function shorten(content: string, width = Infinity): string {
    if (context.measureText(content).width <= width) return content;
    let length = content.length - 1;
    while (length > 1 && context.measureText(`${content.slice(0, length)}…`).width > width) length--;
    return `${content.slice(0, length)}…`;
  }
}

/** The fonts of the clock are read from disk only when they are needed. */
export function loadClockFont(onLoad: () => void): void {
  const { family } = CLOCK_FONTS[settings.clockFont];
  const font = `600 40px '${family}'`;
  if (!document.fonts.check(font)) void document.fonts.load(font).then(onLoad);
}
