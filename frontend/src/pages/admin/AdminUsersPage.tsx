import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Search, ShieldCheck, ShieldOff, Users, X } from 'lucide-react';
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
import {
  clearAdminError,
  fetchAdminUsers,
  toggleAdminUserStatus,
} from '@/features/admin/adminSlice';
import { cn } from '@/utils/cn';
import { formatDate } from '@/utils/formatters';

type StatusFilter = 'all' | 'active' | 'blocked';

const statusTabs: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'blocked', label: 'Blocked' },
];

export function AdminUsersPage() {
  const dispatch = useAppDispatch();
  const currentUserId = useAppSelector((state) => state.auth.user?.id);
  const { users, isLoading, error } = useAppSelector((state) => state.admin);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadUsers = useCallback(() => {
    return dispatch(
      fetchAdminUsers({
        search: debouncedSearch || undefined,
        status: statusFilter === 'all' ? undefined : statusFilter,
      })
    );
  }, [dispatch, debouncedSearch, statusFilter]);

  useEffect(() => {
    void loadUsers();
    return () => {
      dispatch(clearAdminError());
    };
  }, [dispatch, loadUsers]);

  const handleToggleStatus = async (userId: string, nextActive: boolean) => {
    setTogglingId(userId);
    try {
      await dispatch(
        toggleAdminUserStatus({ id: userId, isActive: nextActive })
      ).unwrap();
      if (statusFilter !== 'all') {
        void loadUsers();
      }
    } catch {
      // Error is handled in adminSlice state.
    } finally {
      setTogglingId(null);
    }
  };

  const hasFilters = Boolean(debouncedSearch) || statusFilter !== 'all';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-ink-primary tracking-tight">
          Users Management
        </h2>
        <p className="text-sm text-ink-muted mt-0.5">
          Search registered users, inspect workspace activity, and block or restore access.
        </p>
      </div>

      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Input
              placeholder="Search users by name or email..."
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
          title="Action failed"
          onDismiss={() => dispatch(clearAdminError())}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => void loadUsers()}
            >
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {isLoading ? (
        <Card>
          <CardContent className="flex items-center justify-center py-16">
            <Spinner size="lg" label="Loading users..." />
          </CardContent>
        </Card>
      ) : users.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title={hasFilters ? 'No matching users' : 'No users found'}
          description={
            hasFilters
              ? 'Try clearing your search or switching the status filter.'
              : 'Registered accounts will appear here.'
          }
          action={
            hasFilters ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearchInput('');
                  setStatusFilter('all');
                }}
              >
                Reset filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Table>
          <TableHead>
            <tr>
              <TableHeaderCell>Name</TableHeaderCell>
              <TableHeaderCell>Email</TableHeaderCell>
              <TableHeaderCell>Role</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell className="text-right">Invoices</TableHeaderCell>
              <TableHeaderCell className="text-right">Clients</TableHeaderCell>
              <TableHeaderCell>Joined</TableHeaderCell>
              <TableHeaderCell className="text-right">Actions</TableHeaderCell>
            </tr>
          </TableHead>
          <TableBody>
            {users.map((account) => {
              const isSelf = account.id === currentUserId;
              const isRowToggling = togglingId === account.id;

              return (
                <TableRow key={account.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/admin/users/${account.id}`}
                        className="font-medium text-brand hover:underline"
                      >
                        {account.name}
                      </Link>
                      {isSelf && <Badge variant="neutral">You</Badge>}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-ink-secondary">
                    {account.email}
                  </TableCell>
                  <TableCell>
                    <Badge variant={account.role === 'ADMIN' ? 'brand' : 'neutral'}>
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
                  <TableCell>
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        to={`/admin/users/${account.id}`}
                        className="text-xs font-medium text-brand hover:underline"
                      >
                        Details
                      </Link>
                      <Button
                        variant={account.isActive ? 'secondary' : 'primary'}
                        size="sm"
                        disabled={isSelf}
                        isLoading={isRowToggling}
                        title={
                          isSelf
                            ? 'You cannot block your own account'
                            : account.isActive
                              ? 'Block user'
                              : 'Unblock user'
                        }
                        leftIcon={
                          account.isActive ? (
                            <ShieldOff className="h-3.5 w-3.5 text-status-overdue" />
                          ) : (
                            <ShieldCheck className="h-3.5 w-3.5" />
                          )
                        }
                        onClick={() =>
                          void handleToggleStatus(account.id, !account.isActive)
                        }
                      >
                        {account.isActive ? 'Block' : 'Unblock'}
                      </Button>
                    </div>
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
