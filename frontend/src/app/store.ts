import { configureStore } from '@reduxjs/toolkit';
import adminReducer from '@/features/admin/adminSlice';
import authReducer from '@/features/auth/authSlice';
import businessReducer from '@/features/business/businessSlice';
import clientsReducer from '@/features/clients/clientsSlice';
import dashboardReducer from '@/features/dashboard/dashboardSlice';
import invoicesReducer from '@/features/invoices/invoicesSlice';
import uiReducer from './uiSlice';

export const store = configureStore({
  reducer: {
    admin: adminReducer,
    auth: authReducer,
    business: businessReducer,
    clients: clientsReducer,
    dashboard: dashboardReducer,
    invoices: invoicesReducer,
    ui: uiReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
