import { Navigate, Outlet } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { Spinner } from '@/components/ui';

export function GuestOnlyRoute() {
  const { user, token, isInitialized } = useAppSelector((state) => state.auth);

  if (!isInitialized && token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-page">
        <Spinner size="lg" />
      </div>
    );
  }

  if (user) {
    return <Navigate to={user.role === 'ADMIN' ? '/admin' : '/dashboard'} replace />;
  }

  return <Outlet />;
}
