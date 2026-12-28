import { useSyncExternalStore } from 'react';
import { useStore } from '../state/store';
import { IconMoon, IconSun } from './icons';

const deviceDark = () => matchMedia('(prefers-color-scheme: dark)');
const watchDevice = (changed: () => void) => {
  const m = deviceDark();
  m.addEventListener('change', changed);
  return () => m.removeEventListener('change', changed);
};

/**
 * Switches between light and dark, going by what's on screen, so every click changes it.
 * Going back to the device's own mode saves "system", so the app follows the device again.
 */
export function ThemeButton() {
  const ui = useStore((s) => s.uiTheme);
  const setUi = useStore((s) => s.setUiTheme);
  const device = useSyncExternalStore(watchDevice, () => deviceDark().matches) ? 'dark' : 'light';
  const shown = ui === 'system' ? device : ui;
  const next = shown === 'dark' ? 'light' : 'dark';
  return (
    <button className="icon-btn" onClick={() => setUi(next === device ? 'system' : next)} title={`Switch to ${next} mode`} aria-label={`Switch to ${next} mode`}>
      {shown === 'dark' ? <IconMoon /> : <IconSun />}
    </button>
  );
}
