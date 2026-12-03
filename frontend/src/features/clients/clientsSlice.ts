import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { forceLogoutWithMessage, logout } from '@/features/auth/authSlice';
import { api, ApiClientError } from '@/services/api';
import type { Client, ClientDetails } from '@/types';

export interface ClientFormPayload {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  country?: string;
  notes?: string;
}

export interface ClientsState {
  items: Client[];
  selectedClient: ClientDetails | null;
  isLoading: boolean;
  isSubmitting: boolean;
  error: string | null;
}

const initialState: ClientsState = {
  items: [],
  selectedClient: null,
  isLoading: false,
  isSubmitting: false,
  error: null,
};

function extractError(err: unknown, fallback: string): string {
  if (err instanceof ApiClientError) {
    return err.message;
  }
  return fallback;
}

export const fetchClients = createAsyncThunk<
  Client[],
  string | undefined,
  { rejectValue: string }
>('clients/fetchClients', async (search, { rejectWithValue }) => {
  try {
    const trimmed = search?.trim();
    const query = trimmed ? `?search=${encodeURIComponent(trimmed)}` : '';
    const data = await api.get<{ clients: Client[] }>(`/clients${query}`);
    return data.clients;
  } catch (err) {
    return rejectWithValue(extractError(err, 'Failed to load clients'));
  }
});

export const fetchClientById = createAsyncThunk<
  ClientDetails,
  string,
  { rejectValue: string }
>('clients/fetchClientById', async (clientId, { rejectWithValue }) => {
  try {
    const data = await api.get<{ client: ClientDetails }>(`/clients/${clientId}`);
    return data.client;
  } catch (err) {
    return rejectWithValue(extractError(err, 'Failed to load client details'));
  }
});

export const createClient = createAsyncThunk<
  Client,
  ClientFormPayload,
  { rejectValue: string }
>('clients/createClient', async (payload, { rejectWithValue }) => {
  try {
    const data = await api.post<{ client: Client }>('/clients', payload);
    return data.client;
  } catch (err) {
    return rejectWithValue(extractError(err, 'Failed to create client'));
  }
});

export const updateClient = createAsyncThunk<
  Client,
  { id: string; data: ClientFormPayload },
  { rejectValue: string }
>('clients/updateClient', async ({ id, data }, { rejectWithValue }) => {
  try {
    const res = await api.put<{ client: Client }>(`/clients/${id}`, data);
    return res.client;
  } catch (err) {
    return rejectWithValue(extractError(err, 'Failed to update client'));
  }
});

export const deleteClient = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>('clients/deleteClient', async (clientId, { rejectWithValue }) => {
  try {
    await api.delete<{ message: string }>(`/clients/${clientId}`);
    return clientId;
  } catch (err) {
    return rejectWithValue(extractError(err, 'Failed to delete client'));
  }
});

const clientsSlice = createSlice({
  name: 'clients',
  initialState,
  reducers: {
    clearClientsError(state) {
      state.error = null;
    },
    clearSelectedClient(state) {
      state.selectedClient = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchClients.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchClients.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = action.payload;
      })
      .addCase(fetchClients.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload ?? 'Failed to load clients';
      })
      .addCase(fetchClientById.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchClientById.fulfilled, (state, action) => {
        state.isLoading = false;
        state.selectedClient = action.payload;
      })
      .addCase(fetchClientById.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload ?? 'Failed to load client details';
      })
      .addCase(createClient.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(createClient.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.items.unshift(action.payload);
      })
      .addCase(createClient.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload ?? 'Failed to create client';
      })
      .addCase(updateClient.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(updateClient.fulfilled, (state, action) => {
        state.isSubmitting = false;
        const updated = action.payload;
        state.items = state.items.map((item) =>
          item.id === updated.id ? { ...item, ...updated } : item
        );
        if (state.selectedClient && state.selectedClient.id === updated.id) {
          state.selectedClient = {
            ...state.selectedClient,
            ...updated,
          };
        }
      })
      .addCase(updateClient.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload ?? 'Failed to update client';
      })
      .addCase(deleteClient.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(deleteClient.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.items = state.items.filter((item) => item.id !== action.payload);
        if (state.selectedClient?.id === action.payload) {
          state.selectedClient = null;
        }
      })
      .addCase(deleteClient.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload ?? 'Failed to delete client';
      })
      .addCase(logout, () => initialState)
      .addCase(forceLogoutWithMessage, () => initialState);
  },
});

export const { clearClientsError, clearSelectedClient } = clientsSlice.actions;

export default clientsSlice.reducer;
