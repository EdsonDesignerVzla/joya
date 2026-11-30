import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: {
    userId?: string;
    targetRoleCode?: string;
    type: string;
    title: string;
    message: string;
    entityType?: string;
    entityId?: string;
  }) {
    return this.prisma.notification.create({
      data: {
        userId: input.userId ?? null,
        targetRoleCode: input.targetRoleCode ?? null,
        type: input.type,
        title: input.title,
        message: input.message,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
      },
    });
  }

  async findForUser(userId: string, roleCode: string, onlyUnread = false) {
    return this.prisma.notification.findMany({
      where: {
        OR: [{ userId }, { targetRoleCode: roleCode }],
        ...(onlyUnread ? { isRead: false } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 60,
    });
  }

  async markAsRead(id: string) {
    return this.prisma.notification.update({
      where: { id },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async markAllAsRead(userId: string, roleCode: string) {
    return this.prisma.notification.updateMany({
      where: {
        OR: [{ userId }, { targetRoleCode: roleCode }],
        isRead: false,
      },
      data: { isRead: true, readAt: new Date() },
    });
  }
}
