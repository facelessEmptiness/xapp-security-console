import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { sessionEnded } from '../../../shared/model/sessionEnded';
import { SEVERITIES, type Severity } from '../../../shared/types';
import { loadSettings } from './storage';

const settingsSlice = createSlice({
  name: 'settings',
  initialState: loadSettings,
  reducers: {
    severityToggled(state, action: PayloadAction<Severity>) {
      const set = new Set(state.notifySeverities);
      if (set.has(action.payload)) set.delete(action.payload);
      else set.add(action.payload);
      // Keep the canonical order so the notifications query key stays stable
      state.notifySeverities = SEVERITIES.filter((s) => set.has(s));
    },
    simulateErrorsChanged(state, action: PayloadAction<boolean>) {
      state.simulateErrors = action.payload;
    },
  },
  extraReducers: (builder) => {
    // Severity preferences survive logout, but error simulation is switched off
    // so the next user does not log in to a broken console
    builder.addCase(sessionEnded, (state) => {
      state.simulateErrors = false;
    });
  },
  selectors: {
    selectNotifySeverities: (state) => state.notifySeverities,
    selectSimulateErrors: (state) => state.simulateErrors,
  },
});

export const { severityToggled, simulateErrorsChanged } = settingsSlice.actions;
export const { selectNotifySeverities, selectSimulateErrors } = settingsSlice.selectors;
export const settingsReducer = settingsSlice.reducer;
