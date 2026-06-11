import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TeamRole } from '@prisma/client';
import { AuthUser } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import { InviteMemberDto } from './dto/invite-member.dto';

@Injectable()
export class TeamsService {
  constructor(private readonly prisma: PrismaService) {}

  async getTeam(user: AuthUser) {
    const team = await this.prisma.team.findUnique({
      where: { id: user.teamId },
      include: {
        members: {
          include: {
            user: { select: { id: true, email: true, name: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
        _count: { select: { members: true, documents: true, tickets: true } },
      },
    });
    if (!team) throw new NotFoundException('Team not found');
    return team;
  }

  async updateTeam(user: AuthUser, name: string) {
    if (user.teamRole !== TeamRole.ADMIN) {
      throw new ForbiddenException('Admin access required');
    }
    return this.prisma.team.update({
      where: { id: user.teamId },
      data: { name },
    });
  }

  async inviteMember(user: AuthUser, dto: InviteMemberDto) {
    if (user.teamRole !== TeamRole.ADMIN) {
      throw new ForbiddenException('Admin access required');
    }

    const existingMember = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: {
        teamMembers: { where: { teamId: user.teamId } },
      },
    });

    if (existingMember?.teamMembers.length) {
      throw new ConflictException('User is already a team member');
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    const invite = await this.prisma.teamInvite.create({
      data: {
        teamId: user.teamId,
        email: dto.email.toLowerCase(),
        role: dto.role,
        expiresAt,
      },
      include: { team: { select: { name: true } } },
    });

    return {
      ...invite,
      inviteUrl: `/invite/${invite.token}`,
    };
  }

  async getInvites(user: AuthUser) {
    if (user.teamRole !== TeamRole.ADMIN) {
      throw new ForbiddenException('Admin access required');
    }
    return this.prisma.teamInvite.findMany({
      where: { teamId: user.teamId, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async acceptInvite(user: AuthUser, token: string) {
    const invite = await this.prisma.teamInvite.findUnique({
      where: { token },
    });

    if (!invite || invite.expiresAt < new Date()) {
      throw new NotFoundException('Invite not found or expired');
    }

    if (invite.email !== user.email) {
      throw new ForbiddenException('Invite email does not match your account');
    }

    const existing = await this.prisma.teamMember.findUnique({
      where: {
        teamId_userId: { teamId: invite.teamId, userId: user.id },
      },
    });

    if (existing) {
      throw new ConflictException('Already a member of this team');
    }

    await this.prisma.$transaction([
      this.prisma.teamMember.create({
        data: {
          teamId: invite.teamId,
          userId: user.id,
          role: invite.role,
        },
      }),
      this.prisma.teamInvite.delete({ where: { id: invite.id } }),
    ]);

    return { message: 'Invite accepted', teamId: invite.teamId };
  }

  async removeMember(user: AuthUser, memberId: string) {
    if (user.teamRole !== TeamRole.ADMIN) {
      throw new ForbiddenException('Admin access required');
    }

    const member = await this.prisma.teamMember.findFirst({
      where: { id: memberId, teamId: user.teamId },
    });

    if (!member) throw new NotFoundException('Member not found');
    if (member.userId === user.id) {
      throw new ForbiddenException('Cannot remove yourself');
    }

    await this.prisma.teamMember.delete({ where: { id: memberId } });
    return { message: 'Member removed' };
  }

  async updateMemberRole(user: AuthUser, memberId: string, role: TeamRole) {
    if (user.teamRole !== TeamRole.ADMIN) {
      throw new ForbiddenException('Admin access required');
    }

    const member = await this.prisma.teamMember.findFirst({
      where: { id: memberId, teamId: user.teamId },
    });

    if (!member) throw new NotFoundException('Member not found');

    return this.prisma.teamMember.update({
      where: { id: memberId },
      data: { role },
      include: {
        user: { select: { id: true, email: true, name: true } },
      },
    });
  }
}
