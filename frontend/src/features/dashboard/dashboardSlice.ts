import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { forceLogoutWithMessage, logout } from '@/features/auth/authSlice';
import { api, ApiClientError } from '@/services/api';
import type { DashboardSummary } from '@/types';

export interface DashboardState {
  summary: DashboardSummary | null;
  isLoading: boolean;
  error: string | null;
}

const initialState: DashboardState = {
  summary: null,
  isLoading: false,
  error: null,
};

interface DashboardResponseData {
  dashboard: DashboardSummary;
}

export const fetchDashboard = createAsyncThunk<
  DashboardSummary,
  void,
  { rejectValue: string }
>('dashboard/fetchDashboard', async (_, { rejectWithValue }) => {
  try {
    const data = await api.get<DashboardResponseData>('/dashboard');
    return data.dashboard;
  } catch (err) {
    if (err instanceof ApiClientError) {
      return rejectWithValue(err.message);
    }
    return rejectWithValue('Failed to load dashboard metrics');
  }
});

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    clearDashboardError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboard.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchDashboard.fulfilled, (state, action) => {
        state.isLoading = false;
        state.summary = action.payload;
        state.error = null;
      })
      .addCase(fetchDashboard.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload ?? 'Failed to load dashboard metrics';
      })
      .addCase(logout, (state) => {
        state.summary = null;
        state.isLoading = false;
        state.error = null;
      })
      .addCase(forceLogoutWithMessage, (state) => {
        state.summary = null;
        state.isLoading = false;
        state.error = null;
      });
  },
});

export const { clearDashboardError } = dashboardSlice.actions;

export default dashboardSlice.reducer;
