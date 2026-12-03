import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Building2, Trash2, Upload } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { Textarea } from '@/components/forms';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
  Spinner,
} from '@/components/ui';
import {
  clearBusinessError,
  fetchBusinessProfile,
  saveBusinessProfile,
} from '@/features/business/businessSlice';

const DATA_IMAGE_URL_REGEX =
  /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/;

function isValidHttpUrl(value: string, maxLength: number): boolean {
  if (value.length > maxLength) {
    return false;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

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

const businessProfileSchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(1, 'Company name is required')
    .max(150, 'Company name must be at most 150 characters'),
  logo: z
    .string()
    .trim()
    .refine((value) => {
      if (value === '') {
        return true;
      }
      if (value.startsWith('data:')) {
        return value.length <= 500_000 && DATA_IMAGE_URL_REGEX.test(value);
      }
      return isValidHttpUrl(value, 500);
    }, 'Logo must be a valid http(s) URL or PNG/JPG/WebP/SVG image'),
  email: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || z.string().email().safeParse(value).success,
      'Please enter a valid business email address'
    ),
  phone: z.string().trim().max(50, 'Phone must be at most 50 characters'),
  website: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || isValidHttpUrl(value, 500),
      'Website must be a valid http(s) URL'
    ),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, 'Select a 3-letter ISO currency code'),
  taxId: z.string().trim().max(100, 'Tax ID must be at most 100 characters'),
  address: z.string().trim().max(500, 'Address must be at most 500 characters'),
  paymentDetails: z
    .string()
    .trim()
    .max(2000, 'Payment details must be at most 2000 characters'),
});

type BusinessProfileFormValues = z.infer<typeof businessProfileSchema>;

const emptyFormDefaults: BusinessProfileFormValues = {
  companyName: '',
  logo: '',
  email: '',
  phone: '',
  website: '',
  currency: 'USD',
  taxId: '',
  address: '',
  paymentDetails: '',
};

