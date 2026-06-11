import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { AuthUser, JwtPayload } from './auth.types';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET', 'dev-secret'),
      passReqToCallback: true,
    });
  }

  async validate(req: { headers: { authorization?: string } }, payload: JwtPayload): Promise<AuthUser> {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (token) {
      const blacklisted = await this.redis.get(`blacklist:${token}`);
      if (blacklisted) {
        throw new UnauthorizedException('Token revoked');
      }
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        teamMembers: {
          where: { teamId: payload.teamId },
          take: 1,
        },
      },
    });

    if (!user || user.teamMembers.length === 0) {
      throw new UnauthorizedException();
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      teamId: payload.teamId,
      teamRole: user.teamMembers[0].role,
    };
  }
}
