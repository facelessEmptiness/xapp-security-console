import { capitalize } from '../../../shared/lib';
import type { Theme } from '../../../shared/theme/ThemeContext';
import { SEVERITIES, type Severity } from '../../../shared/types';
import { Card } from '../../../shared/ui';

const THEMES: Theme[] = ['light', 'dark'];

interface Props {
  theme: Theme;
  notifySeverities: Severity[];
  simulateErrors: boolean;
  onThemeChange: (theme: Theme) => void;
  onSeverityToggle: (severity: Severity) => void;
  onSimulateErrorsChange: (on: boolean) => void;
}

export function SettingsForm(props: Props) {
  const { theme, notifySeverities, simulateErrors } = props;

  return (
    <div className="grid grid-2">
      <Card title="Appearance">
        <div className="form-field">
          <span id="theme-label">Theme</span>
          <div className="segmented" role="group" aria-labelledby="theme-label">
            {THEMES.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={theme === t}
                onClick={() => props.onThemeChange(t)}
              >
                {capitalize(t)}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <Card title="Notifications">
        <fieldset className="fieldset">
          <legend className="muted small">Show alerts of these severities in the bell</legend>
          <div className="permission-grid">
            {SEVERITIES.map((s) => (
              <label key={s} className="checkbox">
                <input
                  type="checkbox"
                  checked={notifySeverities.includes(s)}
                  onChange={() => props.onSeverityToggle(s)}
                />
                <span className={`badge badge-${s}`}>{capitalize(s)}</span>
              </label>
            ))}
          </div>
          {notifySeverities.length === 0 && (
            <p className="form-error small">All severities are muted: the bell will stay empty.</p>
          )}
        </fieldset>
      </Card>

      <Card title="Developer">
        <label className="checkbox">
          <input
            type="checkbox"
            role="switch"
            checked={simulateErrors}
            onChange={(e) => props.onSimulateErrorsChange(e.target.checked)}
          />
          <span>Simulate API errors</span>
        </label>
        <p className="muted small">
          Every mock endpoint except login answers with HTTP 500 (sets{' '}
          <code>localStorage.mockFail</code>). Use it to check error states and Retry buttons. It is
          switched off on logout.
        </p>
      </Card>
    </div>
  );
}
