import type { ReactNode } from 'react';
import {
  Building2,
  FileText,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { AuthUser } from '@/types';
import { AppSidebarShell, type SidebarNavItem } from './AppSidebarShell';

export interface UserLayoutProps {
  user?: Pick<AuthUser, 'name' | 'email' | 'role'> | null;
  onLogout?: () => void;
  pageTitle?: string;
  headerActions?: ReactNode;
  children?: ReactNode;
}

const userNavItems: SidebarNavItem[] = [
  {
    label: 'Dashboard',
    to: '/dashboard',
    icon: <LayoutDashboard className="h-4 w-4" />,
    roles: ['USER', 'ADMIN'],
    end: true,
  },
  {
    label: 'Invoices',
    to: '/invoices',
    icon: <FileText className="h-4 w-4" />,
    roles: ['USER', 'ADMIN'],
  },
  {
    label: 'Clients',
    to: '/clients',
    icon: <Users className="h-4 w-4" />,
    roles: ['USER', 'ADMIN'],
  },
  {
    label: 'Business Profile',
    to: '/settings/business',
    icon: <Building2 className="h-4 w-4" />,
    roles: ['USER', 'ADMIN'],
    section: 'secondary',
  },
  {
    label: 'Settings',
    to: '/settings',
    icon: <Settings className="h-4 w-4" />,
    roles: ['USER', 'ADMIN'],
    end: true,
    section: 'secondary',
  },
  {
    label: 'Admin Panel',
    to: '/admin',
    icon: <ShieldCheck className="h-4 w-4" />,
    roles: ['ADMIN'],
    section: 'secondary',
  },
];

export function UserLayout(props: UserLayoutProps) {
  return <AppSidebarShell navItems={userNavItems} {...props} />;
}
