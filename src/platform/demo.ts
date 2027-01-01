/** Example content for a desktop browser. On a TV the mock is never installed, so this does nothing. */
import './vendor/homechooser.js';
import './vendor/homechooser-mock.js';

export const isDemo = !!HomeChooser.mock;

type DemoApp = [id: string, title: string, color: string, glyph: string];

// prettier-ignore
const APPS: DemoApp[] = [
  ['youtube', 'YouTube', '#ff0033', '▶'], ['kinopoisk', 'Кинопоиск', '#ff5500', 'К'], ['okko', 'Okko', '#5b2be0', 'O'],
  ['ivi', 'Иви', '#e8114b', 'и'], ['plex', 'Plex', '#1f2326', '›'], ['jellyfin', 'Jellyfin', '#1b2a4a', 'J'],
  ['wink', 'Wink', '#ff4f12', 'W'], ['premier', 'Premier', '#101010', 'P'], ['rutube', 'Rutube', '#0d1c3a', 'R'],
  ['vk', 'VK Видео', '#0077ff', 'V'], ['spotify', 'Spotify', '#169c46', '♫'], ['twitch', 'Twitch', '#7d3cf0', 'T'],
  ['com.webos.app.browser', 'Браузер', '#2f7de1', '◎'], ['photos', 'Фото и видео', '#2aa889', '❀'],
  ['com.webos.app.livetv', 'Эфирное ТВ', '#39424e', '▣'], ['org.webosbrew.hbchannel', 'Homebrew Channel', '#cf1f5b', 'H'],
  ['music', 'Музыка', '#f0385a', '♪'], ['games', 'Игры', '#3949ab', '✦'], ['sport', 'Матч ТВ', '#d4001a', 'М'],
];

const mock = HomeChooser.mock;
if (mock) {
  mock.callerId = 'org.aura.launcher';
  mock.running = [{ id: 'youtube' }];
  mock.launchPoints = APPS.map(([id, title, color]) => ({
    launchPointId: id + '_default',
    id,
    title,
    lptype: 'default',
    icon: id,
    iconColor: color,
    params: {},
    removable: !id.startsWith('com.'),
  }));
  mock.apps = mock.launchPoints.map((p) => ({ id: p.id, title: p.title, removable: p.removable }));
  mock.inputs = [
    { id: 'com.webos.app.hdmi1', inputId: 'HDMI_1', label: 'Apple TV', port: 1, connected: true, params: {} },
    { id: 'com.webos.app.hdmi2', inputId: 'HDMI_2', label: 'PlayStation 5', port: 2, connected: true, params: {} },
    { id: 'com.webos.app.hdmi3', inputId: 'HDMI_3', label: 'HDMI 3', port: 3, connected: false, params: {} },
    { id: 'com.webos.app.hdmi4', inputId: 'HDMI_4', label: 'HDMI 4', port: 4, connected: false, params: {} },
  ];
  for (const [id, , color, glyph] of APPS) {
    const picture = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="${color}"/><text x="100" y="142" font-family="sans-serif" font-weight="700" font-size="120" fill="#fff" text-anchor="middle">${glyph}</text></svg>`;
    mock.batchIcons[`launchPointId:${id}_default#extraLargeIcon`] = {
      mimeType: 'image/svg+xml',
      dataUrl: 'data:image/svg+xml,' + encodeURIComponent(picture),
      byteLength: picture.length,
    };
  }

  // Nobody can answer Home Chooser's question here, so the demo agrees at once.
  const launchAndAgree = HomeChooser.requestHome;
  Object.assign(HomeChooser, {
    requestHome: async () => {
      mock.info.isSelectedHome = true;
      return launchAndAgree();
    },
  });
}
