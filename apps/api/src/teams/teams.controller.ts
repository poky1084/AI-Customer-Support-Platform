import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { TeamRole } from '@prisma/client';
import { AdminGuard } from '../auth/admin.guard';
import { AuthUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AcceptInviteDto } from './dto/accept-invite.dto';
import { InviteMemberDto } from './dto/invite-member.dto';
import { TeamsService } from './teams.service';

@Controller('teams')
@UseGuards(JwtAuthGuard)
export class TeamsController {
  constructor(private readonly teamsService: TeamsService) {}

  @Get('current')
  getTeam(@CurrentUser() user: AuthUser) {
    return this.teamsService.getTeam(user);
  }

  @Patch('current')
  @UseGuards(AdminGuard)
  updateTeam(@CurrentUser() user: AuthUser, @Body('name') name: string) {
    return this.teamsService.updateTeam(user, name);
  }

  @Post('invites')
  @UseGuards(AdminGuard)
  inviteMember(@CurrentUser() user: AuthUser, @Body() dto: InviteMemberDto) {
    return this.teamsService.inviteMember(user, dto);
  }

  @Get('invites')
  @UseGuards(AdminGuard)
  getInvites(@CurrentUser() user: AuthUser) {
    return this.teamsService.getInvites(user);
  }

  @Post('invites/accept')
  acceptInvite(@CurrentUser() user: AuthUser, @Body() dto: AcceptInviteDto) {
    return this.teamsService.acceptInvite(user, dto.token);
  }

  @Delete('members/:memberId')
  @UseGuards(AdminGuard)
  removeMember(@CurrentUser() user: AuthUser, @Param('memberId') memberId: string) {
    return this.teamsService.removeMember(user, memberId);
  }

  @Patch('members/:memberId/role')
  @UseGuards(AdminGuard)
  updateMemberRole(
    @CurrentUser() user: AuthUser,
    @Param('memberId') memberId: string,
    @Body('role') role: TeamRole,
  ) {
    return this.teamsService.updateMemberRole(user, memberId, role);
  }
}
