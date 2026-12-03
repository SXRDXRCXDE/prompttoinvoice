import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { forceLogoutWithMessage, logout } from '@/features/auth/authSlice';
import { api, ApiClientError } from '@/services/api';
import type {
  GeneratedInvoiceDraft,
  Invoice,
  InvoiceStatus,
} from '@/types';

export type InvoiceSortBy =
  | 'issueDate'
  | 'dueDate'
  | 'total'
  | 'createdAt'
  | 'invoiceNumber';

export type SortOrder = 'asc' | 'desc';

export interface InvoiceListQuery {
  search?: string;
  status?: InvoiceStatus;
  clientId?: string;
  sortBy?: InvoiceSortBy;
  sortOrder?: SortOrder;
}

export interface InvoiceItemFormPayload {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface InvoiceFormPayload {
  clientId: string;
  invoiceNumber?: string;
  title: string;
  description?: string;
  status?: InvoiceStatus;
  currency?: string;
  issueDate?: string;
  dueDate?: string | null;
  paymentTerms?: string;
  notes?: string;
  taxRate?: number | null;
  tax?: number | null;
  items: InvoiceItemFormPayload[];
}

export interface InvoicesState {
  items: Invoice[];
  selectedInvoice: Invoice | null;
  aiDraft: GeneratedInvoiceDraft | null;
  isLoading: boolean;
  isSubmitting: boolean;
  isGeneratingAi: boolean;
  error: string | null;
  aiError: string | null;
}

const initialState: InvoicesState = {
  items: [],
  selectedInvoice: null,
  aiDraft: null,
  isLoading: false,
  isSubmitting: false,
  isGeneratingAi: false,
  error: null,
  aiError: null,
};

function extractError(err: unknown, fallback: string): string {
  if (err instanceof ApiClientError) {
    return err.message;
  }
  return fallback;
}

export const fetchInvoices = createAsyncThunk<
  Invoice[],
  InvoiceListQuery | undefined,
  { rejectValue: string }
>('invoices/fetchInvoices', async (query, { rejectWithValue }) => {
  try {
    const params = new URLSearchParams();
    if (query?.search?.trim()) {
      params.set('search', query.search.trim());
    }
    if (query?.status) {
      params.set('status', query.status);
    }
    if (query?.clientId) {
      params.set('clientId', query.clientId);
    }
    if (query?.sortBy) {
      params.set('sortBy', query.sortBy);
    }
    if (query?.sortOrder) {
      params.set('sortOrder', query.sortOrder);
    }
    const qs = params.toString();
    const data = await api.get<{ invoices: Invoice[] }>(
      `/invoices${qs ? `?${qs}` : ''}`
    );
    return data.invoices;
  } catch (err) {
    return rejectWithValue(extractError(err, 'Failed to load invoices'));
  }
});

export const fetchInvoiceById = createAsyncThunk<
  Invoice,
  string,
  { rejectValue: string }
>('invoices/fetchInvoiceById', async (invoiceId, { rejectWithValue }) => {
  try {
    const data = await api.get<{ invoice: Invoice }>(`/invoices/${invoiceId}`);
    return data.invoice;
  } catch (err) {
    return rejectWithValue(extractError(err, 'Failed to load invoice details'));
  }
});

export const createInvoice = createAsyncThunk<
  Invoice,
  InvoiceFormPayload,
  { rejectValue: string }
>('invoices/createInvoice', async (payload, { rejectWithValue }) => {
  try {
    const data = await api.post<{ invoice: Invoice }>('/invoices', payload);
    return data.invoice;
  } catch (err) {
    return rejectWithValue(extractError(err, 'Failed to create invoice'));
  }
});

export const updateInvoice = createAsyncThunk<
  Invoice,
  { id: string; data: InvoiceFormPayload },
  { rejectValue: string }
>('invoices/updateInvoice', async ({ id, data }, { rejectWithValue }) => {
  try {
    const res = await api.put<{ invoice: Invoice }>(`/invoices/${id}`, data);
    return res.invoice;
  } catch (err) {
    return rejectWithValue(extractError(err, 'Failed to update invoice'));
  }
});

export const updateInvoiceStatus = createAsyncThunk<
  Invoice,
  { id: string; status: InvoiceStatus },
  { rejectValue: string }
>('invoices/updateInvoiceStatus', async ({ id, status }, { rejectWithValue }) => {
  try {
    const data = await api.patch<{ invoice: Invoice }>(`/invoices/${id}/status`, {
      status,
    });
    return data.invoice;
  } catch (err) {
    return rejectWithValue(extractError(err, 'Failed to update invoice status'));
  }
});

export const deleteInvoice = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>('invoices/deleteInvoice', async (invoiceId, { rejectWithValue }) => {
  try {
    await api.delete<{ message: string }>(`/invoices/${invoiceId}`);
    return invoiceId;
  } catch (err) {
    return rejectWithValue(extractError(err, 'Failed to delete invoice'));
  }
});

export const generateInvoiceWithAi = createAsyncThunk<
  GeneratedInvoiceDraft,
  string,
  { rejectValue: string }
>('invoices/generateInvoiceWithAi', async (prompt, { rejectWithValue }) => {
  try {
    const data = await api.post<{ invoiceDraft: GeneratedInvoiceDraft }>(
      '/ai/generate-invoice',
      { prompt }
    );
    return data.invoiceDraft;
  } catch (err) {
    return rejectWithValue(extractError(err, 'Failed to generate invoice with AI'));
  }
});

const invoicesSlice = createSlice({
  name: 'invoices',
  initialState,
  reducers: {
    clearInvoicesError(state) {
      state.error = null;
    },
    clearAiError(state) {
      state.aiError = null;
    },
    clearAiDraft(state) {
      state.aiDraft = null;
    },
    clearSelectedInvoice(state) {
      state.selectedInvoice = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInvoices.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchInvoices.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = action.payload;
      })
      .addCase(fetchInvoices.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload ?? 'Failed to load invoices';
      })
      .addCase(fetchInvoiceById.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchInvoiceById.fulfilled, (state, action) => {
        state.isLoading = false;
        state.selectedInvoice = action.payload;
      })
      .addCase(fetchInvoiceById.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload ?? 'Failed to load invoice details';
      })
      .addCase(createInvoice.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(createInvoice.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.items.unshift(action.payload);
      })
      .addCase(createInvoice.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload ?? 'Failed to create invoice';
      })
      .addCase(updateInvoice.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(updateInvoice.fulfilled, (state, action) => {
        state.isSubmitting = false;
        const updated = action.payload;
        state.items = state.items.map((item) =>
          item.id === updated.id ? { ...item, ...updated } : item
        );
        if (state.selectedInvoice?.id === updated.id) {
          state.selectedInvoice = updated;
        }
      })
      .addCase(updateInvoice.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload ?? 'Failed to update invoice';
      })
      .addCase(updateInvoiceStatus.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(updateInvoiceStatus.fulfilled, (state, action) => {
        state.isSubmitting = false;
        const updated = action.payload;
        state.items = state.items.map((item) =>
          item.id === updated.id ? { ...item, ...updated } : item
        );
        if (state.selectedInvoice?.id === updated.id) {
          state.selectedInvoice = {
            ...state.selectedInvoice,
            ...updated,
            businessProfile:
              updated.businessProfile ?? state.selectedInvoice.businessProfile,
          };
        }
      })
      .addCase(updateInvoiceStatus.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload ?? 'Failed to update invoice status';
      })
      .addCase(deleteInvoice.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(deleteInvoice.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.items = state.items.filter((item) => item.id !== action.payload);
        if (state.selectedInvoice?.id === action.payload) {
          state.selectedInvoice = null;
        }
      })
      .addCase(deleteInvoice.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload ?? 'Failed to delete invoice';
      })
      .addCase(generateInvoiceWithAi.pending, (state) => {
        state.isGeneratingAi = true;
        state.aiError = null;
      })
      .addCase(generateInvoiceWithAi.fulfilled, (state, action) => {
        state.isGeneratingAi = false;
        state.aiDraft = action.payload;
      })
      .addCase(generateInvoiceWithAi.rejected, (state, action) => {
        state.isGeneratingAi = false;
        state.aiError = action.payload ?? 'Failed to generate invoice with AI';
      })
      .addCase(logout, () => initialState)
      .addCase(forceLogoutWithMessage, () => initialState);
  },
});

export const {
  clearInvoicesError,
  clearAiError,
  clearAiDraft,
  clearSelectedInvoice,
} = invoicesSlice.actions;

export default invoicesSlice.reducer;
