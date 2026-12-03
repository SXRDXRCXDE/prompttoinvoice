import 'dotenv/config';
import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const userPasswordHash = await bcrypt.hash('User123456!', 10);
  const adminPasswordHash = await bcrypt.hash('Admin123456!', 10);

  const demoUser = await prisma.user.upsert({
    where: { email: 'user@prompttoinvoice.dev' },
    update: {
      name: 'Demo User',
      passwordHash: userPasswordHash,
      role: Role.USER,
      isActive: true,
    },
    create: {
      name: 'Demo User',
      email: 'user@prompttoinvoice.dev',
      passwordHash: userPasswordHash,
      role: Role.USER,
      isActive: true,
    },
  });

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@prompttoinvoice.dev' },
    update: {
      name: 'Platform Admin',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      isActive: true,
    },
    create: {
      name: 'Platform Admin',
      email: 'admin@prompttoinvoice.dev',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      isActive: true,
    },
  });

  console.log('Seeded accounts:', [
    { email: demoUser.email, role: demoUser.role, isActive: demoUser.isActive },
    { email: adminUser.email, role: adminUser.role, isActive: adminUser.isActive },
  ]);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
