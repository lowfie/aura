import type { Child } from '../../../core/dom';
import type { TextKey } from '../../../i18n';
import type { IconName } from '../../../ui/icons';

/** One category of the settings. To add another: write a file like the ones here and list it in index.ts. */
export interface Pane {
  title: TextKey;
  icon: IconName;
  content: () => Child[];
  /** Forgets temporary state when the pane is opened again. */
  reset?: () => void;
}
