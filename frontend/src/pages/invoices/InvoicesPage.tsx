import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  FileText,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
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
  Input,
  Modal,
  Select,
  Spinner,
} from '@/components/ui';
import {
  clearInvoicesError,
  deleteInvoice,
  fetchInvoices,
  updateInvoiceStatus,
  type InvoiceSortBy,
  type SortOrder,
} from '@/features/invoices/invoicesSlice';
import type { Invoice, InvoiceStatus } from '@/types';
import { cn } from '@/utils/cn';
import {
  formatCurrency,
  formatDate,
  getInvoiceStatusMeta,
} from '@/utils/formatters';

type StatusFilter = 'ALL' | InvoiceStatus;

const statusTabs: Array<{ value: StatusFilter; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'SENT', label: 'Sent' },
  { value: 'PAID', label: 'Paid' },
  { value: 'OVERDUE', label: 'Overdue' },
];

const sortOptions = [
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'createdAt:asc', label: 'Oldest first' },
  { value: 'total:desc', label: 'Highest total' },
  { value: 'total:asc', label: 'Lowest total' },
  { value: 'dueDate:asc', label: 'Due soonest' },
  { value: 'invoiceNumber:asc', label: 'Invoice # (A–Z)' },
];

export function InvoicesPage() {
  const dispatch = useAppDispatch();
  const { items, isLoading, isSubmitting, error } = useAppSelector(
    (state) => state.invoices
  );

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [sortValue, setSortValue] = useState('createdAt:desc');
  const [markingPaidId, setMarkingPaidId] = useState<string | null>(null);
  const [invoiceToDelete, setInvoiceToDelete] = useState<Invoice | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadInvoices = useCallback(() => {
    const [sortBy, sortOrder] = sortValue.split(':') as [InvoiceSortBy, SortOrder];
    return dispatch(
      fetchInvoices({
        search: debouncedSearch || undefined,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        sortBy,
        sortOrder,
      })
    );
  }, [dispatch, debouncedSearch, statusFilter, sortValue]);

  useEffect(() => {
    void loadInvoices();
    return () => {
      dispatch(clearInvoicesError());
    };
  }, [dispatch, loadInvoices]);

  const handleMarkPaid = async (invoiceId: string) => {
    setMarkingPaidId(invoiceId);
    try {
      await dispatch(updateInvoiceStatus({ id: invoiceId, status: 'PAID' })).unwrap();
      if (statusFilter !== 'ALL' && statusFilter !== 'PAID') {
        void loadInvoices();
      }
    } catch {
      // Error is handled in invoicesSlice state.
    } finally {
      setMarkingPaidId(null);
    }
  };

  const closeDeleteModal = () => {
    setInvoiceToDelete(null);
    setDeleteError(null);
    dispatch(clearInvoicesError());
  };

  const handleConfirmDelete = async () => {
    if (!invoiceToDelete) {
      return;
    }
    setDeleteError(null);
    try {
      await dispatch(deleteInvoice(invoiceToDelete.id)).unwrap();
      setInvoiceToDelete(null);
    } catch (err) {
      setDeleteError(
        typeof err === 'string' ? err : 'Failed to delete invoice'
      );
    }
  };

  const hasActiveFilters = Boolean(debouncedSearch) || statusFilter !== 'ALL';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-ink-primary tracking-tight">
            Invoices
          </h2>
          <p className="text-sm text-ink-muted mt-0.5">
            Create, filter, track payment status, and export client-ready invoices.
          </p>
        </div>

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

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Input
                placeholder="Search by invoice #, title, or client..."
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
                className={searchInput ? 'pr-9' : ''}
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink-muted hover:bg-surface-muted hover:text-ink-primary cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="w-full sm:w-52">
              <Select
                aria-label="Sort invoices"
                options={sortOptions}
                value={sortValue}
                onChange={(event) => setSortValue(event.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {statusTabs.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setStatusFilter(tab.value)}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                    active
                      ? 'bg-brand text-white shadow-card'
                      : 'bg-surface-subtle text-ink-secondary hover:bg-surface-muted hover:text-ink-primary'
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {error && (
        <Alert
          variant="error"
          title="Could not load invoices"
          onDismiss={() => dispatch(clearInvoicesError())}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => void loadInvoices()}
            >
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {isLoading ? (
        <Card>
          <CardContent className="flex items-center justify-center py-16">
            <Spinner size="lg" label="Loading invoices..." />
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" />}
          title={hasActiveFilters ? 'No matching invoices' : 'No invoices yet'}
          description={
            hasActiveFilters
              ? 'Try clearing your search query or switching the status filter.'
              : 'Create your first invoice manually or generate one from a prompt with AI.'
          }
          action={
            hasActiveFilters ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearchInput('');
                  setStatusFilter('ALL');
                }}
              >
                Reset filters
              </Button>
            ) : (
              <Link to="/invoices/new">
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="h-4 w-4" />}
                >
                  Create Invoice
                </Button>
              </Link>
            )
          }
        />
      ) : (
        <Table>
          <TableHead>
            <tr>
              <TableHeaderCell>Invoice</TableHeaderCell>
              <TableHeaderCell>Client</TableHeaderCell>
              <TableHeaderCell>Issue Date</TableHeaderCell>
              <TableHeaderCell>Due Date</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell className="text-right">Total</TableHeaderCell>
              <TableHeaderCell className="text-right">Actions</TableHeaderCell>
            </tr>
          </TableHead>
          <TableBody>
            {items.map((invoice) => {
              const meta = getInvoiceStatusMeta(invoice.status);
              const isMarkingThis = markingPaidId === invoice.id;

              return (
                <TableRow key={invoice.id}>
                  <TableCell>
                    <Link
                      to={`/invoices/${invoice.id}`}
                      className="font-medium text-brand hover:underline"
                    >
                      {invoice.invoiceNumber}
                    </Link>
                    <p className="text-xs text-ink-muted truncate max-w-[200px]">
                      {invoice.title}
                    </p>
                  </TableCell>
                  <TableCell className="text-xs text-ink-secondary">
                    {invoice.client?.name ?? '—'}
                  </TableCell>
                  <TableCell className="text-xs text-ink-muted whitespace-nowrap">
                    {formatDate(invoice.issueDate)}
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
                  <TableCell>
                    <div className="flex items-center justify-end gap-1.5">
                      {invoice.status !== 'PAID' && (
                        <Button
                          variant="secondary"
                          size="sm"
                          isLoading={isMarkingThis}
                          leftIcon={<CheckCircle2 className="h-3.5 w-3.5 text-status-paid" />}
                          onClick={() => void handleMarkPaid(invoice.id)}
                        >
                          Mark Paid
                        </Button>
                      )}
                      <Link
                        to={`/invoices/${invoice.id}/edit`}
                        aria-label={`Edit ${invoice.invoiceNumber}`}
                        className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink-primary transition-colors"
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        aria-label={`Delete ${invoice.invoiceNumber}`}
                        onClick={() => {
                          setDeleteError(null);
                          setInvoiceToDelete(invoice);
                        }}
                        className="rounded-lg p-1.5 text-ink-muted hover:bg-status-overdue-bg hover:text-status-overdue transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      <Modal
        isOpen={Boolean(invoiceToDelete)}
        onClose={closeDeleteModal}
        title="Delete Invoice"
        description={
          invoiceToDelete
            ? `Delete ${invoiceToDelete.invoiceNumber} (${invoiceToDelete.title})?`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button variant="secondary" size="md" onClick={closeDeleteModal}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="md"
              isLoading={isSubmitting}
              onClick={() => void handleConfirmDelete()}
            >
              Delete Invoice
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm text-ink-secondary">
          <p>
            This permanently deletes the invoice and all of its line items. This action
            cannot be undone.
          </p>
          {deleteError && <Alert variant="error">{deleteError}</Alert>}
        </div>
      </Modal>
    </div>
  );
}
