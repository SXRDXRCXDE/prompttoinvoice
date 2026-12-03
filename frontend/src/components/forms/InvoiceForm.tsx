import { useEffect, useMemo } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FileText, Plus, Send, Trash2 } from 'lucide-react';
import { Textarea } from '@/components/forms/Textarea';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from '@/components/ui';
import type { InvoiceFormPayload } from '@/features/invoices/invoicesSlice';
import type {
  BusinessProfile,
  Client,
  GeneratedInvoiceDraft,
  InvoiceStatus,
} from '@/types';
import {
  formatCurrency,
  formatDate,
  getInvoiceStatusMeta,
} from '@/utils/formatters';

const currencyOptions = [
  { value: 'USD', label: 'USD — US Dollar' },
  { value: 'EUR', label: 'EUR — Euro' },
  { value: 'GBP', label: 'GBP — British Pound' },
  { value: 'CAD', label: 'CAD — Canadian Dollar' },
  { value: 'AUD', label: 'AUD — Australian Dollar' },
  { value: 'CHF', label: 'CHF — Swiss Franc' },
  { value: 'JPY', label: 'JPY — Japanese Yen' },
  { value: 'AED', label: 'AED — UAE Dirham' },
  { value: 'UZS', label: 'UZS — Uzbekistani Som' },
  { value: 'KZT', label: 'KZT — Kazakhstani Tenge' },
  { value: 'RUB', label: 'RUB — Russian Ruble' },
];

const statusOptions = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'SENT', label: 'Sent' },
  { value: 'PAID', label: 'Paid' },
  { value: 'OVERDUE', label: 'Overdue' },
];

const invoiceItemSchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, 'Item description is required')
    .max(300, 'Max 300 characters'),
  quantity: z
    .string()
    .trim()
    .refine((value) => {
      const n = Number(value);
      return value !== '' && Number.isFinite(n) && n > 0;
    }, 'Must be > 0'),
  unitPrice: z
    .string()
    .trim()
    .refine((value) => {
      const n = Number(value);
      return value !== '' && Number.isFinite(n) && n >= 0;
    }, 'Must be >= 0'),
});

const invoiceFormSchema = z.object({
  clientId: z.string().min(1, 'Please select a client'),
  invoiceNumber: z
    .string()
    .trim()
    .max(50, 'Invoice number must be at most 50 characters'),
  title: z
    .string()
    .trim()
    .min(1, 'Invoice title is required')
    .max(200, 'Invoice title must be at most 200 characters'),
  status: z.enum(['DRAFT', 'SENT', 'PAID', 'OVERDUE']),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, 'Select a 3-letter currency code'),
  issueDate: z.string().trim(),
  dueDate: z.string().trim(),
  taxRate: z
    .string()
    .trim()
    .refine((value) => {
      if (value === '') {
        return true;
      }
      const n = Number(value);
      return Number.isFinite(n) && n >= 0 && n <= 100;
    }, 'Tax rate must be between 0 and 100'),
  paymentTerms: z.string().trim().max(500, 'Max 500 characters'),
  description: z.string().trim().max(2000, 'Max 2000 characters'),
  notes: z.string().trim().max(2000, 'Max 2000 characters'),
  items: z.array(invoiceItemSchema).min(1, 'Add at least one line item'),
});

export type InvoiceFormValues = z.infer<typeof invoiceFormSchema>;

export interface AppliedAiDraftState {
  draft: GeneratedInvoiceDraft;
  version: number;
}

export interface InvoiceFormProps {
  mode: 'create' | 'edit';
  clients: Client[];
  businessProfile: BusinessProfile | null;
  initialValues?: Partial<InvoiceFormValues>;
  appliedAiDraft?: AppliedAiDraftState | null;
  isSubmitting: boolean;
  onSubmit: (payload: InvoiceFormPayload) => Promise<void> | void;
  cancelTo: string;
}

function getTodayUtcDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function roundCents(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function buildDefaultValues(
  businessCurrency: string,
  initialValues?: Partial<InvoiceFormValues>
): InvoiceFormValues {
  return {
    clientId: initialValues?.clientId ?? '',
    invoiceNumber: initialValues?.invoiceNumber ?? '',
    title: initialValues?.title ?? '',
    status: initialValues?.status ?? 'DRAFT',
    currency: initialValues?.currency ?? businessCurrency,
    issueDate: initialValues?.issueDate ?? getTodayUtcDate(),
    dueDate: initialValues?.dueDate ?? '',
    taxRate: initialValues?.taxRate ?? '',
    paymentTerms: initialValues?.paymentTerms ?? '',
    description: initialValues?.description ?? '',
    notes: initialValues?.notes ?? '',
    items:
      initialValues?.items && initialValues.items.length > 0
        ? initialValues.items
        : [{ description: '', quantity: '1', unitPrice: '0' }],
  };
}

export function InvoiceForm({
  mode,
  clients,
  businessProfile,
  initialValues,
  appliedAiDraft,
  isSubmitting,
  onSubmit,
  cancelTo,
}: InvoiceFormProps) {
  const defaultCurrency = businessProfile?.currency || 'USD';

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, dirtyFields },
  } = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: buildDefaultValues(defaultCurrency, initialValues),
  });

  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: 'items',
  });

  useEffect(() => {
    if (mode === 'edit' && initialValues) {
      reset(buildDefaultValues(defaultCurrency, initialValues));
    }
  }, [mode, initialValues, defaultCurrency, reset]);

  useEffect(() => {
    if (
      mode === 'create' &&
      initialValues?.clientId &&
      !dirtyFields.clientId
    ) {
      setValue('clientId', initialValues.clientId);
    }
  }, [mode, initialValues?.clientId, dirtyFields.clientId, setValue]);

  useEffect(() => {
    if (
      mode === 'create' &&
      businessProfile?.currency &&
      !dirtyFields.currency &&
      !appliedAiDraft?.draft.currency
    ) {
      setValue('currency', businessProfile.currency);
    }
  }, [
    mode,
    businessProfile?.currency,
    dirtyFields.currency,
    appliedAiDraft?.draft.currency,
    setValue,
  ]);

  useEffect(() => {
    if (!appliedAiDraft) {
      return;
    }

    const { draft } = appliedAiDraft;
    setValue('title', draft.title, { shouldValidate: true, shouldDirty: true });
    setValue('description', draft.description ?? '', { shouldDirty: true });
    setValue('currency', draft.currency ?? defaultCurrency, {
      shouldValidate: true,
      shouldDirty: Boolean(draft.currency),
    });
    setValue('dueDate', draft.dueDate ?? '', { shouldDirty: true });
    setValue('paymentTerms', draft.paymentTerms ?? '', { shouldDirty: true });
    setValue('notes', draft.notes ?? '', { shouldDirty: true });
    setValue(
      'taxRate',
      draft.taxRate !== null ? String(Number(draft.taxRate)) : '',
      { shouldValidate: true, shouldDirty: true }
    );

    replace(
      draft.items.map((item) => ({
        description: item.description,
        quantity: String(Number(item.quantity)),
        unitPrice: String(Number(item.unitPrice)),
      }))
    );
  }, [appliedAiDraft, defaultCurrency, replace, setValue]);

  const watched = watch();

  const availableCurrencyOptions = useMemo(() => {
    const activeCurrency = watched.currency?.trim().toUpperCase();
    if (
      activeCurrency &&
      /^[A-Z]{3}$/.test(activeCurrency) &&
      !currencyOptions.some((opt) => opt.value === activeCurrency)
    ) {
      return [
        ...currencyOptions,
        { value: activeCurrency, label: `${activeCurrency} — Custom Currency` },
      ];
    }
    return currencyOptions;
  }, [watched.currency]);

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === watched.clientId) ?? null,
    [clients, watched.clientId]
  );

  const previewCalculations = useMemo(() => {
    const calculatedItems = (watched.items ?? []).map((item) => {
      const qty = Number(item.quantity);
      const price = Number(item.unitPrice);
      const safeQty = Number.isFinite(qty) && qty > 0 ? qty : 0;
      const safePrice = Number.isFinite(price) && price >= 0 ? price : 0;
      const amount = roundCents(safeQty * safePrice);
      return {
        description: item.description,
        quantity: safeQty,
        unitPrice: safePrice,
        amount,
      };
    });

    const subtotal = roundCents(
      calculatedItems.reduce((sum, item) => sum + item.amount, 0)
    );
    const parsedRate = Number(watched.taxRate);
    const hasTaxRate =
      watched.taxRate !== '' &&
      Number.isFinite(parsedRate) &&
      parsedRate >= 0 &&
      parsedRate <= 100;
    const tax = hasTaxRate ? roundCents((subtotal * parsedRate) / 100) : 0;
    const total = roundCents(subtotal + tax);

    return {
      items: calculatedItems,
      subtotal,
      taxRate: hasTaxRate ? parsedRate : null,
      tax,
      total,
    };
  }, [watched.items, watched.taxRate]);

  const clientOptions = useMemo(
    () =>
      clients.map((client) => ({
        value: client.id,
        label: client.email ? `${client.name} (${client.email})` : client.name,
      })),
    [clients]
  );

  const submitWithStatus = (
    values: InvoiceFormValues,
    overrideStatus?: InvoiceStatus
  ) => {
    const payload: InvoiceFormPayload = {
      clientId: values.clientId,
      invoiceNumber: values.invoiceNumber || undefined,
      title: values.title,
      description: values.description,
      status: overrideStatus ?? values.status,
      currency: values.currency,
      issueDate: values.issueDate || undefined,
      dueDate: values.dueDate ? values.dueDate : null,
      paymentTerms: values.paymentTerms,
      notes: values.notes,
      taxRate: values.taxRate !== '' ? Number(values.taxRate) : null,
      items: values.items.map((item) => ({
        description: item.description.trim(),
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
      })),
    };

    return onSubmit(payload);
  };

  const statusMeta = getInvoiceStatusMeta(watched.status ?? 'DRAFT');

  return (
    <form
      onSubmit={handleSubmit((values) => submitWithStatus(values))}
      noValidate
      className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
    >
      {/* Left column: Invoice Details Form */}
      <Card className="xl:col-span-7 min-w-0">
        <CardHeader>
          <CardTitle>Invoice Details</CardTitle>
          <CardDescription>
            Review line items, select a client, and adjust taxes or dates before saving.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Invoice Number"
              placeholder="Auto-generated if left blank"
              error={errors.invoiceNumber?.message}
              {...register('invoiceNumber')}
            />

            <Select
              label="Status"
              options={statusOptions}
              error={errors.status?.message}
              {...register('status')}
            />
          </div>

          <Controller
            name="clientId"
            control={control}
            render={({ field }) => (
              <Select
                label="Billed To (Client) *"
                placeholder="Select a client..."
                options={clientOptions}
                error={errors.clientId?.message}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                name={field.name}
                ref={field.ref}
              />
            )}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <Input
                label="Invoice Title *"
                placeholder="Website Redesign & Brand System"
                error={errors.title?.message}
                {...register('title')}
              />
            </div>

            <Select
              label="Currency *"
              options={availableCurrencyOptions}
              error={errors.currency?.message}
              {...register('currency')}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Issue Date"
              type="date"
              error={errors.issueDate?.message}
              {...register('issueDate')}
            />

            <Input
              label="Due Date"
              type="date"
              error={errors.dueDate?.message}
              {...register('dueDate')}
            />
          </div>

          {/* Line Items Editor */}
          <div className="rounded-xl border border-border-default bg-surface-subtle/40 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Items
              </span>
              <span className="text-xs text-ink-muted">
                {fields.length} {fields.length === 1 ? 'item' : 'items'}
              </span>
            </div>

            {errors.items?.root?.message && (
              <p className="text-xs text-status-overdue">{errors.items.root.message}</p>
            )}

            <div className="space-y-3">
              {fields.map((field, index) => {
                const lineAmount = previewCalculations.items[index]?.amount ?? 0;
                const itemErrors = errors.items?.[index];

                return (
                  <div
                    key={field.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-start rounded-xl border border-border-subtle bg-surface-page p-3"
                  >
                    <div className="sm:col-span-5">
                      <Input
                        label={index === 0 ? 'Description' : undefined}
                        placeholder="Brand Guideline"
                        error={itemErrors?.description?.message}
                        {...register(`items.${index}.description`)}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <Input
                        label={index === 0 ? 'Qty' : undefined}
                        type="number"
                        step="any"
                        min="0.01"
                        placeholder="1"
                        error={itemErrors?.quantity?.message}
                        {...register(`items.${index}.quantity`)}
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <Input
                        label={index === 0 ? 'Unit Price' : undefined}
                        type="number"
                        step="any"
                        min="0"
                        placeholder="0.00"
                        error={itemErrors?.unitPrice?.message}
                        {...register(`items.${index}.unitPrice`)}
                      />
                    </div>

                    <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-2 pt-1 sm:pt-0">
                      <div className={index === 0 ? 'sm:pt-6' : 'sm:pt-2'}>
                        <span className="text-xs font-semibold text-ink-primary tabular-nums whitespace-nowrap">
                          {formatCurrency(lineAmount, watched.currency)}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={fields.length <= 1}
                        onClick={() => remove(index)}
                        aria-label="Remove item"
                        className={`rounded-lg p-1.5 text-ink-muted hover:bg-status-overdue-bg hover:text-status-overdue transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                          index === 0 ? 'sm:mt-5' : 'sm:mt-1'
                        }`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => append({ description: '', quantity: '1', unitPrice: '0' })}
            >
              Add item
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Tax Percentage (%)"
              type="number"
              step="any"
              min="0"
              max="100"
              placeholder="e.g. 5 (optional)"
              error={errors.taxRate?.message}
              {...register('taxRate')}
            />

            <Input
              label="Payment Terms"
              placeholder="Net 14, Due on receipt..."
              error={errors.paymentTerms?.message}
              {...register('paymentTerms')}
            />
          </div>

          <Textarea
            label="Description (Optional)"
            rows={2}
            placeholder="Brief scope of work summary..."
            error={errors.description?.message}
            {...register('description')}
          />

          <Textarea
            label="Notes (Optional)"
            rows={2}
            placeholder="Thank you for your business. Please contact us with any billing questions."
            error={errors.notes?.message}
            {...register('notes')}
          />

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border-subtle pt-4">
            <Link to={cancelTo}>
              <Button type="button" variant="secondary">
                Cancel
              </Button>
            </Link>

            {mode === 'create' && (
              <Button
                type="button"
                variant="secondary"
                isLoading={isSubmitting}
                onClick={handleSubmit((values) => submitWithStatus(values, 'DRAFT'))}
              >
                Save as Draft
              </Button>
            )}

            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              leftIcon={<Send className="h-4 w-4" />}
            >
              {mode === 'create' ? 'Save Invoice' : 'Save Changes'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Right column: Live Invoice Preview (matches reference design) */}
      <div className="xl:col-span-5 min-w-0 xl:sticky xl:top-20 rounded-2xl border border-border-default bg-surface-subtle p-4 sm:p-5">
        <div className="min-w-0 rounded-xl border border-border-default bg-surface-page p-5 sm:p-6 shadow-preview space-y-5">
          <div className="flex items-start justify-between gap-4 border-b border-border-subtle pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-semibold text-ink-primary">Invoice</h3>
                <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                Invoice Number{' '}
                <span className="font-medium text-ink-secondary">
                  {watched.invoiceNumber.trim() || '#AUTO'}
                </span>
              </p>
            </div>

            {businessProfile?.logo ? (
              <img
                src={businessProfile.logo}
                alt={businessProfile.companyName}
                className="h-10 w-10 rounded-lg border border-border-subtle object-contain p-1 shrink-0"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand text-white">
                <FileText className="h-5 w-5" />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="min-w-0 [overflow-wrap:anywhere]">
              <p className="text-ink-muted">Billed by</p>
              <p className="mt-1 font-semibold text-ink-primary">
                {businessProfile?.companyName || 'Your Business'}
              </p>
              {businessProfile?.address && (
                <p className="mt-0.5 text-ink-muted leading-relaxed">
                  {businessProfile.address}
                </p>
              )}
              {businessProfile?.email && (
                <p className="mt-0.5 text-ink-muted">{businessProfile.email}</p>
              )}
            </div>

            <div className="min-w-0 [overflow-wrap:anywhere]">
              <p className="text-ink-muted">Billed to</p>
              <p className="mt-1 font-semibold text-ink-primary">
                {selectedClient?.name || 'Select a client'}
              </p>
              {selectedClient?.address && (
                <p className="mt-0.5 text-ink-muted leading-relaxed">
                  {selectedClient.address}
                </p>
              )}
              {selectedClient?.email && (
                <p className="mt-0.5 text-ink-muted">{selectedClient.email}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs border-b border-border-subtle pb-4">
            <div>
              <p className="text-ink-muted">Issued Date</p>
              <p className="mt-0.5 font-medium text-ink-primary">
                {formatDate(watched.issueDate)}
              </p>
            </div>
            <div>
              <p className="text-ink-muted">Due Date</p>
              <p className="mt-0.5 font-medium text-ink-primary">
                {formatDate(watched.dueDate)}
              </p>
            </div>
          </div>

          {watched.title.trim() && (
            <div>
              <p className="text-xs font-semibold text-ink-primary">{watched.title}</p>
              {watched.description.trim() && (
                <p className="mt-0.5 text-xs text-ink-muted">{watched.description}</p>
              )}
            </div>
          )}

          <div className="w-full overflow-x-auto rounded-lg border border-border-subtle">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border-subtle bg-surface-subtle text-ink-muted">
                <tr>
                  <th className="px-3 py-2 font-medium">Items</th>
                  <th className="px-2 py-2 font-medium text-right">Qty</th>
                  <th className="px-2 py-2 font-medium text-right">Price</th>
                  <th className="px-3 py-2 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {previewCalculations.items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2 text-ink-primary font-medium">
                      {item.description.trim() || `Item ${idx + 1}`}
                    </td>
                    <td className="px-2 py-2 text-right text-ink-secondary tabular-nums">
                      {item.quantity}
                    </td>
                    <td className="px-2 py-2 text-right text-ink-secondary tabular-nums">
                      {formatCurrency(item.unitPrice, watched.currency)}
                    </td>
                    <td className="px-3 py-2 text-right font-medium text-ink-primary tabular-nums">
                      {formatCurrency(item.amount, watched.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col items-end space-y-1.5 text-xs pt-1">
            <div className="flex w-52 justify-between text-ink-secondary">
              <span>Subtotal</span>
              <span className="tabular-nums">
                {formatCurrency(previewCalculations.subtotal, watched.currency)}
              </span>
            </div>
            <div className="flex w-52 justify-between text-ink-secondary">
              <span>
                Tax
                {previewCalculations.taxRate !== null
                  ? ` (${previewCalculations.taxRate}%)`
                  : ''}
              </span>
              <span className="tabular-nums">
                {formatCurrency(previewCalculations.tax, watched.currency)}
              </span>
            </div>
            <div className="flex w-52 justify-between border-t border-border-subtle pt-2 text-sm font-semibold text-ink-primary">
              <span>Grand Total</span>
              <span className="tabular-nums">
                {formatCurrency(previewCalculations.total, watched.currency)}
              </span>
            </div>
          </div>

          {(watched.notes.trim() || watched.paymentTerms.trim()) && (
            <div className="rounded-xl border border-border-subtle bg-surface-subtle p-3.5 text-xs space-y-1.5">
              {watched.paymentTerms.trim() && (
                <p className="text-ink-secondary">
                  <span className="font-medium text-ink-primary">Payment Terms: </span>
                  {watched.paymentTerms}
                </p>
              )}
              {watched.notes.trim() && (
                <div>
                  <p className="font-medium text-ink-primary">Notes</p>
                  <p className="mt-0.5 text-ink-muted leading-relaxed">
                    {watched.notes}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </form>
  );
}
