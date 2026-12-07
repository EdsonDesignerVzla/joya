import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async findAll() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        fullName: true,
        phone: true,
        isActive: true,
        allowMobileAccess: true,
        departmentId: true,
        department: true,
        roleId: true,
        role: true,
        userPermissions: { include: { permission: true } },
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findSellers() {
    return this.prisma.user.findMany({
      where: { isActive: true, role: { code: { in: ['VENDEDOR', 'SUPERVISOR'] } } },
      select: { id: true, username: true, fullName: true, role: { select: { code: true, name: true } } },
      orderBy: { fullName: 'asc' },
    });
  }

  async listMeta() {
    const [departments, roles, permissions] = await Promise.all([
      this.prisma.department.findMany({ orderBy: { name: 'asc' } }),
      this.prisma.role.findMany({
        include: { department: true, rolePermissions: { include: { permission: true } } },
        orderBy: { name: 'asc' },
      }),
      this.prisma.permission.findMany({ orderBy: [{ module: 'asc' }, { code: 'asc' }] }),
    ]);
    return { departments, roles, permissions };
  }

  async create(
    dto: {
      username: string;
      email?: string;
      password: string;
      fullName: string;
      phone?: string;
      departmentId: string;
      roleId: string;
      allowMobileAccess?: boolean;
    },
    actorId: string,
  ) {
    const existing = await this.prisma.user.findUnique({
      where: { username: dto.username.trim().toLowerCase() },
    });
    if (existing) throw new BadRequestException('El nombre de usuario ya existe');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        username: dto.username.trim().toLowerCase(),
        email: dto.email?.trim() || null,
        passwordHash,
        fullName: dto.fullName.trim(),
        phone: dto.phone?.trim() || null,
        departmentId: dto.departmentId,
        roleId: dto.roleId,
        isActive: true,
        allowMobileAccess: dto.allowMobileAccess ?? true,
      },
      include: { department: true, role: true },
    });

    await this.audit.log({
      userId: actorId,
      action: 'CREATE_USER',
      entity: 'users',
      entityId: user.id,
      newValues: { username: user.username, fullName: user.fullName, roleId: user.roleId },
    });

    const { passwordHash: _, ...safe } = user;
    return safe;
  }

  async update(
    id: string,
    dto: {
      username?: string;
      fullName?: string;
      email?: string;
      phone?: string;
      departmentId?: string;
      roleId?: string;
      isActive?: boolean;
      allowMobileAccess?: boolean;
    },
    actorId: string,
  ) {
    const prev = await this.prisma.user.findUnique({ where: { id } });
    if (!prev) throw new NotFoundException('Usuario no encontrado');

    let nextUsername: string | undefined;
    if (dto.username !== undefined) {
      const normalized = dto.username.trim().toLowerCase();
      if (!normalized) throw new BadRequestException('El nombre de usuario no puede estar vacío');
      if (normalized !== prev.username) {
        const dup = await this.prisma.user.findUnique({ where: { username: normalized } });
        if (dup) throw new BadRequestException('El nombre de usuario ya está en uso');
      }
      nextUsername = normalized;
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        ...(nextUsername !== undefined ? { username: nextUsername } : {}),
        ...(dto.fullName !== undefined ? { fullName: dto.fullName.trim() } : {}),
        ...(dto.email !== undefined ? { email: dto.email?.trim() || null } : {}),
        ...(dto.allowMobileAccess !== undefined ? { allowMobileAccess: Boolean(dto.allowMobileAccess) } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone?.trim() || null } : {}),
        ...(dto.departmentId !== undefined ? { departmentId: dto.departmentId } : {}),
        ...(dto.roleId !== undefined ? { roleId: dto.roleId } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
      include: { department: true, role: true },
    });

    await this.audit.log({
      userId: actorId,
      action: 'UPDATE_USER',
      entity: 'users',
      entityId: id,
      previousValues: { fullName: prev.fullName, roleId: prev.roleId, isActive: prev.isActive },
      newValues: { fullName: updated.fullName, roleId: updated.roleId, isActive: updated.isActive },
    });

    const { passwordHash: _, ...safe } = updated;
    return safe;
  }

  async resetPassword(id: string, newPassword: string, actorId: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Usuario no encontrado');

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({ where: { id }, data: { passwordHash } });
    await this.prisma.userSession.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    await this.audit.log({
      userId: actorId,
      action: 'RESET_PASSWORD',
      entity: 'users',
      entityId: id,
      reason: 'Restablecimiento administrativo de contraseña',
    });

    return { ok: true };
  }

  async setUserPermissions(
    id: string,
    overrides: Array<{ permissionId: string; granted: boolean }>,
    actorId: string,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Usuario no encontrado');

    await this.prisma.userPermission.deleteMany({ where: { userId: id } });
    if (overrides.length > 0) {
      await this.prisma.userPermission.createMany({
        data: overrides.map((o) => ({
          userId: id,
          permissionId: o.permissionId,
          granted: o.granted,
        })),
      });
    }

    await this.audit.log({
      userId: actorId,
      action: 'UPDATE_USER_PERMISSIONS',
      entity: 'user_permissions',
      entityId: id,
      newValues: overrides,
    });

    return { ok: true };
  }

  async listSessions() {
    return this.prisma.userSession.findMany({
      include: {
        user: { select: { id: true, username: true, fullName: true, role: { select: { name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async revokeSession(sessionId: string, actorId: string) {
    await this.prisma.userSession.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    });
    await this.audit.log({
      userId: actorId,
      action: 'REVOKE_SESSION',
      entity: 'user_sessions',
      entityId: sessionId,
    });
    return { ok: true };
  }

  async deleteUser(id: string, actorId: string) {
    if (id === actorId) {
      throw new BadRequestException('No puede eliminar su propio usuario en sesión');
    }
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Usuario no encontrado');

    try {
      await this.prisma.user.delete({ where: { id } });
    } catch {
      throw new BadRequestException(
        'Este usuario posee operaciones históricas registradas (notas, pagos o movimientos). Desactívelo en lugar de eliminarlo.',
      );
    }

    await this.audit.log({
      userId: actorId,
      action: 'DELETE_USER',
      entity: 'users',
      entityId: id,
      previousValues: { username: user.username, fullName: user.fullName },
      reason: 'Eliminación administrativa de usuario',
    });

    return { ok: true };
  }
}
