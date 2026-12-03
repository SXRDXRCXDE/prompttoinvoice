import type { BusinessProfile } from '@prisma/client';
import prisma from '../lib/prisma';
import type { UpsertBusinessProfileInput } from '../validators/businessValidator';

export async function getBusinessProfile(userId: string): Promise<BusinessProfile | null> {
  return prisma.businessProfile.findUnique({
    where: { userId },
  });
}

export async function upsertBusinessProfile(
  userId: string,
  input: UpsertBusinessProfileInput
): Promise<BusinessProfile> {
  const data = {
    companyName: input.companyName,
    logo: input.logo,
    address: input.address,
    email: input.email,
    phone: input.phone,
    website: input.website,
    currency: input.currency,
    taxId: input.taxId,
    paymentDetails: input.paymentDetails,
  };

  return prisma.businessProfile.upsert({
    where: { userId },
    create: {
      userId,
      ...data,
    },
    update: data,
  });
}
