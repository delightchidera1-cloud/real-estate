import { prisma } from './src/utils/prisma';

async function main() {
  const user = await prisma.user.update({
    where: { email: 'delightchidera1@gmail.com' },
    data: { role: 'SUPER_ADMIN' }
  });
  console.log('Updated user role:', user.email, user.role);
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
