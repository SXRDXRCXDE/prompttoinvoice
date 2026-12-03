import { useEffect, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button, Input } from '@/components/ui';
import type { ClientFormPayload } from '@/features/clients/clientsSlice';
import { Textarea } from './Textarea';

const clientFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Client name is required')
    .max(150, 'Client name must be at most 150 characters'),
  email: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || z.string().email().safeParse(value).success,
      'Please enter a valid email address'
    ),
  phone: z.string().trim().max(50, 'Phone must be at most 50 characters'),
  country: z.string().trim().max(100, 'Country must be at most 100 characters'),
  address: z.string().trim().max(500, 'Address must be at most 500 characters'),
  notes: z.string().trim().max(2000, 'Notes must be at most 2000 characters'),
});

export type ClientFormValues = z.infer<typeof clientFormSchema>;

export interface ClientFormProps {
  defaultValues?: Partial<ClientFormValues>;
  onSubmit: (values: ClientFormPayload) => Promise<void> | void;
  isSubmitting?: boolean;
  submitLabel?: string;
  secondaryAction?: ReactNode;
}

const emptyDefaults: ClientFormValues = {
  name: '',
  email: '',
  phone: '',
  country: '',
  address: '',
  notes: '',
};

export function ClientForm({
  defaultValues,
  onSubmit,
  isSubmitting = false,
  submitLabel = 'Save Client',
  secondaryAction,
}: ClientFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ClientFormValues>({
    resolver: zodResolver(clientFormSchema),
    defaultValues: {
      ...emptyDefaults,
      ...defaultValues,
    },
  });

  useEffect(() => {
    reset({
      ...emptyDefaults,
      ...defaultValues,
    });
  }, [defaultValues, reset]);

  const handleFormSubmit = (values: ClientFormValues) => {
    return onSubmit({
      name: values.name,
      email: values.email,
      phone: values.phone,
      country: values.country,
      address: values.address,
      notes: values.notes,
    });
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4" noValidate>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Client Name *"
          placeholder="Mazo Studio"
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Email"
          type="email"
          placeholder="contact@mazo.com"
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="Phone"
          type="tel"
          placeholder="+1 555 014 8800"
          error={errors.phone?.message}
          {...register('phone')}
        />

        <Input
          label="Country"
          placeholder="United States"
          error={errors.country?.message}
          {...register('country')}
        />
      </div>

      <Input
        label="Address"
        placeholder="2466 Jacksboro Hwy, Fort Worth, Texas 76114"
        error={errors.address?.message}
        {...register('address')}
      />

      <Textarea
        label="Notes"
        rows={3}
        placeholder="Preferred billing cycle, VAT notes, or internal context..."
        error={errors.notes?.message}
        {...register('notes')}
      />

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
        {secondaryAction}
        <Button type="submit" variant="primary" isLoading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
