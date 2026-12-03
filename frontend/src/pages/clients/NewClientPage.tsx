import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { ClientForm } from '@/components/forms';
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui';
import {
  clearClientsError,
  createClient,
  type ClientFormPayload,
} from '@/features/clients/clientsSlice';

export function NewClientPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { isSubmitting, error } = useAppSelector((state) => state.clients);

  useEffect(() => {
    return () => {
      dispatch(clearClientsError());
    };
  }, [dispatch]);

  const handleSubmit = async (values: ClientFormPayload) => {
    try {
      const created = await dispatch(createClient(values)).unwrap();
      navigate(`/clients/${created.id}`, { replace: true });
    } catch {
      // Error is handled in clientsSlice state.
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to="/clients"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Clients</span>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add New Client</CardTitle>
          <CardDescription>
            Save your client&apos;s billing details for quick reuse across invoices.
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

          <ClientForm
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting}
            submitLabel="Create Client"
            secondaryAction={
              <Link to="/clients">
                <Button variant="secondary" type="button">
                  Cancel
                </Button>
              </Link>
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
