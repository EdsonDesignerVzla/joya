import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AuthUser } from '../decorators/current-user.decorator.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'joya_colonial_jwt_secret_2026_innova_group_ca',
    });
  }

  async validate(payload: { sub: string }): Promise<AuthUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        department: true,
        role: {
          include: {
            rolePermissions: { include: { permission: true } },
          },
        },
        userPermissions: { include: { permission: true } },
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Usuario inactivo o no encontrado');
    }

    const permSet = new Set<string>(user.role.rolePermissions.map((rp) => rp.permission.code));
    for (const up of user.userPermissions) {
      if (up.granted) permSet.add(up.permission.code);
      else permSet.delete(up.permission.code);
    }

    return {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      roleCode: user.role.code,
      roleName: user.role.name,
      departmentCode: user.department.code,
      departmentName: user.department.name,
      permissions: Array.from(permSet),
    };
  }
}
