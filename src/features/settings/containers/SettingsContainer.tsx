import { useTheme } from '../../../shared/theme/ThemeContext';
import { SettingsForm } from '../components/SettingsForm';
import { useSettings } from '../hooks/useSettings';

/** Settings are local state only, so there are no loading or error states here */
export default function SettingsContainer() {
  const { theme, setTheme } = useTheme();
  const settings = useSettings();

  return (
    <>
      <div className="page-header">
        <h1>Settings</h1>
        <span className="muted">Saved in this browser</span>
      </div>
      <SettingsForm
        theme={theme}
        notifySeverities={settings.notifySeverities}
        simulateErrors={settings.simulateErrors}
        onThemeChange={setTheme}
        onSeverityToggle={settings.toggleSeverity}
        onSimulateErrorsChange={settings.setSimulateErrors}
      />
    </>
  );
}
