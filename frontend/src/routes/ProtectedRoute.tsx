import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { Spinner } from '@/components/ui';

export function ProtectedRoute() {
  const location = useLocation();
  const { user, token, isInitialized } = useAppSelector((state) => state.auth);

  if (!isInitialized && token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-page">
        <Spinner size="lg" label="Restoring session..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
