import { SEVERITIES, type Severity } from '../../../shared/types';

export const SETTINGS_STORAGE_KEY = 'settings';
/** Read by the mock API (src/mocks/handlers/utils.ts): '1' makes every endpoint except login return 500 */
export const MOCK_FAIL_STORAGE_KEY = 'mockFail';

export interface SettingsState {
  notifySeverities: Severity[];
  simulateErrors: boolean;
}

export const defaultSettings: SettingsState = {
  notifySeverities: [...SEVERITIES],
  simulateErrors: false,
};

export function loadSettings(): SettingsState {
  try {
    const raw = JSON.parse(
      localStorage.getItem(SETTINGS_STORAGE_KEY) ?? 'null',
    ) as Partial<SettingsState> | null;
    const saved = Array.isArray(raw?.notifySeverities)
      ? raw.notifySeverities
      : defaultSettings.notifySeverities;
    return {
      notifySeverities: SEVERITIES.filter((s) => saved.includes(s)),
      simulateErrors: localStorage.getItem(MOCK_FAIL_STORAGE_KEY) === '1',
    };
  } catch {
    return defaultSettings;
  }
}

/** Called by the store subscription whenever the settings slice changes */
export function saveSettings(settings: SettingsState): void {
  localStorage.setItem(
    SETTINGS_STORAGE_KEY,
    JSON.stringify({ notifySeverities: settings.notifySeverities }),
  );
  if (settings.simulateErrors) localStorage.setItem(MOCK_FAIL_STORAGE_KEY, '1');
  else localStorage.removeItem(MOCK_FAIL_STORAGE_KEY);
}
