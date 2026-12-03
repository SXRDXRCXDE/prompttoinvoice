import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Shield, User } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Spinner,
} from '@/components/ui';
import { fetchBusinessProfile } from '@/features/business/businessSlice';
import { formatDate } from '@/utils/formatters';

export function SettingsPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const { profile, isLoading } = useAppSelector((state) => state.business);

  useEffect(() => {
    void dispatch(fetchBusinessProfile());
  }, [dispatch]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-ink-primary tracking-tight">
          Settings
        </h2>
        <p className="text-sm text-ink-muted mt-0.5">
          Review your account details and configure your business branding for invoices.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <User className="h-4 w-4" />
              </div>
              <div>
                <CardTitle>Account</CardTitle>
                <CardDescription>Your personal sign-in and workspace role</CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-border-subtle pb-2.5">
              <span className="text-ink-muted">Full Name</span>
              <span className="font-medium text-ink-primary">{user?.name ?? '—'}</span>
            </div>
            <div className="flex items-center justify-between border-b border-border-subtle pb-2.5">
              <span className="text-ink-muted">Email</span>
              <span className="font-medium text-ink-primary">{user?.email ?? '—'}</span>
            </div>
            <div className="flex items-center justify-between border-b border-border-subtle pb-2.5">
              <span className="text-ink-muted">Role</span>
              <Badge variant={user?.role === 'ADMIN' ? 'brand' : 'neutral'}>
                <Shield className="h-3 w-3 mr-1" />
                {user?.role ?? 'USER'}
              </Badge>
            </div>
            <div className="flex items-center justify-between border-b border-border-subtle pb-2.5">
              <span className="text-ink-muted">Account Status</span>
              <Badge variant={user?.isActive ? 'paid' : 'overdue'}>
                {user?.isActive ? 'Active' : 'Blocked'}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Member Since</span>
              <span className="text-ink-secondary">{formatDate(user?.createdAt)}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  <Building2 className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle>Business Profile</CardTitle>
                  <CardDescription>
                    Used on invoice previews and exported PDF documents
                  </CardDescription>
                </div>
              </div>
              {!isLoading && (
                <Badge variant={profile ? 'paid' : 'draft'}>
                  {profile ? 'Configured' : 'Not configured yet'}
                </Badge>
              )}
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {isLoading && !profile ? (
              <div className="py-4">
                <Spinner size="sm" label="Loading business profile..." />
              </div>
            ) : profile ? (
              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between border-b border-border-subtle pb-2">
                  <span className="text-ink-muted">Company Name</span>
                  <span className="font-medium text-ink-primary">
                    {profile.companyName}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-border-subtle pb-2">
                  <span className="text-ink-muted">Default Currency</span>
                  <Badge variant="neutral">{profile.currency}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">Billing Email</span>
                  <span className="text-ink-secondary">{profile.email || '—'}</span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-ink-secondary leading-relaxed">
                Add your company name, logo, contact information, default currency,
                and payment instructions so every invoice and PDF looks client-ready.
              </p>
            )}

            <div className="pt-2">
              <Link to="/settings/business">
                <Button
                  variant="primary"
                  size="md"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Manage Business Profile
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
