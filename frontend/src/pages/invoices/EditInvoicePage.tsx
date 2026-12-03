import { useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { InvoiceForm, type InvoiceFormValues } from '@/components/forms';
import { Alert, Card, CardContent, Spinner } from '@/components/ui';
import { fetchBusinessProfile } from '@/features/business/businessSlice';
import { fetchClients } from '@/features/clients/clientsSlice';
import {
  clearInvoicesError,
  clearSelectedInvoice,
  fetchInvoiceById,
  updateInvoice,
  type InvoiceFormPayload,
} from '@/features/invoices/invoicesSlice';

function toDateInputValue(isoDate: string | null | undefined): string {
  if (!isoDate) {
    return '';
  }
  return isoDate.slice(0, 10);
}

export function EditInvoicePage() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const clients = useAppSelector((state) => state.clients.items);
  const businessProfile = useAppSelector((state) => state.business.profile);
  const { selectedInvoice, isLoading, isSubmitting, error } = useAppSelector(
    (state) => state.invoices
  );

  useEffect(() => {
    if (id) {
      void dispatch(fetchInvoiceById(id));
    }
    void dispatch(fetchClients());
    void dispatch(fetchBusinessProfile());

    return () => {
      dispatch(clearSelectedInvoice());
      dispatch(clearInvoicesError());
    };
  }, [dispatch, id]);

  const initialValues = useMemo<Partial<InvoiceFormValues> | undefined>(() => {
    if (!selectedInvoice) {
      return undefined;
    }

    return {
      clientId: selectedInvoice.clientId,
      invoiceNumber: selectedInvoice.invoiceNumber,
      title: selectedInvoice.title,
      status: selectedInvoice.status,
      currency: selectedInvoice.currency,
      issueDate: toDateInputValue(selectedInvoice.issueDate),
      dueDate: toDateInputValue(selectedInvoice.dueDate),
      taxRate:
        selectedInvoice.taxRate !== null
          ? String(Number(selectedInvoice.taxRate))
          : '',
      paymentTerms: selectedInvoice.paymentTerms ?? '',
      description: selectedInvoice.description ?? '',
      notes: selectedInvoice.notes ?? '',
      items:
        selectedInvoice.items && selectedInvoice.items.length > 0
          ? selectedInvoice.items.map((item) => ({
              description: item.description,
              quantity: String(Number(item.quantity)),
              unitPrice: String(Number(item.unitPrice)),
            }))
          : [{ description: '', quantity: '1', unitPrice: '0' }],
    };
  }, [selectedInvoice]);

  const handleSubmit = async (payload: InvoiceFormPayload) => {
    if (!id) {
      return;
    }
    try {
      await dispatch(updateInvoice({ id, data: payload })).unwrap();
      navigate(`/invoices/${id}`, { replace: true });
    } catch {
      // Error is handled in invoicesSlice state.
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

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          to={`/invoices/${selectedInvoice.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Invoice</span>
        </Link>
        <h2 className="text-xl font-semibold text-ink-primary tracking-tight">
          Edit Invoice {selectedInvoice.invoiceNumber}
        </h2>
        <p className="text-sm text-ink-muted">
          Update line items, client, dates, or status; totals are recalculated on save.
        </p>
      </div>

      {error && (
        <Alert
          variant="error"
          title="Could not update invoice"
          onDismiss={() => dispatch(clearInvoicesError())}
        >
          {error}
        </Alert>
      )}

      <InvoiceForm
        mode="edit"
        clients={clients}
        businessProfile={businessProfile}
        initialValues={initialValues}
        isSubmitting={isSubmitting}
        onSubmit={handleSubmit}
        cancelTo={`/invoices/${selectedInvoice.id}`}
      />
    </div>
  );
}
