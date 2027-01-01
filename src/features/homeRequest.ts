import { t } from '../i18n';
import { openHomeChooser, requestHome } from '../platform/commands';
import { tv } from '../platform/homeChooser';
import { toast } from '../ui/toast';

/** Asks to make Aura the home screen or, when something is missing for that, opens the app that fixes it. */
export async function askToBecomeHome(): Promise<void> {
  const accepted = tv.homeProblem ? await openHomeChooser() : await requestHome();
  if (!accepted) toast(t(tv.problem ?? tv.homeProblem ?? 'failed'));
}
