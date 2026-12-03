import { Navigate, Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { clearBannerError } from '@/app/uiSlice';
import { Alert } from '@/components/ui';
import { logout } from '@/features/auth/authSlice';
import { AdminLayout, PublicLayout, UserLayout } from '@/layouts';
import { LandingPage } from '@/pages/LandingPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminUserDetailsPage } from '@/pages/admin/AdminUserDetailsPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ClientDetailsPage } from '@/pages/clients/ClientDetailsPage';
import { ClientsPage } from '@/pages/clients/ClientsPage';
import { NewClientPage } from '@/pages/clients/NewClientPage';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { EditInvoicePage } from '@/pages/invoices/EditInvoicePage';
import { InvoiceDetailsPage } from '@/pages/invoices/InvoiceDetailsPage';
import { InvoicesPage } from '@/pages/invoices/InvoicesPage';
import { NewInvoicePage } from '@/pages/invoices/NewInvoicePage';
import { BusinessProfilePage } from '@/pages/settings/BusinessProfilePage';
import { SettingsPage } from '@/pages/settings/SettingsPage';
import { GuestOnlyRoute } from './GuestOnlyRoute';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';

function UserLayoutShell() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const bannerError = useAppSelector((state) => state.ui.bannerError);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login', { replace: true });
  };

  return (
    <UserLayout user={user} onLogout={handleLogout} pageTitle="Workspace">
      {bannerError && (
        <Alert
          variant="error"
          className="mb-5"
          onDismiss={() => dispatch(clearBannerError())}
        >
          {bannerError}
        </Alert>
      )}
      <Outlet />
    </UserLayout>
  );
}

function AdminLayoutShell() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const bannerError = useAppSelector((state) => state.ui.bannerError);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login', { replace: true });
  };

  return (
    <AdminLayout user={user} onLogout={handleLogout} pageTitle="Admin Panel">
      {bannerError && (
        <Alert
          variant="error"
          className="mb-5"
          onDismiss={() => dispatch(clearBannerError())}
        >
          {bannerError}
        </Alert>
      )}
      <Outlet />
    </AdminLayout>
  );
}

export function AppRouter() {
  return (
    <Routes>
      {/* Public area */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />

        <Route element={<GuestOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
      </Route>

      {/* Protected User area */}
      <Route element={<ProtectedRoute />}>
        <Route element={<RoleRoute allowedRoles={['USER', 'ADMIN']} />}>
          <Route element={<UserLayoutShell />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/invoices" element={<InvoicesPage />} />
            <Route path="/invoices/new" element={<NewInvoicePage />} />
            <Route path="/invoices/:id" element={<InvoiceDetailsPage />} />
            <Route path="/invoices/:id/edit" element={<EditInvoicePage />} />
            <Route path="/clients" element={<ClientsPage />} />
            <Route path="/clients/new" element={<NewClientPage />} />
            <Route path="/clients/:id" element={<ClientDetailsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/settings/business" element={<BusinessProfilePage />} />
          </Route>
        </Route>

        {/* Protected Admin area */}
        <Route
          element={<RoleRoute allowedRoles={['ADMIN']} fallbackPath="/dashboard" />}
        >
          <Route element={<AdminLayoutShell />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/users/:id" element={<AdminUserDetailsPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
