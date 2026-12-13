import { createAction } from '@reduxjs/toolkit';

/**
 * Dispatched by auth on logout (or by baseApi on HTTP 401).
 * Other features reset their slices in extraReducers, without importing auth.
 */
export const sessionEnded = createAction('session/ended');
