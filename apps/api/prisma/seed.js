"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt = __importStar(require("bcrypt"));
const prisma = new client_1.PrismaClient();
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
        update: { role: client_1.TeamRole.ADMIN },
        create: { teamId: team.id, userId: admin.id, role: client_1.TeamRole.ADMIN },
    });
    await prisma.teamMember.upsert({
        where: { teamId_userId: { teamId: team.id, userId: agent.id } },
        update: { role: client_1.TeamRole.AGENT },
        create: { teamId: team.id, userId: agent.id, role: client_1.TeamRole.AGENT },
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
//# sourceMappingURL=seed.js.map