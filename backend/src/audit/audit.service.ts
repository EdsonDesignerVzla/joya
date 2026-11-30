import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';

export interface AuditEntryInput {
  userId?: string;
  action: string;
  entity: string;
  entityId?: string;
  previousValues?: unknown;
  newValues?: unknown;
  reason?: string;
  ipAddress?: string;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(entry: AuditEntryInput) {
    return this.prisma.auditLog.create({
      data: {
        userId: entry.userId ?? null,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId ?? null,
        previousValues: (entry.previousValues as Prisma.InputJsonValue) ?? Prisma.JsonNull,
        newValues: (entry.newValues as Prisma.InputJsonValue) ?? Prisma.JsonNull,
        reason: entry.reason ?? null,
        ipAddress: entry.ipAddress ?? null,
      },
    });
  }

  async findAll(filters: { entity?: string; userId?: string; action?: string; limit?: number }) {
    return this.prisma.auditLog.findMany({
      where: {
        ...(filters.entity ? { entity: filters.entity } : {}),
        ...(filters.userId ? { userId: filters.userId } : {}),
        ...(filters.action ? { action: filters.action } : {}),
      },
      include: {
        user: { select: { id: true, username: true, fullName: true, role: { select: { code: true, name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: filters.limit ?? 100,
    });
  }
}
