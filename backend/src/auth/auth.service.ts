import { ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly auditService: AuditService,
  ) {}

  async login(
    username: string,
    password: string,
    userAgent?: string,
    ipAddress?: string,
    isMobileFlag?: boolean,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { username: username.trim().toLowerCase() },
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
      throw new UnauthorizedException('Credenciales inválidas o usuario inactivo');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Credenciales inválidas o usuario inactivo');
    }

    const isMobileDevice =
      Boolean(isMobileFlag) ||
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent || '');

    if (isMobileDevice && !user.allowMobileAccess) {
      throw new ForbiddenException(
        'El acceso desde celular está deshabilitado para este usuario. Contacte al Administrador.',
      );
    }

    // Single active session per user enforcement
    const activeSession = await this.prisma.userSession.findFirst({
      where: {
        userId: user.id,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
    });
    if (activeSession) {
      throw new ConflictException(
        'Este usuario ya tiene una sesión abierta en otro dispositivo. Cierre sesión primero o solicite al Administrador cerrarla.',
      );
    }

    const permSet = new Set<string>(user.role.rolePermissions.map((rp) => rp.permission.code));
    for (const up of user.userPermissions) {
      if (up.granted) permSet.add(up.permission.code);
      else permSet.delete(up.permission.code);
    }

    const payload = { sub: user.id, username: user.username, roleCode: user.role.code };
    const accessToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_SECRET || 'joya_colonial_jwt_secret_2026_innova_group_ca',
      expiresIn: '8h',
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_REFRESH_SECRET || 'joya_colonial_refresh_secret_2026_innova_group_ca',
      expiresIn: '7d',
    });

    const refreshTokenHash = await bcrypt.hash(refreshToken, 8);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const session = await this.prisma.userSession.create({
      data: {
        userId: user.id,
        refreshTokenHash,
        userAgent: userAgent ?? null,
        ipAddress: ipAddress ?? null,
        expiresAt,
      },
    });

    await this.auditService.log({
      userId: user.id,
      action: 'LOGIN',
      entity: 'users',
      entityId: user.id,
      ipAddress,
    });

    return {
      accessToken,
      refreshToken,
      sessionId: session.id,
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        roleCode: user.role.code,
        roleName: user.role.name,
        allowMobileAccess: user.allowMobileAccess,
        departmentCode: user.department.code,
        departmentName: user.department.name,
        permissions: Array.from(permSet),
      },
    };
  }

  async refresh(sessionId: string, refreshToken: string) {
    const session = await this.prisma.userSession.findUnique({
      where: { id: sessionId },
      include: { user: { include: { role: true, department: true } } },
    });

    if (!session || session.revokedAt || session.expiresAt < new Date() || !session.user.isActive) {
      throw new UnauthorizedException('Sesión expirada o revocada');
    }

    const valid = await bcrypt.compare(refreshToken, session.refreshTokenHash);
    if (!valid) {
      throw new UnauthorizedException('Token de refresco inválido');
    }

    const payload = {
      sub: session.user.id,
      username: session.user.username,
      roleCode: session.user.role.code,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_SECRET || 'joya_colonial_jwt_secret_2026_innova_group_ca',
      expiresIn: '8h',
    });

    return { accessToken };
  }

  async logout(sessionId?: string, userId?: string) {
    if (sessionId) {
      await this.prisma.userSession.updateMany({
        where: { id: sessionId },
        data: { revokedAt: new Date() },
      });
    }
    if (userId) {
      await this.auditService.log({
        userId,
        action: 'LOGOUT',
        entity: 'users',
        entityId: userId,
      });
    }
    return { ok: true };
  }
}
