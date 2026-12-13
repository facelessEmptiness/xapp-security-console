import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { sessionEnded } from '../../../shared/model/sessionEnded';
import type { XAppStatus } from '../../../shared/types';

export type XAppStatusFilter = 'all' | XAppStatus;

export interface XAppsState {
  filters: { status: XAppStatusFilter; search: string };
  selectedId: string | null;
}

const initialState: XAppsState = {
  filters: { status: 'all', search: '' },
  selectedId: null,
};

const xappsSlice = createSlice({
  name: 'xapps',
  initialState,
  reducers: {
    statusFilterChanged(state, action: PayloadAction<XAppStatusFilter>) {
      state.filters.status = action.payload;
    },
    searchChanged(state, action: PayloadAction<string>) {
      state.filters.search = action.payload;
    },
    filtersReset(state) {
      state.filters = initialState.filters;
    },
    xappSelected(state, action: PayloadAction<string | null>) {
      state.selectedId = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(sessionEnded, () => initialState);
  },
  selectors: {
    selectXAppFilters: (state) => state.filters,
    selectSelectedXAppId: (state) => state.selectedId,
  },
});

export const { statusFilterChanged, searchChanged, filtersReset, xappSelected } =
  xappsSlice.actions;
export const { selectXAppFilters, selectSelectedXAppId } = xappsSlice.selectors;
export const xappsReducer = xappsSlice.reducer;
