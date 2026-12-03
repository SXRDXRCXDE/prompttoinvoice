import type { ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { setMobileSidebarOpen } from '@/app/uiSlice';
import { BrandLogo } from '@/components/common';
import type { AuthUser, UserRole } from '@/types';
import { cn } from '@/utils/cn';

export interface SidebarNavItem {
  label: string;
  to: string;
  icon: ReactNode;
  roles?: readonly UserRole[];
  end?: boolean;
  section?: 'primary' | 'secondary';
}

export interface AppSidebarShellProps {
  navItems: SidebarNavItem[];
  user?: Pick<AuthUser, 'name' | 'email' | 'role'> | null;
  onLogout?: () => void;
  pageTitle?: string;
  headerActions?: ReactNode;
  children?: ReactNode;
}

function getInitials(name?: string): string {
  if (!name) {
    return 'U';
  }
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export function AppSidebarShell({
  navItems,
  user,
  onLogout,
  pageTitle,
  headerActions,
  children,
}: AppSidebarShellProps) {
  const dispatch = useAppDispatch();
  const mobileSidebarOpen = useAppSelector((state) => state.ui.mobileSidebarOpen);

  const visibleItems = navItems.filter((item) => {
    if (!item.roles || item.roles.length === 0) {
      return true;
    }
    return Boolean(user && item.roles.includes(user.role));
  });

  const primaryItems = visibleItems.filter((item) => item.section !== 'secondary');
  const secondaryItems = visibleItems.filter((item) => item.section === 'secondary');

  const closeMobile = () => dispatch(setMobileSidebarOpen(false));

  const renderNavLink = (item: SidebarNavItem) => (
    <NavLink
      key={item.to}
      to={item.to}
      end={item.end}
      onClick={closeMobile}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors',
          isActive
            ? 'bg-surface-active text-ink-primary font-medium'
            : 'text-ink-secondary hover:bg-surface-muted hover:text-ink-primary'
        )
      }
    >
      <span className="shrink-0 text-ink-muted">{item.icon}</span>
      <span className="truncate">{item.label}</span>
    </NavLink>
  );

  const sidebarContent = (
    <div className="flex h-full flex-col bg-surface-sidebar border-r border-border-default">
      <div className="flex h-16 items-center justify-between px-4 border-b border-border-subtle">
        <BrandLogo />
        <button
          type="button"
          onClick={closeMobile}
          aria-label="Close sidebar"
          className="lg:hidden rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink-primary cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <nav className="space-y-1">{primaryItems.map(renderNavLink)}</nav>

        {secondaryItems.length > 0 && (
          <div className="pt-4 border-t border-border-subtle space-y-1">
            {secondaryItems.map(renderNavLink)}
          </div>
        )}
      </div>

      <div className="border-t border-border-subtle p-3">
        <div className="flex items-center justify-between gap-2 rounded-xl bg-surface-page border border-border-default px-3 py-2.5 shadow-card">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
              {getInitials(user?.name)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-ink-primary">
                {user?.name ?? 'Workspace User'}
              </p>
              <p className="truncate text-[11px] text-ink-muted">
                {user?.role === 'ADMIN' ? 'Administrator' : 'Member'}
              </p>
            </div>
          </div>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink-primary transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-surface-page text-ink-primary">
      <aside className="hidden lg:block lg:w-64 lg:shrink-0">{sidebarContent}</aside>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink-primary/35 backdrop-blur-[1px]"
            onClick={closeMobile}
          />
          <aside className="relative z-50 w-64 max-w-[80vw] h-full">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-border-default bg-surface-page px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => dispatch(setMobileSidebarOpen(true))}
              aria-label="Open navigation"
              className="lg:hidden rounded-lg p-2 text-ink-secondary hover:bg-surface-muted hover:text-ink-primary cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            {pageTitle && (
              <h1 className="truncate text-base sm:text-lg font-semibold text-ink-primary tracking-tight">
                {pageTitle}
              </h1>
            )}
          </div>

          {headerActions && (
            <div className="flex items-center gap-2.5 shrink-0">{headerActions}</div>
          )}
        </header>

        <main className="flex-1 min-w-0 bg-surface-page p-4 sm:p-6 overflow-x-hidden">
          <div className="mx-auto w-full max-w-6xl min-w-0">{children ?? <Outlet />}</div>
        </main>
      </div>
    </div>
  );
}
