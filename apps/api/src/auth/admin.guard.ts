import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { TeamRole } from '@prisma/client';
import { AuthUser } from './auth.types';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user: AuthUser }>();
    if (request.user?.teamRole !== TeamRole.ADMIN) {
      throw new ForbiddenException('Admin access required');
    }
    return true;
  }
}
