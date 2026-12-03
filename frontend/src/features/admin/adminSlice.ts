import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { forceLogoutWithMessage, logout } from '@/features/auth/authSlice';
import { api, ApiClientError } from '@/services/api';
import type { AdminDashboardSummary, AdminUser } from '@/types';

export interface AdminUsersQuery {
  search?: string;
  status?: 'active' | 'blocked';
}

export interface AdminState {
  dashboard: AdminDashboardSummary | null;
  users: AdminUser[];
  selectedUser: AdminUser | null;
  isLoading: boolean;
  isUpdatingStatus: boolean;
  error: string | null;
}

const initialState: AdminState = {
  dashboard: null,
  users: [],
  selectedUser: null,
  isLoading: false,
  isUpdatingStatus: false,
  error: null,
};

function extractError(err: unknown, fallback: string): string {
  if (err instanceof ApiClientError) {
    return err.message;
  }
  return fallback;
}

export const fetchAdminDashboard = createAsyncThunk<
  AdminDashboardSummary,
  void,
  { rejectValue: string }
>('admin/fetchAdminDashboard', async (_, { rejectWithValue }) => {
  try {
    const data = await api.get<{ dashboard: AdminDashboardSummary }>('/admin/dashboard');
    return data.dashboard;
  } catch (err) {
    return rejectWithValue(extractError(err, 'Failed to load admin dashboard'));
  }
});

export const fetchAdminUsers = createAsyncThunk<
  AdminUser[],
  AdminUsersQuery | undefined,
  { rejectValue: string }
>('admin/fetchAdminUsers', async (query, { rejectWithValue }) => {
  try {
    const params = new URLSearchParams();
    if (query?.search?.trim()) {
      params.set('search', query.search.trim());
    }
    if (query?.status) {
      params.set('status', query.status);
    }
    const qs = params.toString();
    const data = await api.get<{ users: AdminUser[] }>(
      `/admin/users${qs ? `?${qs}` : ''}`
    );
    return data.users;
  } catch (err) {
    return rejectWithValue(extractError(err, 'Failed to load platform users'));
  }
});

export const fetchAdminUserById = createAsyncThunk<
  AdminUser,
  string,
  { rejectValue: string }
>('admin/fetchAdminUserById', async (userId, { rejectWithValue }) => {
  try {
    const data = await api.get<{ user: AdminUser }>(`/admin/users/${userId}`);
    return data.user;
  } catch (err) {
    return rejectWithValue(extractError(err, 'Failed to load user details'));
  }
});

export const toggleAdminUserStatus = createAsyncThunk<
  AdminUser,
  { id: string; isActive: boolean },
  { rejectValue: string }
>('admin/toggleAdminUserStatus', async ({ id, isActive }, { rejectWithValue }) => {
  try {
    const data = await api.patch<{ user: AdminUser }>(`/admin/users/${id}/status`, {
      isActive,
    });
    return data.user;
  } catch (err) {
    return rejectWithValue(extractError(err, 'Failed to update user status'));
  }
});

const adminSlice = createSlice({
  name: 'admin',
  initialState,
  reducers: {
    clearAdminError(state) {
      state.error = null;
    },
    clearSelectedAdminUser(state) {
      state.selectedUser = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminDashboard.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAdminDashboard.fulfilled, (state, action) => {
        state.isLoading = false;
        state.dashboard = action.payload;
      })
      .addCase(fetchAdminDashboard.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload ?? 'Failed to load admin dashboard';
      })
      .addCase(fetchAdminUsers.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAdminUsers.fulfilled, (state, action) => {
        state.isLoading = false;
        state.users = action.payload;
      })
      .addCase(fetchAdminUsers.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload ?? 'Failed to load platform users';
      })
      .addCase(fetchAdminUserById.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAdminUserById.fulfilled, (state, action) => {
        state.isLoading = false;
        state.selectedUser = action.payload;
      })
      .addCase(fetchAdminUserById.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload ?? 'Failed to load user details';
      })
      .addCase(toggleAdminUserStatus.pending, (state) => {
        state.isUpdatingStatus = true;
        state.error = null;
      })
      .addCase(toggleAdminUserStatus.fulfilled, (state, action) => {
        state.isUpdatingStatus = false;
        const updated = action.payload;

        const prevInList = state.users.find((u) => u.id === updated.id);
        const prevIsActive =
          prevInList?.isActive ??
          (state.selectedUser?.id === updated.id
            ? state.selectedUser.isActive
            : undefined);

        state.users = state.users.map((u) =>
          u.id === updated.id ? { ...u, ...updated } : u
        );

        if (state.selectedUser?.id === updated.id) {
          state.selectedUser = {
            ...state.selectedUser,
            ...updated,
          };
        }

        if (state.dashboard) {
          state.dashboard.recentRegistrations =
            state.dashboard.recentRegistrations.map((u) =>
              u.id === updated.id ? { ...u, ...updated } : u
            );
          if (prevIsActive !== undefined && prevIsActive !== updated.isActive) {
            if (updated.isActive) {
              state.dashboard.activeUsers += 1;
              state.dashboard.blockedUsers = Math.max(
                0,
                state.dashboard.blockedUsers - 1
              );
            } else {
              state.dashboard.activeUsers = Math.max(
                0,
                state.dashboard.activeUsers - 1
              );
              state.dashboard.blockedUsers += 1;
            }
          }
        }
      })
      .addCase(toggleAdminUserStatus.rejected, (state, action) => {
        state.isUpdatingStatus = false;
        state.error = action.payload ?? 'Failed to update user status';
      })
      .addCase(logout, () => initialState)
      .addCase(forceLogoutWithMessage, () => initialState);
  },
});

export const { clearAdminError, clearSelectedAdminUser } = adminSlice.actions;

export default adminSlice.reducer;
