import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  api,
  ApiClientError,
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from '@/services/api';
import type { AuthUser } from '@/types';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

interface AuthResponseData {
  token: string;
  user: AuthUser;
}

interface MeResponseData {
  user: AuthUser;
}

export interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
}

const initialToken = getStoredToken();

const initialState: AuthState = {
  user: null,
  token: initialToken,
  isInitialized: !initialToken,
  isLoading: false,
  error: null,
};

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiClientError) {
    return err.message;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

export const registerUser = createAsyncThunk<
  AuthResponseData,
  RegisterPayload,
  { rejectValue: string }
>('auth/registerUser', async (payload, { rejectWithValue }) => {
  try {
    const data = await api.post<AuthResponseData>('/auth/register', payload, {
      skipAuth: true,
    });
    setStoredToken(data.token);
    return data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Registration failed'));
  }
});

export const loginUser = createAsyncThunk<
  AuthResponseData,
  LoginPayload,
  { rejectValue: string }
>('auth/loginUser', async (payload, { rejectWithValue }) => {
  try {
    const data = await api.post<AuthResponseData>('/auth/login', payload, {
      skipAuth: true,
    });
    setStoredToken(data.token);
    return data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Invalid email or password'));
  }
});

export const fetchCurrentUser = createAsyncThunk<
  AuthUser,
  void,
  { rejectValue: string }
>('auth/fetchCurrentUser', async (_, { rejectWithValue }) => {
  try {
    const data = await api.get<MeResponseData>('/auth/me');
    return data.user;
  } catch (err) {
    clearStoredToken();
    return rejectWithValue(extractErrorMessage(err, 'Session expired'));
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      clearStoredToken();
      state.user = null;
      state.token = null;
      state.error = null;
      state.isLoading = false;
      state.isInitialized = true;
    },
    clearAuthError(state) {
      state.error = null;
    },
    forceLogoutWithMessage(state, action: PayloadAction<string>) {
      clearStoredToken();
      state.user = null;
      state.token = null;
      state.error = action.payload;
      state.isLoading = false;
      state.isInitialized = true;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(registerUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isInitialized = true;
        state.error = null;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload ?? 'Registration failed';
        state.isInitialized = true;
      })
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isInitialized = true;
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload ?? 'Sign in failed';
        state.isInitialized = true;
      })
      .addCase(fetchCurrentUser.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload;
        state.isInitialized = true;
        state.error = null;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.isLoading = false;
        state.user = null;
        state.token = null;
        state.isInitialized = true;
      });
  },
});

export const { logout, clearAuthError, forceLogoutWithMessage } = authSlice.actions;

export default authSlice.reducer;
