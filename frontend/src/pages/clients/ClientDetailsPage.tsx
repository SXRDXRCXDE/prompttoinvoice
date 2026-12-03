import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, FileText, Plus, Trash2 } from 'lucide-react';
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
import { ClientForm } from '@/components/forms';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Modal,
  Spinner,
} from '@/components/ui';
import {
  clearClientsError,
  clearSelectedClient,
  deleteClient,
  fetchClientById,
  updateClient,
  type ClientFormPayload,
} from '@/features/clients/clientsSlice';
import {
  formatCurrency,
  formatDate,
  getInvoiceStatusMeta,
} from '@/utils/formatters';

export function ClientDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { selectedClient, isLoading, isSubmitting, error } = useAppSelector(
    (state) => state.clients
  );

  const [saveSuccess, setSaveSuccess] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      void dispatch(fetchClientById(id));
    }

    return () => {
      dispatch(clearSelectedClient());
      dispatch(clearClientsError());
    };
  }, [dispatch, id]);

  const formDefaults = useMemo(
    () =>
      selectedClient
        ? {
            name: selectedClient.name,
            email: selectedClient.email ?? '',
            phone: selectedClient.phone ?? '',
            country: selectedClient.country ?? '',
            address: selectedClient.address ?? '',
            notes: selectedClient.notes ?? '',
          }
        : undefined,
    [selectedClient]
  );

  const handleUpdate = async (values: ClientFormPayload) => {
    if (!id) {
      return;
    }
    setSaveSuccess(false);
    try {
      await dispatch(updateClient({ id, data: values })).unwrap();
      setSaveSuccess(true);
    } catch {
      // Error is handled in clientsSlice state.
    }
  };

  const closeDeleteModal = () => {
    setDeleteModalOpen(false);
    setDeleteError(null);
    dispatch(clearClientsError());
  };

  const handleConfirmDelete = async () => {
    if (!id) {
      return;
    }
    setDeleteError(null);
    try {
      await dispatch(deleteClient(id)).unwrap();
      setDeleteModalOpen(false);
      navigate('/clients', { replace: true });
    } catch (err) {
      setDeleteError(
        typeof err === 'string'
          ? err
          : 'Cannot delete client with existing invoices.'
      );
    }
  };

  if (isLoading && !selectedClient) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-16">
          <Spinner size="lg" label="Loading client profile..." />
        </CardContent>
      </Card>
    );
  }

  if (!selectedClient) {
    return (
      <div className="space-y-4">
        <Link
          to="/clients"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Clients</span>
        </Link>
        <Alert variant="error" title="Client unavailable">
          {error || 'The requested client could not be found.'}
        </Alert>
      </div>
    );
  }

  const invoiceCount = selectedClient.invoices.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/clients"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Clients</span>
          </Link>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-semibold text-ink-primary tracking-tight">
              {selectedClient.name}
            </h2>
            <Badge variant={invoiceCount > 0 ? 'brand' : 'neutral'}>
              {invoiceCount} {invoiceCount === 1 ? 'invoice' : 'invoices'}
            </Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to={`/invoices/new?clientId=${selectedClient.id}`}>
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="h-4 w-4" />}
            >
              New Invoice
            </Button>
          </Link>
          <Button
            variant="secondary"
            size="md"
            leftIcon={<Trash2 className="h-4 w-4 text-status-overdue" />}
            onClick={() => {
              setDeleteError(null);
              setDeleteModalOpen(true);
            }}
          >
            Delete Client
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Client Profile</CardTitle>
            <CardDescription>
              Update contact and billing details for this client.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <Alert
                variant="error"
                onDismiss={() => dispatch(clearClientsError())}
              >
                {error}
              </Alert>
            )}
            {saveSuccess && (
              <Alert
                variant="success"
                onDismiss={() => setSaveSuccess(false)}
              >
                Client profile updated successfully.
              </Alert>
            )}

            <ClientForm
              defaultValues={formDefaults}
              onSubmit={handleUpdate}
              isSubmitting={isSubmitting}
              submitLabel="Save Changes"
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Invoice History</CardTitle>
              <CardDescription>
                All invoices linked to {selectedClient.name}
              </CardDescription>
            </div>
            <Link
              to={`/invoices/new?clientId=${selectedClient.id}`}
              className="text-xs font-medium text-brand hover:underline"
            >
              + Create Invoice
            </Link>
          </CardHeader>

          <CardContent>
            {selectedClient.invoices.length === 0 ? (
              <EmptyState
                icon={<FileText className="h-5 w-5" />}
                title="No invoices for this client"
                description="Create an invoice for this client to track billing history."
                action={
                  <Link to={`/invoices/new?clientId=${selectedClient.id}`}>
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
                    <TableHeaderCell>Issued</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                    <TableHeaderCell className="text-right">Total</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {selectedClient.invoices.map((invoice) => {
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
                          <p className="text-xs text-ink-muted truncate max-w-[160px]">
                            {invoice.title}
                          </p>
                        </TableCell>
                        <TableCell className="text-xs text-ink-muted whitespace-nowrap">
                          {formatDate(invoice.issueDate)}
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

      <Modal
        isOpen={deleteModalOpen}
        onClose={closeDeleteModal}
        title="Delete Client"
        description={`Are you sure you want to delete ${selectedClient.name}?`}
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              size="md"
              onClick={closeDeleteModal}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="md"
              isLoading={isSubmitting}
              onClick={() => void handleConfirmDelete()}
            >
              Delete Client
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm text-ink-secondary">
          {invoiceCount > 0 ? (
            <Alert variant="warning" title="Invoice history protection">
              This client has {invoiceCount}{' '}
              {invoiceCount === 1 ? 'linked invoice' : 'linked invoices'}. Clients with
              existing invoices cannot be deleted so financial history remains intact.
            </Alert>
          ) : (
            <p>
              This action permanently removes the client record from your workspace.
            </p>
          )}

          {deleteError && <Alert variant="error">{deleteError}</Alert>}
        </div>
      </Modal>
    </div>
  );
}
