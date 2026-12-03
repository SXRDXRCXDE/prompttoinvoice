import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { forceLogoutWithMessage, logout } from '@/features/auth/authSlice';
import { api, ApiClientError } from '@/services/api';
import type { BusinessProfile } from '@/types';

export interface BusinessProfileFormPayload {
  companyName: string;
  logo?: string;
  address?: string;
  email?: string;
  phone?: string;
  website?: string;
  currency: string;
  taxId?: string;
  paymentDetails?: string;
}

export interface BusinessState {
  profile: BusinessProfile | null;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
}

const initialState: BusinessState = {
  profile: null,
  isLoading: false,
  isSaving: false,
  error: null,
};

interface BusinessResponseData {
  businessProfile: BusinessProfile | null;
}

function extractError(err: unknown, fallback: string): string {
  if (err instanceof ApiClientError) {
    return err.message;
  }
  return fallback;
}

export const fetchBusinessProfile = createAsyncThunk<
  BusinessProfile | null,
  void,
  { rejectValue: string }
>('business/fetchBusinessProfile', async (_, { rejectWithValue }) => {
  try {
    const data = await api.get<BusinessResponseData>('/business');
    return data.businessProfile;
  } catch (err) {
    return rejectWithValue(extractError(err, 'Failed to load business profile'));
  }
});

export const saveBusinessProfile = createAsyncThunk<
  BusinessProfile,
  BusinessProfileFormPayload,
  { rejectValue: string }
>('business/saveBusinessProfile', async (payload, { rejectWithValue }) => {
  try {
    const data = await api.put<{ businessProfile: BusinessProfile }>(
      '/business',
      payload
    );
    return data.businessProfile;
  } catch (err) {
    return rejectWithValue(extractError(err, 'Failed to save business profile'));
  }
});

const businessSlice = createSlice({
  name: 'business',
  initialState,
  reducers: {
    clearBusinessError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBusinessProfile.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchBusinessProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.profile = action.payload;
      })
      .addCase(fetchBusinessProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload ?? 'Failed to load business profile';
      })
      .addCase(saveBusinessProfile.pending, (state) => {
        state.isSaving = true;
        state.error = null;
      })
      .addCase(saveBusinessProfile.fulfilled, (state, action) => {
        state.isSaving = false;
        state.profile = action.payload;
      })
      .addCase(saveBusinessProfile.rejected, (state, action) => {
        state.isSaving = false;
        state.error = action.payload ?? 'Failed to save business profile';
      })
      .addCase(logout, () => initialState)
      .addCase(forceLogoutWithMessage, () => initialState);
  },
});

export const { clearBusinessError } = businessSlice.actions;

export default businessSlice.reducer;
