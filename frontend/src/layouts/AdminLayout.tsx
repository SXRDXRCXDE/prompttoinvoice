import type { ReactNode } from 'react';
import { ArrowLeft, LayoutDashboard, Users } from 'lucide-react';
import type { AuthUser } from '@/types';
import { AppSidebarShell, type SidebarNavItem } from './AppSidebarShell';

export interface AdminLayoutProps {
  user?: Pick<AuthUser, 'name' | 'email' | 'role'> | null;
  onLogout?: () => void;
  pageTitle?: string;
  headerActions?: ReactNode;
  children?: ReactNode;
}

const adminNavItems: SidebarNavItem[] = [
  {
    label: 'Platform Overview',
    to: '/admin',
    icon: <LayoutDashboard className="h-4 w-4" />,
    roles: ['ADMIN'],
    end: true,
  },
  {
    label: 'Users',
    to: '/admin/users',
    icon: <Users className="h-4 w-4" />,
    roles: ['ADMIN'],
  },
  {
    label: 'Back to App',
    to: '/dashboard',
    icon: <ArrowLeft className="h-4 w-4" />,
    roles: ['ADMIN'],
    section: 'secondary',
  },
];

export function AdminLayout(props: AdminLayoutProps) {
  return <AppSidebarShell navItems={adminNavItems} {...props} />;
}
