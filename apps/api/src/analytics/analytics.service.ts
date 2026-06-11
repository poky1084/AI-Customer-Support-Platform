import { Injectable } from '@nestjs/common';
import { TicketStatus } from '@prisma/client';
import { AuthUser } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboard(user: AuthUser) {
    const teamId = user.teamId;

    const [
      conversationCount,
      ticketCount,
      documentCount,
      memberCount,
      ticketsByStatus,
      messagesLast7Days,
      recentTickets,
    ] = await Promise.all([
      this.prisma.conversation.count({ where: { teamId } }),
      this.prisma.ticket.count({ where: { teamId } }),
      this.prisma.document.count({ where: { teamId } }),
      this.prisma.teamMember.count({ where: { teamId } }),
      this.prisma.ticket.groupBy({
        by: ['status'],
        where: { teamId },
        _count: { status: true },
      }),
      this.getMessagesPerDay(teamId),
      this.prisma.ticket.findMany({
        where: { teamId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          createdBy: { select: { name: true } },
          assignee: { select: { name: true } },
        },
      }),
    ]);

    const ticketStatusMap = Object.values(TicketStatus).reduce(
      (acc, status) => {
        acc[status] = 0;
        return acc;
      },
      {} as Record<TicketStatus, number>,
    );

    for (const row of ticketsByStatus) {
      ticketStatusMap[row.status] = row._count.status;
    }

    return {
      summary: {
        conversations: conversationCount,
        tickets: ticketCount,
        documents: documentCount,
        members: memberCount,
      },
      ticketsByStatus: ticketStatusMap,
      messagesLast7Days,
      recentTickets,
    };
  }

  private async getMessagesPerDay(teamId: string) {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const rows = await this.prisma.$queryRawUnsafe<
      Array<{ date: string; count: bigint }>
    >(
      `
      SELECT DATE(m.created_at) AS date, COUNT(*)::bigint AS count
      FROM messages m
      JOIN conversations c ON c.id = m.conversation_id
      WHERE c.team_id = $1::uuid
        AND m.created_at >= $2
      GROUP BY DATE(m.created_at)
      ORDER BY date ASC
      `,
      teamId,
      sevenDaysAgo,
    );

    const result: Array<{ date: string; count: number }> = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo);
      d.setDate(d.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      const found = rows.find(
        (r) => new Date(r.date).toISOString().split('T')[0] === dateStr,
      );
      result.push({ date: dateStr, count: found ? Number(found.count) : 0 });
    }

    return result;
  }
}
