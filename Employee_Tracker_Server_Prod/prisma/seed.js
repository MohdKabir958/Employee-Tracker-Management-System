import prisma from '../utils/prismaClient.js';

async function main() {
  const departments = [{ name: 'Administration' }, { name: 'Development' }];

  for (const dep of departments) {
    await prisma.department.upsert({
      where: { name: dep.name },
      update: {},
      create: dep,
    });
  }

  console.log('Departments seeded!');
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
