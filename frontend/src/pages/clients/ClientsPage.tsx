import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Search, UserPlus, Users, X } from 'lucide-react';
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
  Spinner,
} from '@/components/ui';
import { clearClientsError, fetchClients } from '@/features/clients/clientsSlice';

export function ClientsPage() {
  const dispatch = useAppDispatch();
  const { items, isLoading, error } = useAppSelector((state) => state.clients);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    void dispatch(fetchClients(debouncedSearch || undefined));
  }, [dispatch, debouncedSearch]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-ink-primary tracking-tight">
            Clients
          </h2>
          <p className="text-sm text-ink-muted mt-0.5">
            Manage client contact details and review their invoice history.
          </p>
        </div>

        <Link to="/clients/new">
          <Button
            variant="primary"
            size="md"
            leftIcon={<UserPlus className="h-4 w-4" />}
          >
            Add Client
          </Button>
        </Link>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="relative max-w-md">
            <Input
              placeholder="Search clients by name or email..."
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
        </CardContent>
      </Card>

      {error && (
        <Alert
          variant="error"
          title="Could not load clients"
          onDismiss={() => dispatch(clearClientsError())}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => void dispatch(fetchClients(debouncedSearch || undefined))}
            >
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {isLoading ? (
        <Card>
          <CardContent className="flex items-center justify-center py-16">
            <Spinner size="lg" label="Loading clients..." />
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title={debouncedSearch ? 'No matching clients found' : 'No clients yet'}
          description={
            debouncedSearch
              ? `No clients matched "${debouncedSearch}". Try a different name or email.`
              : 'Add your first client to start creating and tracking invoices.'
          }
          action={
            debouncedSearch ? (
              <Button variant="secondary" size="sm" onClick={() => setSearchInput('')}>
                Clear search
              </Button>
            ) : (
              <Link to="/clients/new">
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<UserPlus className="h-4 w-4" />}
                >
                  Add Client
                </Button>
              </Link>
            )
          }
        />
      ) : (
        <Table>
          <TableHead>
            <tr>
              <TableHeaderCell>Client Name</TableHeaderCell>
              <TableHeaderCell>Email</TableHeaderCell>
              <TableHeaderCell>Phone</TableHeaderCell>
              <TableHeaderCell>Country</TableHeaderCell>
              <TableHeaderCell>Invoices</TableHeaderCell>
              <TableHeaderCell className="text-right">Action</TableHeaderCell>
            </tr>
          </TableHead>
          <TableBody>
            {items.map((client) => {
              const invoiceCount = client._count?.invoices ?? 0;
              return (
                <TableRow key={client.id}>
                  <TableCell>
                    <Link
                      to={`/clients/${client.id}`}
                      className="font-medium text-brand hover:underline"
                    >
                      {client.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-xs text-ink-secondary">
                    {client.email || '—'}
                  </TableCell>
                  <TableCell className="text-xs text-ink-secondary whitespace-nowrap">
                    {client.phone || '—'}
                  </TableCell>
                  <TableCell className="text-xs text-ink-secondary">
                    {client.country || '—'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={invoiceCount > 0 ? 'brand' : 'neutral'}>
                      {invoiceCount} {invoiceCount === 1 ? 'invoice' : 'invoices'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      to={`/clients/${client.id}`}
                      className="text-xs font-medium text-brand hover:text-brand-hover hover:underline"
                    >
                      View & Edit
                    </Link>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
