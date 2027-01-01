import { aboutPane } from './about';
import { appearancePane } from './appearance';
import { appsPane } from './apps';
import { clockPane } from './clock';
import { holidaysPane } from './holidays';
import { homePane } from './home';
import type { Pane } from './pane';
import { systemPane } from './system';
import { wallpaperPane } from './wallpaper';
import { weatherPane } from './weather';

export const PANES: Pane[] = [
  appearancePane,
  wallpaperPane,
  clockPane,
  homePane,
  appsPane,
  weatherPane,
  holidaysPane,
  systemPane,
  aboutPane,
];
