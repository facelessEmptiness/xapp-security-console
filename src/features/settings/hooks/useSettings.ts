import { useAppDispatch, useAppSelector } from '../../../shared/hooks';
import type { Severity } from '../../../shared/types';
import {
  selectNotifySeverities,
  selectSimulateErrors,
  severityToggled,
  simulateErrorsChanged,
} from '../model/settingsSlice';

export function useSettings() {
  const dispatch = useAppDispatch();
  return {
    notifySeverities: useAppSelector(selectNotifySeverities),
    simulateErrors: useAppSelector(selectSimulateErrors),
    toggleSeverity: (s: Severity) => dispatch(severityToggled(s)),
    setSimulateErrors: (on: boolean) => dispatch(simulateErrorsChanged(on)),
  };
}
