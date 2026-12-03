import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  ShieldCheck,
  ShieldOff,
  User,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Spinner,
} from '@/components/ui';
import {
  clearAdminError,
  clearSelectedAdminUser,
  fetchAdminUserById,
  toggleAdminUserStatus,
} from '@/features/admin/adminSlice';
import { formatCurrency, formatDate } from '@/utils/formatters';

export function AdminUserDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const currentUserId = useAppSelector((state) => state.auth.user?.id);
  const { selectedUser, isLoading, isUpdatingStatus, error } = useAppSelector(
    (state) => state.admin
  );

  useEffect(() => {
    if (id) {
      void dispatch(fetchAdminUserById(id));
    }

    return () => {
      dispatch(clearSelectedAdminUser());
      dispatch(clearAdminError());
    };
  }, [dispatch, id]);

  if (isLoading && !selectedUser) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-16">
          <Spinner size="lg" label="Loading user details..." />
        </CardContent>
      </Card>
    );
  }

  if (!selectedUser) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/users"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Users</span>
        </Link>
        <Alert variant="error" title="User unavailable">
          {error || 'The requested user could not be found.'}
        </Alert>
      </div>
    );
  }

  const isSelf = selectedUser.id === currentUserId;
  const business = selectedUser.businessProfile ?? null;
  const stats = selectedUser.stats;
  const currency = business?.currency || 'USD';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/admin/users"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Users</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-semibold text-ink-primary tracking-tight">
              {selectedUser.name}
            </h2>
            <Badge variant={selectedUser.role === 'ADMIN' ? 'brand' : 'neutral'}>
              {selectedUser.role}
            </Badge>
            <Badge variant={selectedUser.isActive ? 'paid' : 'overdue'}>
              {selectedUser.isActive ? 'Active' : 'Blocked'}
            </Badge>
            {isSelf && <Badge variant="neutral">Your account</Badge>}
          </div>
        </div>

        <Button
          variant={selectedUser.isActive ? 'danger' : 'primary'}
          size="md"
          disabled={isSelf}
          isLoading={isUpdatingStatus}
          title={
            isSelf
              ? 'Administrators cannot block their own account'
              : undefined
          }
          leftIcon={
            selectedUser.isActive ? (
              <ShieldOff className="h-4 w-4" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )
          }
          onClick={() =>
            void dispatch(
              toggleAdminUserStatus({
                id: selectedUser.id,
                isActive: !selectedUser.isActive,
              })
            )
          }
        >
          {selectedUser.isActive ? 'Block Account' : 'Unblock Account'}
        </Button>
      </div>

      {error && (
        <Alert
          variant="error"
          onDismiss={() => dispatch(clearAdminError())}
        >
          {error}
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  <User className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle>Account Information</CardTitle>
                  <CardDescription>Identity, role, and access status</CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between border-b border-border-subtle pb-2.5">
                <span className="text-ink-muted">Name</span>
                <span className="font-medium text-ink-primary">
                  {selectedUser.name}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-border-subtle pb-2.5">
                <span className="text-ink-muted">Email</span>
                <span className="font-medium text-ink-primary">
                  {selectedUser.email}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-border-subtle pb-2.5">
                <span className="text-ink-muted">Registered</span>
                <span className="text-ink-secondary">
                  {formatDate(selectedUser.createdAt)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Last Updated</span>
                <span className="text-ink-secondary">
                  {formatDate(selectedUser.updatedAt)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-muted text-ink-secondary">
                  <Building2 className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle>Business Profile</CardTitle>
                  <CardDescription>Sender branding configured by this user</CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent>
              {business ? (
                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between border-b border-border-subtle pb-2">
                    <span className="text-ink-muted">Company</span>
                    <span className="font-medium text-ink-primary">
                      {business.companyName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-border-subtle pb-2">
                    <span className="text-ink-muted">Default Currency</span>
                    <Badge variant="neutral">{business.currency}</Badge>
                  </div>
                  <div className="flex items-center justify-between border-b border-border-subtle pb-2">
                    <span className="text-ink-muted">Billing Email</span>
                    <span className="text-ink-secondary">{business.email || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-ink-muted">Website</span>
                    <span className="text-ink-secondary">{business.website || '—'}</span>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-ink-muted">
                  This user has not configured a business profile yet.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>User Activity & Invoice Stats</CardTitle>
            <CardDescription>
              Aggregated invoice and client counts for this account
            </CardDescription>
          </CardHeader>

          <CardContent>
            {stats ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-border-subtle bg-surface-subtle p-4">
                  <p className="text-xs text-ink-muted">Paid Revenue</p>
                  <p className="mt-1 text-xl font-semibold text-ink-primary tabular-nums">
                    {formatCurrency(stats.totalRevenue, currency)}
                  </p>
                </div>
                <div className="rounded-xl border border-border-subtle bg-surface-subtle p-4">
                  <p className="text-xs text-ink-muted">Total Clients</p>
                  <p className="mt-1 text-xl font-semibold text-ink-primary tabular-nums">
                    {stats.totalClients}
                  </p>
                </div>
                <div className="rounded-xl border border-border-subtle bg-surface-subtle p-4">
                  <p className="text-xs text-ink-muted">Total Invoices</p>
                  <p className="mt-1 text-xl font-semibold text-ink-primary tabular-nums">
                    {stats.totalInvoices}
                  </p>
                </div>
                <div className="rounded-xl border border-border-subtle bg-surface-subtle p-4">
                  <p className="text-xs text-ink-muted">Paid Invoices</p>
                  <p className="mt-1 text-xl font-semibold text-status-paid tabular-nums">
                    {stats.paidInvoices}
                  </p>
                </div>
                <div className="rounded-xl border border-border-subtle bg-surface-subtle p-4">
                  <p className="text-xs text-ink-muted">Pending Invoices</p>
                  <p className="mt-1 text-xl font-semibold text-ink-primary tabular-nums">
                    {stats.pendingInvoices}
                  </p>
                </div>
                <div className="rounded-xl border border-border-subtle bg-surface-subtle p-4">
                  <p className="text-xs text-ink-muted">Overdue Invoices</p>
                  <p
                    className={`mt-1 text-xl font-semibold tabular-nums ${
                      stats.overdueInvoices > 0
                        ? 'text-status-overdue'
                        : 'text-ink-primary'
                    }`}
                  >
                    {stats.overdueInvoices}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-ink-muted">No invoice activity recorded.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
