import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Clock,
  DollarSign,
  FileText,
  Plus,
  RefreshCw,
  UserPlus,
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
import { clearDashboardError, fetchDashboard } from '@/features/dashboard/dashboardSlice';
import {
  formatCurrency,
  formatDate,
  getInvoiceStatusMeta,
} from '@/utils/formatters';

export function DashboardPage() {
  const dispatch = useAppDispatch();
  const { summary, isLoading, error } = useAppSelector((state) => state.dashboard);

  useEffect(() => {
    void dispatch(fetchDashboard());
  }, [dispatch]);

  const totalBreakdownAmount =
    summary?.statusBreakdown.reduce((acc, item) => acc + Number(item.totalAmount || 0), 0) ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-ink-primary tracking-tight">
            Dashboard
          </h2>
          <p className="text-sm text-ink-muted mt-0.5">
            Track revenue, pending payments, and recent invoices in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/clients/new">
            <Button
              variant="secondary"
              size="md"
              leftIcon={<UserPlus className="h-4 w-4" />}
            >
              Add Client
            </Button>
          </Link>
          <Link to="/invoices/new">
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="h-4 w-4" />}
            >
              Create Invoice
            </Button>
          </Link>
        </div>
      </div>

      {error && (
        <Alert
          variant="error"
          title="Could not load dashboard"
          onDismiss={() => dispatch(clearDashboardError())}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => void dispatch(fetchDashboard())}
            >
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {isLoading && !summary ? (
        <Card>
          <CardContent className="flex items-center justify-center py-16">
            <Spinner size="lg" label="Loading dashboard metrics..." />
          </CardContent>
        </Card>
      ) : (
        summary && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <Card>
                <CardContent className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-ink-muted">
                      Total Revenue
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-status-paid-bg text-status-paid">
                      <DollarSign className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-semibold text-ink-primary tabular-nums">
                    {formatCurrency(summary.totalRevenue, summary.currency)}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {summary.paidInvoices} paid{' '}
                    {summary.paidInvoices === 1 ? 'invoice' : 'invoices'}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-ink-muted">
                      Total Invoices
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
                      <FileText className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-semibold text-ink-primary tabular-nums">
                    {summary.totalInvoices}
                  </p>
                  <p className="text-xs text-ink-muted">
                    Across {summary.totalClients}{' '}
                    {summary.totalClients === 1 ? 'client' : 'clients'}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-ink-muted">
                      Pending
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-muted text-ink-secondary">
                      <Clock className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-semibold text-ink-primary tabular-nums">
                    {summary.pendingInvoices}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {summary.sentInvoices} sent · {summary.draftInvoices} draft ·{' '}
                    {formatCurrency(summary.pendingRevenue, summary.currency)}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-ink-muted">
                      Overdue
                    </span>
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                        summary.overdueInvoices > 0
                          ? 'bg-status-overdue-bg text-status-overdue'
                          : 'bg-surface-muted text-ink-muted'
                      }`}
                    >
                      <AlertCircle className="h-4 w-4" />
                    </div>
                  </div>
                  <p
                    className={`text-2xl font-semibold tabular-nums ${
                      summary.overdueInvoices > 0
                        ? 'text-status-overdue'
                        : 'text-ink-primary'
                    }`}
                  >
                    {summary.overdueInvoices}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {formatCurrency(summary.overdueRevenue, summary.currency)} past due
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <Card className="lg:col-span-5">
                <CardHeader>
                  <CardTitle>Status & Revenue Overview</CardTitle>
                  <CardDescription>
                    Breakdown of invoice counts and totals by status
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {summary.statusBreakdown.map((item) => {
                    const meta = getInvoiceStatusMeta(item.status);
                    const amountNum = Number(item.totalAmount || 0);
                    const widthPercent =
                      totalBreakdownAmount > 0
                        ? Math.round((amountNum / totalBreakdownAmount) * 100)
                        : 0;

                    return (
                      <div key={item.status} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2">
                            <Badge variant={meta.variant}>{meta.label}</Badge>
                            <span className="text-ink-muted">
                              {item.count} {item.count === 1 ? 'invoice' : 'invoices'}
                            </span>
                          </div>
                          <span className="font-medium text-ink-primary tabular-nums">
                            {formatCurrency(item.totalAmount, summary.currency)}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                          <div
                            className={`h-full rounded-full transition-all ${meta.barColorClass}`}
                            style={{ width: `${widthPercent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              <Card className="lg:col-span-7">
                <CardHeader className="flex-row items-center justify-between">
                  <div>
                    <CardTitle>Recent Invoices</CardTitle>
                    <CardDescription>
                      Your latest invoices and current payment status
                    </CardDescription>
                  </div>
                  <Link
                    to="/invoices"
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:text-brand-hover"
                  >
                    <span>View all</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </CardHeader>

                <CardContent>
                  {summary.recentInvoices.length === 0 ? (
                    <EmptyState
                      icon={<FileText className="h-5 w-5" />}
                      title="No invoices yet"
                      description="Create your first invoice manually or generate one from a natural-language prompt."
                      action={
                        <Link to="/invoices/new">
                          <Button
                            variant="primary"
                            size="sm"
                            leftIcon={<Plus className="h-4 w-4" />}
                          >
                            Create Invoice
                          </Button>
                        </Link>
                      }
                    />
                  ) : (
                    <Table>
                      <TableHead>
                        <tr>
                          <TableHeaderCell>Invoice</TableHeaderCell>
                          <TableHeaderCell>Client</TableHeaderCell>
                          <TableHeaderCell>Due Date</TableHeaderCell>
                          <TableHeaderCell>Status</TableHeaderCell>
                          <TableHeaderCell className="text-right">Amount</TableHeaderCell>
                        </tr>
                      </TableHead>
                      <TableBody>
                        {summary.recentInvoices.map((invoice) => {
                          const meta = getInvoiceStatusMeta(invoice.status);
                          return (
                            <TableRow key={invoice.id}>
                              <TableCell>
                                <Link
                                  to={`/invoices/${invoice.id}`}
                                  className="font-medium text-brand hover:underline"
                                >
                                  {invoice.invoiceNumber}
                                </Link>
                                <p className="text-xs text-ink-muted truncate max-w-[180px]">
                                  {invoice.title}
                                </p>
                              </TableCell>
                              <TableCell className="text-xs text-ink-secondary">
                                {invoice.client.name}
                              </TableCell>
                              <TableCell className="text-xs text-ink-muted whitespace-nowrap">
                                {formatDate(invoice.dueDate)}
                              </TableCell>
                              <TableCell>
                                <Badge variant={meta.variant}>{meta.label}</Badge>
                              </TableCell>
                              <TableCell className="text-right font-medium tabular-nums whitespace-nowrap">
                                {formatCurrency(invoice.total, invoice.currency)}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )
      )}
    </div>
  );
}
