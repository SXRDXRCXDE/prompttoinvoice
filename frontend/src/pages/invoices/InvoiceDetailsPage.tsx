import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  Modal,
  Select,
  Spinner,
} from '@/components/ui';
import {
  clearInvoicesError,
  clearSelectedInvoice,
  deleteInvoice,
  fetchInvoiceById,
  updateInvoiceStatus,
} from '@/features/invoices/invoicesSlice';
import type { InvoiceStatus } from '@/types';
import {
  formatCurrency,
  formatDate,
  getInvoiceStatusMeta,
} from '@/utils/formatters';
import { generateInvoicePdf } from '@/utils/generateInvoicePdf';

const statusOptions = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'SENT', label: 'Sent' },
  { value: 'PAID', label: 'Paid' },
  { value: 'OVERDUE', label: 'Overdue' },
];

export function InvoiceDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { selectedInvoice, isLoading, isSubmitting, error } = useAppSelector(
    (state) => state.invoices
  );

  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      void dispatch(fetchInvoiceById(id));
    }

    return () => {
      dispatch(clearSelectedInvoice());
      dispatch(clearInvoicesError());
    };
  }, [dispatch, id]);

  const handleStatusChange = async (nextStatus: InvoiceStatus) => {
    if (!selectedInvoice || nextStatus === selectedInvoice.status) {
      return;
    }
    try {
      await dispatch(
        updateInvoiceStatus({ id: selectedInvoice.id, status: nextStatus })
      ).unwrap();
    } catch {
      // Error is handled in invoicesSlice state.
    }
  };

  const handleDownloadPdf = async () => {
    if (!selectedInvoice) {
      return;
    }
    setPdfError(null);
    setIsExportingPdf(true);
    try {
      await generateInvoicePdf(selectedInvoice);
    } catch {
      setPdfError('Failed to generate PDF document. Please try again.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const closeDeleteModal = () => {
    setDeleteModalOpen(false);
    setDeleteError(null);
    dispatch(clearInvoicesError());
  };

  const handleConfirmDelete = async () => {
    if (!selectedInvoice) {
      return;
    }
    setDeleteError(null);
    try {
      await dispatch(deleteInvoice(selectedInvoice.id)).unwrap();
      setDeleteModalOpen(false);
      navigate('/invoices', { replace: true });
    } catch (err) {
      setDeleteError(
        typeof err === 'string' ? err : 'Failed to delete invoice'
      );
    }
  };

  if (isLoading && !selectedInvoice) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-16">
          <Spinner size="lg" label="Loading invoice..." />
        </CardContent>
      </Card>
    );
  }

  if (!selectedInvoice) {
    return (
      <div className="space-y-4">
        <Link
          to="/invoices"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Invoices</span>
        </Link>
        <Alert variant="error" title="Invoice unavailable">
          {error || 'The requested invoice could not be found.'}
        </Alert>
      </div>
    );
  }

  const business = selectedInvoice.businessProfile ?? null;
  const client = selectedInvoice.client;
  const statusMeta = getInvoiceStatusMeta(selectedInvoice.status);
  const items = selectedInvoice.items ?? [];

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/invoices"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Invoices</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-semibold text-ink-primary tracking-tight">
              {selectedInvoice.invoiceNumber}
            </h2>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-36">
            <Select
              aria-label="Invoice status"
              options={statusOptions}
              value={selectedInvoice.status}
              disabled={isSubmitting}
              onChange={(event) =>
                void handleStatusChange(event.target.value as InvoiceStatus)
              }
            />
          </div>

          {selectedInvoice.status !== 'PAID' && (
            <Button
              variant="secondary"
              size="md"
              isLoading={isSubmitting}
              leftIcon={<CheckCircle2 className="h-4 w-4 text-status-paid" />}
              onClick={() => void handleStatusChange('PAID')}
            >
              Mark as Paid
            </Button>
          )}

          <Link to={`/invoices/${selectedInvoice.id}/edit`}>
            <Button
              variant="secondary"
              size="md"
              leftIcon={<Pencil className="h-4 w-4" />}
            >
              Edit
            </Button>
          </Link>

          <Button
            variant="primary"
            size="md"
            isLoading={isExportingPdf}
            leftIcon={<Download className="h-4 w-4" />}
            onClick={() => void handleDownloadPdf()}
          >
            Download PDF
          </Button>

          <Button
            variant="ghost"
            size="md"
            aria-label="Delete invoice"
            onClick={() => {
              setDeleteError(null);
              setDeleteModalOpen(true);
            }}
          >
            <Trash2 className="h-4 w-4 text-status-overdue" />
          </Button>
        </div>
      </div>

      {error && (
        <Alert
          variant="error"
          onDismiss={() => dispatch(clearInvoicesError())}
        >
          {error}
        </Alert>
      )}

      {pdfError && (
        <Alert variant="error" onDismiss={() => setPdfError(null)}>
          {pdfError}
        </Alert>
      )}

      {!business && (
        <Alert variant="info" title="Business profile not configured yet">
          Add your company logo, address, and payment instructions in{' '}
          <Link to="/settings/business" className="font-semibold underline">
            Business Profile
          </Link>{' '}
          so they appear on your invoices and PDFs.
        </Alert>
      )}

      {/* Invoice Preview Sheet */}
      <div className="mx-auto max-w-3xl rounded-2xl border border-border-default bg-surface-subtle p-4 sm:p-6">
        <div className="rounded-xl border border-border-default bg-surface-page p-6 sm:p-8 shadow-preview space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-border-subtle pb-5">
            <div>
              <div className="flex items-center gap-2.5">
                <h3 className="text-2xl font-semibold text-ink-primary tracking-tight">
                  Invoice
                </h3>
                <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
              </div>
              <p className="mt-1 text-sm text-ink-muted">
                Invoice Number{' '}
                <span className="font-medium text-ink-secondary">
                  {selectedInvoice.invoiceNumber}
                </span>
              </p>
            </div>

            {business?.logo ? (
              <img
                src={business.logo}
                alt={business.companyName}
                className="h-12 w-12 rounded-xl border border-border-subtle object-contain p-1 shrink-0"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
                <FileText className="h-6 w-6" />
              </div>
            )}
          </div>

          {/* Parties */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div>
              <p className="text-xs font-medium text-ink-muted">Billed by</p>
              <p className="mt-1 font-semibold text-ink-primary">
                {business?.companyName || 'Your Business'}
              </p>
              {business?.address && (
                <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                  {business.address}
                </p>
              )}
              {business?.email && (
                <p className="mt-0.5 text-xs text-ink-secondary">{business.email}</p>
              )}
              {business?.phone && (
                <p className="mt-0.5 text-xs text-ink-secondary">{business.phone}</p>
              )}
              {business?.website && (
                <p className="mt-0.5 text-xs text-ink-secondary">{business.website}</p>
              )}
              {business?.taxId && (
                <p className="mt-0.5 text-xs text-ink-muted">
                  Tax ID: {business.taxId}
                </p>
              )}
            </div>

            <div>
              <p className="text-xs font-medium text-ink-muted">Billed to</p>
              <p className="mt-1 font-semibold text-ink-primary">
                {client ? (
                  <Link
                    to={`/clients/${client.id}`}
                    className="hover:text-brand hover:underline"
                  >
                    {client.name}
                  </Link>
                ) : (
                  'Client'
                )}
              </p>
              {client?.address && (
                <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                  {client.address}
                </p>
              )}
              {client?.country && (
                <p className="mt-0.5 text-xs text-ink-secondary">{client.country}</p>
              )}
              {client?.email && (
                <p className="mt-0.5 text-xs text-ink-secondary">{client.email}</p>
              )}
              {client?.phone && (
                <p className="mt-0.5 text-xs text-ink-secondary">{client.phone}</p>
              )}
            </div>
          </div>

          {/* Dates & Payment Terms */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-b border-border-subtle pb-5 text-sm">
            <div>
              <p className="text-xs text-ink-muted">Issued Date</p>
              <p className="mt-0.5 font-medium text-ink-primary">
                {formatDate(selectedInvoice.issueDate)}
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-muted">Due Date</p>
              <p className="mt-0.5 font-medium text-ink-primary">
                {formatDate(selectedInvoice.dueDate)}
              </p>
            </div>
            {selectedInvoice.paymentTerms && (
              <div>
                <p className="text-xs text-ink-muted">Payment Terms</p>
                <p className="mt-0.5 font-medium text-ink-primary">
                  {selectedInvoice.paymentTerms}
                </p>
              </div>
            )}
          </div>

          {/* Title & Description */}
          <div>
            <h4 className="text-base font-semibold text-ink-primary">
              {selectedInvoice.title}
            </h4>
            {selectedInvoice.description && (
              <p className="mt-1 text-sm text-ink-secondary leading-relaxed">
                {selectedInvoice.description}
              </p>
            )}
          </div>

          {/* Items Table */}
          <div className="overflow-x-auto rounded-xl border border-border-subtle">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border-subtle bg-surface-subtle text-xs text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Items</th>
                  <th className="px-4 py-3 font-medium text-right">Quantity</th>
                  <th className="px-4 py-3 font-medium text-right">Unit Price</th>
                  <th className="px-4 py-3 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3 font-medium text-ink-primary">
                      {item.description}
                    </td>
                    <td className="px-4 py-3 text-right text-ink-secondary tabular-nums">
                      {Number(item.quantity)}
                    </td>
                    <td className="px-4 py-3 text-right text-ink-secondary tabular-nums whitespace-nowrap">
                      {formatCurrency(item.unitPrice, selectedInvoice.currency)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-ink-primary tabular-nums whitespace-nowrap">
                      {formatCurrency(item.amount, selectedInvoice.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Financial Totals */}
          <div className="flex flex-col items-end space-y-2 pt-1 text-sm">
            <div className="flex w-60 justify-between text-ink-secondary">
              <span>Subtotal</span>
              <span className="tabular-nums">
                {formatCurrency(selectedInvoice.subtotal, selectedInvoice.currency)}
              </span>
            </div>
            <div className="flex w-60 justify-between text-ink-secondary">
              <span>
                Tax
                {selectedInvoice.taxRate !== null
                  ? ` (${Number(selectedInvoice.taxRate)}%)`
                  : ''}
              </span>
              <span className="tabular-nums">
                {formatCurrency(selectedInvoice.tax, selectedInvoice.currency)}
              </span>
            </div>
            <div className="flex w-60 justify-between border-t border-border-default pt-2.5 text-base font-semibold text-ink-primary">
              <span>Grand Total</span>
              <span className="tabular-nums">
                {formatCurrency(selectedInvoice.total, selectedInvoice.currency)}
              </span>
            </div>
          </div>

          {/* Payment Details & Notes */}
          {(business?.paymentDetails || selectedInvoice.notes) && (
            <div className="space-y-3 pt-2">
              {business?.paymentDetails && (
                <div className="rounded-xl border border-border-subtle bg-surface-subtle p-4 text-xs">
                  <p className="font-semibold text-ink-primary">Payment Details</p>
                  <p className="mt-1 whitespace-pre-line text-ink-secondary leading-relaxed">
                    {business.paymentDetails}
                  </p>
                </div>
              )}

              {selectedInvoice.notes && (
                <div className="rounded-xl border border-border-subtle bg-surface-subtle p-4 text-xs">
                  <p className="font-semibold text-ink-primary">Notes</p>
                  <p className="mt-1 whitespace-pre-line text-ink-secondary leading-relaxed">
                    {selectedInvoice.notes}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={deleteModalOpen}
        onClose={closeDeleteModal}
        title="Delete Invoice"
        description={`Delete ${selectedInvoice.invoiceNumber} (${selectedInvoice.title})?`}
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
