import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  FileText,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import {
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/common';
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
import { clearAdminError, fetchAdminDashboard } from '@/features/admin/adminSlice';
import { formatDate } from '@/utils/formatters';

export function AdminDashboardPage() {
  const dispatch = useAppDispatch();
  const { dashboard, isLoading, error } = useAppSelector((state) => state.admin);

  useEffect(() => {
    void dispatch(fetchAdminDashboard());
    return () => {
      dispatch(clearAdminError());
    };
  }, [dispatch]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-ink-primary tracking-tight">
            Platform Overview
          </h2>
          <p className="text-sm text-ink-muted mt-0.5">
            Monitor registered users, platform invoice volume, and account status.
          </p>
        </div>

        <Link to="/admin/users">
          <Button
            variant="primary"
            size="md"
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            Manage Users
          </Button>
        </Link>
      </div>

      {error && (
        <Alert
          variant="error"
          title="Could not load platform metrics"
          onDismiss={() => dispatch(clearAdminError())}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => void dispatch(fetchAdminDashboard())}
            >
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {isLoading && !dashboard ? (
        <Card>
          <CardContent className="flex items-center justify-center py-16">
            <Spinner size="lg" label="Loading platform overview..." />
          </CardContent>
        </Card>
      ) : (
        dashboard && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <Card>
                <CardContent className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-ink-muted">
                      Total Users
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
                      <Users className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-semibold text-ink-primary tabular-nums">
                    {dashboard.totalUsers}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-ink-muted">
                      Active Users
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-status-paid-bg text-status-paid">
                      <UserCheck className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-semibold text-ink-primary tabular-nums">
                    {dashboard.activeUsers}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-ink-muted">
                      Blocked Users
                    </span>
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                        dashboard.blockedUsers > 0
                          ? 'bg-status-overdue-bg text-status-overdue'
                          : 'bg-surface-muted text-ink-muted'
                      }`}
                    >
                      <ShieldAlert className="h-4 w-4" />
                    </div>
                  </div>
                  <p
                    className={`text-2xl font-semibold tabular-nums ${
                      dashboard.blockedUsers > 0
                        ? 'text-status-overdue'
                        : 'text-ink-primary'
                    }`}
                  >
                    {dashboard.blockedUsers}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-ink-muted">
                      Total Invoices
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-muted text-ink-secondary">
                      <FileText className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-semibold text-ink-primary tabular-nums">
                    {dashboard.totalInvoices}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-ink-muted">
                      Total Clients
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-muted text-ink-secondary">
                      <Building2 className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-semibold text-ink-primary tabular-nums">
                    {dashboard.totalClients}
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>Recent Registrations</CardTitle>
                  <CardDescription>
                    Newest accounts registered on the platform
                  </CardDescription>
                </div>
                <Link
                  to="/admin/users"
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:text-brand-hover"
                >
                  <span>View all users</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardHeader>

              <CardContent>
                {dashboard.recentRegistrations.length === 0 ? (
                  <EmptyState
                    icon={<Users className="h-5 w-5" />}
                    title="No users registered yet"
                    description="New platform accounts will appear here automatically."
                  />
                ) : (
                  <Table>
                    <TableHead>
                      <tr>
                        <TableHeaderCell>Name</TableHeaderCell>
                        <TableHeaderCell>Email</TableHeaderCell>
                        <TableHeaderCell>Role</TableHeaderCell>
                        <TableHeaderCell>Status</TableHeaderCell>
                        <TableHeaderCell className="text-right">
                          Invoices
                        </TableHeaderCell>
                        <TableHeaderCell className="text-right">
                          Clients
                        </TableHeaderCell>
                        <TableHeaderCell>Joined</TableHeaderCell>
                      </tr>
                    </TableHead>
                    <TableBody>
                      {dashboard.recentRegistrations.map((account) => (
                        <TableRow key={account.id}>
                          <TableCell>
                            <Link
                              to={`/admin/users/${account.id}`}
                              className="font-medium text-brand hover:underline"
                            >
                              {account.name}
                            </Link>
                          </TableCell>
                          <TableCell className="text-xs text-ink-secondary">
                            {account.email}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={account.role === 'ADMIN' ? 'brand' : 'neutral'}
                            >
                              {account.role}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={account.isActive ? 'paid' : 'overdue'}>
                              {account.isActive ? 'Active' : 'Blocked'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right text-xs tabular-nums text-ink-secondary">
                            {account._count.invoices}
                          </TableCell>
                          <TableCell className="text-right text-xs tabular-nums text-ink-secondary">
                            {account._count.clients}
                          </TableCell>
                          <TableCell className="text-xs text-ink-muted whitespace-nowrap">
                            {formatDate(account.createdAt)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </>
        )
      )}
    </div>
  );
}
