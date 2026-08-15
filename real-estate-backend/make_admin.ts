import { prisma } from './src/utils/prisma';

async function run() {
  const users = await prisma.user.findMany();
  for (const user of users) {
    await prisma.user.update({
      where: { id: user.id },
      data: { role: 'ADMIN' }
    });
  }
  console.log('Made all users admin!');
  
  const props = await prisma.property.findMany();
  console.log('Properties:', props.length);
}
run();
