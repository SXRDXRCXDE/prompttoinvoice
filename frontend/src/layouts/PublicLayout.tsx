import { useState, type ReactNode } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAppSelector } from '@/app/hooks';
import { BrandLogo } from '@/components/common';
import { Button } from '@/components/ui';

export interface PublicLayoutProps {
  children?: ReactNode;
}

export function PublicLayout({ children }: PublicLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const user = useAppSelector((state) => state.auth.user);

  const destinationPath = user?.role === 'ADMIN' ? '/admin' : '/dashboard';
  const destinationLabel = user?.role === 'ADMIN' ? 'Admin Panel' : 'Go to Dashboard';

  return (
    <div className="min-h-screen flex flex-col bg-surface-page text-ink-primary">
      <header className="sticky top-0 z-30 border-b border-border-default bg-surface-page/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="focus:outline-none">
            <BrandLogo />
          </Link>

          <nav className="hidden sm:flex items-center gap-3">
            {user ? (
              <Link to={destinationPath}>
                <Button variant="primary" size="md">
                  {destinationLabel}
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="md">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="md">
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </nav>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="sm:hidden rounded-lg p-2 text-ink-secondary hover:bg-surface-muted hover:text-ink-primary transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="sm:hidden border-t border-border-subtle bg-surface-page px-4 py-3 space-y-2">
            {user ? (
              <Link
                to={destinationPath}
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-lg bg-brand px-3 py-2 text-center text-sm font-medium text-white hover:bg-brand-hover"
              >
                {destinationLabel}
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary hover:bg-surface-muted hover:text-ink-primary"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-lg bg-brand px-3 py-2 text-center text-sm font-medium text-white hover:bg-brand-hover"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">{children ?? <Outlet />}</main>

      <footer className="border-t border-border-subtle bg-surface-subtle/60 py-6">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-2 px-4 sm:px-6 text-xs text-ink-muted">
          <span>PromptToInvoice · AI-powered invoicing workspace</span>
          <span>Clean financial clarity for freelancers & studios</span>
        </div>
      </footer>
    </div>
  );
}