export function BusinessProfilePage() {
  const dispatch = useAppDispatch();
  const { profile, isLoading, isSaving, error } = useAppSelector(
    (state) => state.business
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<BusinessProfileFormValues>({
    resolver: zodResolver(businessProfileSchema),
    defaultValues: emptyFormDefaults,
  });

  useEffect(() => {
    void dispatch(fetchBusinessProfile());
    return () => {
      dispatch(clearBusinessError());
    };
  }, [dispatch]);

  useEffect(() => {
    if (profile) {
      reset({
        companyName: profile.companyName,
        logo: profile.logo ?? '',
        email: profile.email ?? '',
        phone: profile.phone ?? '',
        website: profile.website ?? '',
        currency: profile.currency || 'USD',
        taxId: profile.taxId ?? '',
        address: profile.address ?? '',
        paymentDetails: profile.paymentDetails ?? '',
      });
    }
  }, [profile, reset]);

  const previewValues = watch();

  const handleLogoFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    setLogoUploadError(null);
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const allowedTypes = [
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
      'image/svg+xml',
    ];
    if (!allowedTypes.includes(file.type)) {
      setLogoUploadError('Please choose a PNG, JPG, WebP, or SVG image.');
      return;
    }

    if (file.size > 300 * 1024) {
      setLogoUploadError('Logo image must be 300 KB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setValue('logo', reader.result, { shouldValidate: true, shouldDirty: true });
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const onSubmit = async (values: BusinessProfileFormValues) => {
    setSaveSuccess(false);
    try {
      await dispatch(saveBusinessProfile(values)).unwrap();
      setSaveSuccess(true);
    } catch {
      // Error is handled in businessSlice state.
    }
  };

  if (isLoading && !profile) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-16">
          <Spinner size="lg" label="Loading business profile..." />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          to="/settings"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Settings</span>
        </Link>
        <h2 className="text-xl font-semibold text-ink-primary tracking-tight">
          Business Profile
        </h2>
        <p className="text-sm text-ink-muted">
          Customize the sender details, default currency, and payment instructions shown on your invoices.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle>Company & Billing Details</CardTitle>
            <CardDescription>
              Changes automatically apply to invoice previews and PDF exports.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {error && (
              <Alert
                variant="error"
                onDismiss={() => dispatch(clearBusinessError())}
              >
                {error}
              </Alert>
            )}
            {saveSuccess && (
              <Alert
                variant="success"
                onDismiss={() => setSaveSuccess(false)}
              >
                Business profile saved successfully.
              </Alert>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Company Name *"
                  placeholder="Clevara Studio"
                  error={errors.companyName?.message}
                  {...register('companyName')}
                />

                <Select
                  label="Default Currency *"
                  options={currencyOptions}
                  error={errors.currency?.message}
                  {...register('currency')}
                />

                <Input
                  label="Business Email"
                  type="email"
                  placeholder="billing@clevara.com"
                  error={errors.email?.message}
                  {...register('email')}
                />

                <Input
                  label="Phone"
                  type="tel"
                  placeholder="+1 555 010 2030"
                  error={errors.phone?.message}
                  {...register('phone')}
                />

                <Input
                  label="Website"
                  type="url"
                  placeholder="https://clevara.com"
                  error={errors.website?.message}
                  {...register('website')}
                />

                <Input
                  label="Tax ID / VAT (Optional)"
                  placeholder="EIN / VAT-123456"
                  error={errors.taxId?.message}
                  {...register('taxId')}
                />
              </div>

              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
                  <div className="flex-1">
                    <Input
                      label="Logo URL or Uploaded Image"
                      placeholder="https://example.com/logo.png"
                      error={errors.logo?.message ?? logoUploadError ?? undefined}
                      {...register('logo')}
                    />
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      className="hidden"
                      onChange={handleLogoFileChange}
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="md"
                      leftIcon={<Upload className="h-4 w-4" />}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Upload
                    </Button>
                    {previewValues.logo && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="md"
                        aria-label="Clear logo"
                        onClick={() =>
                          setValue('logo', '', {
                            shouldValidate: true,
                            shouldDirty: true,
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4 text-status-overdue" />
                      </Button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-ink-muted">
                  Paste an https:// logo URL or upload PNG/JPG/WebP/SVG up to 300 KB.
                </p>
              </div>

              <Input
                label="Business Address"
                placeholder="708 Lincolnway W, Osceola, Indiana 46561"
                error={errors.address?.message}
                {...register('address')}
              />

              <Textarea
                label="Payment Information"
                rows={4}
                placeholder="Bank name, IBAN / Routing number, SWIFT, or payment instructions..."
                error={errors.paymentDetails?.message}
                {...register('paymentDetails')}
              />

              <div className="flex items-center justify-end gap-3 pt-2">
                <Link to="/settings">
                  <Button type="button" variant="secondary">
                    Cancel
                  </Button>
                </Link>
                <Button type="submit" variant="primary" isLoading={isSaving}>
                  Save Business Profile
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4 shadow-preview">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Invoice Header Preview</CardTitle>
              <Badge variant="neutral">{previewValues.currency || 'USD'}</Badge>
            </div>
            <CardDescription>
              How your sender details appear on invoices
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-border-subtle pb-4">
              <div className="min-w-0">
                <p className="text-xs text-ink-muted">Billed by</p>
                <p className="mt-1 text-base font-semibold text-ink-primary break-words">
                  {previewValues.companyName.trim() || 'Your Company Name'}
                </p>
                {previewValues.address.trim() && (
                  <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                    {previewValues.address}
                  </p>
                )}
              </div>

              {previewValues.logo.trim() ? (
                <img
                  src={previewValues.logo}
                  alt="Company logo preview"
                  className="h-11 w-11 rounded-lg border border-border-subtle object-contain bg-surface-page p-1 shrink-0"
                />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand text-white">
                  <Building2 className="h-5 w-5" />
                </div>
              )}
            </div>

            <div className="space-y-1.5 text-xs text-ink-secondary">
              <p>
                <span className="text-ink-muted">Email: </span>
                {previewValues.email.trim() || 'billing@company.com'}
              </p>
              {previewValues.phone.trim() && (
                <p>
                  <span className="text-ink-muted">Phone: </span>
                  {previewValues.phone}
                </p>
              )}
              {previewValues.website.trim() && (
                <p className="truncate">
                  <span className="text-ink-muted">Web: </span>
                  {previewValues.website}
                </p>
              )}
              {previewValues.taxId.trim() && (
                <p>
                  <span className="text-ink-muted">Tax ID: </span>
                  {previewValues.taxId}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-border-subtle bg-surface-subtle p-3.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                Payment Details
              </p>
              <p className="mt-1 whitespace-pre-line text-xs text-ink-secondary leading-relaxed">
                {previewValues.paymentDetails.trim() ||
                  'Add bank transfer or payment instructions to display them here.'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
