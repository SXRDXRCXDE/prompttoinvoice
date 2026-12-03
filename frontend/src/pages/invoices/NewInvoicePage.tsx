import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import {
  InvoiceForm,
  Textarea,
  type AppliedAiDraftState,
} from '@/components/forms';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui';
import { fetchBusinessProfile } from '@/features/business/businessSlice';
import { fetchClients } from '@/features/clients/clientsSlice';
import {
  clearAiDraft,
  clearAiError,
  clearInvoicesError,
  createInvoice,
  generateInvoiceWithAi,
  type InvoiceFormPayload,
} from '@/features/invoices/invoicesSlice';

export function NewInvoicePage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialClientId = searchParams.get('clientId') ?? '';

  const { items: clients, isLoading: isClientsLoading } = useAppSelector(
    (state) => state.clients
  );
  const businessProfile = useAppSelector((state) => state.business.profile);
  const { isSubmitting, isGeneratingAi, error, aiError } = useAppSelector(
    (state) => state.invoices
  );

  const [prompt, setPrompt] = useState('');
  const [appliedAiDraft, setAppliedAiDraft] = useState<AppliedAiDraftState | null>(
    null
  );

  useEffect(() => {
    void dispatch(fetchClients());
    void dispatch(fetchBusinessProfile());

    return () => {
      dispatch(clearInvoicesError());
      dispatch(clearAiError());
      dispatch(clearAiDraft());
    };
  }, [dispatch]);

  const initialValues = useMemo(
    () => (initialClientId ? { clientId: initialClientId } : undefined),
    [initialClientId]
  );

  const handleGenerateAi = async () => {
    if (prompt.trim().length < 10) {
      return;
    }
    try {
      const draft = await dispatch(generateInvoiceWithAi(prompt.trim())).unwrap();
      setAppliedAiDraft((prev) => ({
        draft,
        version: (prev?.version ?? 0) + 1,
      }));
    } catch {
      // Error is handled in invoicesSlice state.
    }
  };

  const handleSubmit = async (payload: InvoiceFormPayload) => {
    try {
      const created = await dispatch(createInvoice(payload)).unwrap();
      navigate(`/invoices/${created.id}`, { replace: true });
    } catch {
      // Error is handled in invoicesSlice state.
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          to="/invoices"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Invoices</span>
        </Link>
        <h2 className="text-xl font-semibold text-ink-primary tracking-tight">
          Create Invoice
        </h2>
        <p className="text-sm text-ink-muted">
          Generate a structured draft with Gemini AI or fill in the invoice details manually.
        </p>
      </div>

      {/* AI Invoice Generator Block */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <CardTitle>Generate Invoice with AI</CardTitle>
                <CardDescription>
                  Describe the services, quantities, prices, and terms in plain text
                </CardDescription>
              </div>
            </div>
            <Badge variant="brand">Gemini AI</Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {aiError && (
            <Alert
              variant="error"
              onDismiss={() => dispatch(clearAiError())}
            >
              {aiError}
            </Alert>
          )}

          {appliedAiDraft && (
            <Alert variant="success">
              AI draft applied below. Review all fields, verify totals, and select a
              client before saving.
            </Alert>
          )}

          <Textarea
            label="Invoice Prompt"
            rows={3}
            placeholder="e.g. Brand Guideline $1200, 2 Pitch Deck Designs at $500 each, SEO Marketing $250 in USD with 5% tax, due in 14 days, Net 14"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            hint="Enter at least 10 characters. Unspecified taxes, client info, and bank details are never invented."
          />

          <div className="flex items-center justify-end">
            <Button
              type="button"
              variant="primary"
              size="md"
              isLoading={isGeneratingAi}
              disabled={prompt.trim().length < 10}
              leftIcon={<Sparkles className="h-4 w-4" />}
              onClick={() => void handleGenerateAi()}
            >
              Generate with AI
            </Button>
          </div>
        </CardContent>
      </Card>

      {!isClientsLoading && clients.length === 0 && (
        <Alert variant="warning" title="No clients in your workspace">
          You need at least one client before saving an invoice.{' '}
          <Link to="/clients/new" className="font-semibold underline">
            Create a client first
          </Link>
          .
        </Alert>
      )}

      {error && (
        <Alert
          variant="error"
          title="Could not save invoice"
          onDismiss={() => dispatch(clearInvoicesError())}
        >
          {error}
        </Alert>
      )}

      <InvoiceForm
        mode="create"
        clients={clients}
        businessProfile={businessProfile}
        initialValues={initialValues}
        appliedAiDraft={appliedAiDraft}
        isSubmitting={isSubmitting}
        onSubmit={handleSubmit}
        cancelTo="/invoices"
      />
    </div>
  );
}
