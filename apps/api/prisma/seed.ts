import { PrismaClient, TeamRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@demo.com' },
    update: {},
    create: {
      email: 'admin@demo.com',
      passwordHash,
      name: 'Demo Admin',
    },
  });

  const agent = await prisma.user.upsert({
    where: { email: 'agent@demo.com' },
    update: {},
    create: {
      email: 'agent@demo.com',
      passwordHash,
      name: 'Demo Agent',
    },
  });

  const team = await prisma.team.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: { name: 'Demo Support Team' },
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      name: 'Demo Support Team',
    },
  });

  await prisma.teamMember.upsert({
    where: { teamId_userId: { teamId: team.id, userId: admin.id } },
    update: { role: TeamRole.ADMIN },
    create: { teamId: team.id, userId: admin.id, role: TeamRole.ADMIN },
  });

  await prisma.teamMember.upsert({
    where: { teamId_userId: { teamId: team.id, userId: agent.id } },
    update: { role: TeamRole.AGENT },
    create: { teamId: team.id, userId: agent.id, role: TeamRole.AGENT },
  });

  await prisma.ticket.upsert({
    where: { id: '00000000-0000-0000-0000-000000000101' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000101',
      teamId: team.id,
      createdById: admin.id,
      assigneeId: agent.id,
      title: 'Welcome to SupportAI',
      description: 'This is a demo ticket. Try updating its status from the Tickets page.',
      status: 'OPEN',
    },
  });

  console.log('Seed complete:');
  console.log('  Admin: admin@demo.com / password123');
  console.log('  Agent: agent@demo.com / password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
