import { TeamRole } from '@prisma/client';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  teamId: string;
  teamRole: TeamRole;
}

export interface JwtPayload {
  sub: string;
  email: string;
  teamId: string;
  teamRole: TeamRole;
}
