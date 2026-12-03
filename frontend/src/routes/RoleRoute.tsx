import { Navigate, Outlet } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import type { UserRole } from '@/types';

export interface RoleRouteProps {
  allowedRoles: readonly UserRole[];
  fallbackPath?: string;
}

export function RoleRoute({ allowedRoles, fallbackPath = '/dashboard' }: RoleRouteProps) {
  const user = useAppSelector((state) => state.auth.user);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={fallbackPath} replace />;
  }

  return <Outlet />;
}
