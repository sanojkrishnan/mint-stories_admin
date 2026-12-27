import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { loginAdmin, restoreAdminSession } from '../../services/authService';
import { clearStoredSession, readStoredSession } from '../../services/tokenStorage';
import type { AdminSession } from '../../types/admin';

interface AuthState {
  session: AdminSession | null;
  status: 'restoring' | 'unavailable' | 'idle' | 'loading' | 'failed';
  error: string | null;
}

const initialState: AuthState = {
  session: readStoredSession(),
  status: 'idle',
  error: null,
};

// Run once before routing, with manual retry for temporary failures.
export const restoreSession = createAsyncThunk('auth/restore', restoreAdminSession);

export const submitLogin = createAsyncThunk(
  'auth/login',
  async (credentials: { email: string; password: string }) =>
    loginAdmin(credentials.email, credentials.password),
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    /** Clears admin credentials after logout or expiry. */
    sessionExpired(state) {
      clearStoredSession();
      state.session = null;
      state.status = 'idle';
      state.error = null;
    },
    /** Clears the previous login error when the form changes. */
    clearLoginError(state) {
      state.error = null;
      state.status = 'idle';
    },
  },
  extraReducers(builder) {
    builder
      .addCase(restoreSession.pending, state => { state.status = 'restoring'; })
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.session = action.payload;
        state.status = 'idle';
      })
      .addCase(restoreSession.rejected, state => { state.status = 'unavailable'; })
      .addCase(submitLogin.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(submitLogin.fulfilled, (state, action: PayloadAction<AdminSession>) => {
        state.session = action.payload;
        state.status = 'idle';
      })
      .addCase(submitLogin.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message || 'Login failed. Try again.';
      });
  },
});

export const { clearLoginError, sessionExpired } = authSlice.actions;
export default authSlice.reducer;
