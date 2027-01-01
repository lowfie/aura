import { t } from '../i18n';
import { openHomeChooser, requestHome } from '../platform/commands';
import { tv } from '../platform/homeChooser';
import { toast } from '../ui/toast';

/** Asks to make Aura the home screen or, when something is missing, opens Home Chooser to fix it. */
export async function askToBecomeHome(): Promise<void> {
  const accepted = tv.problem ? await openHomeChooser() : await requestHome();
  if (!accepted) toast(t(tv.problem ?? 'failed'));
}
