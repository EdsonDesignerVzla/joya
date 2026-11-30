import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';

@Injectable()
export class PricesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async getActivePrices() {
    return this.prisma.priceList.findMany({
      where: { isActive: true },
      include: {
        product: { select: { id: true, sku: true, name: true, presentation: true, bottlesPerBox: true } },
      },
      orderBy: { product: { isInitial: 'desc' } },
    });
  }

  async getHistory(productId?: string) {
    return this.prisma.priceHistory.findMany({
      where: productId ? { productId } : {},
      include: {
        product: { select: { id: true, sku: true, name: true } },
        changedBy: { select: { id: true, fullName: true, username: true } },
      },
      orderBy: { changedAt: 'desc' },
      take: 100,
    });
  }

  async updatePrice(
    dto: {
      productId: string;
      wholesalePrice: number;
      retailPrice: number;
      reason: string;
    },
    actorId: string,
  ) {
    const wholesale = Number(dto.wholesalePrice);
    const retail = Number(dto.retailPrice);
    if (isNaN(wholesale) || isNaN(retail) || wholesale <= 0 || retail <= 0) {
      throw new BadRequestException('Los precios mayor y detal deben ser mayores a cero');
    }
    if (!dto.reason || dto.reason.trim().length < 3) {
      throw new BadRequestException('Debe indicar el motivo del cambio de precio');
    }

    const product = await this.prisma.product.findUnique({ where: { id: dto.productId } });
    if (!product) throw new NotFoundException('Producto no encontrado');

    const result = await this.prisma.$transaction(async (tx) => {
      const current = await tx.priceList.findFirst({
        where: { productId: dto.productId, isActive: true },
        orderBy: { createdAt: 'desc' },
      });

      if (current) {
        await tx.priceList.update({
          where: { id: current.id },
          data: { isActive: false },
        });
      }

      const newPrice = await tx.priceList.create({
        data: {
          productId: dto.productId,
          wholesalePrice: wholesale,
          retailPrice: retail,
          currency: 'USD',
          reason: dto.reason.trim(),
          updatedById: actorId,
          isActive: true,
        },
        include: { product: true },
      });

      await tx.priceHistory.create({
        data: {
          productId: dto.productId,
          previousWholesale: current ? current.wholesalePrice : 0,
          newWholesale: wholesale,
          previousRetail: current ? current.retailPrice : 0,
          newRetail: retail,
          currency: 'USD',
          reason: dto.reason.trim(),
          changedById: actorId,
        },
      });

      return { previous: current, newPrice };
    });

    await this.audit.log({
      userId: actorId,
      action: 'UPDATE_PRICE',
      entity: 'price_lists',
      entityId: result.newPrice.id,
      previousValues: result.previous
        ? {
            wholesalePrice: result.previous.wholesalePrice,
            retailPrice: result.previous.retailPrice,
          }
        : null,
      newValues: { wholesalePrice: wholesale, retailPrice: retail },
      reason: dto.reason.trim(),
    });

    await this.notifications.create({
      targetRoleCode: 'VENDEDOR',
      type: 'PRICE_CHANGE',
      title: 'Actualización de precios',
      message: `${product.name}: Mayor $${wholesale.toFixed(2)} / Detal $${retail.toFixed(2)}`,
      entityType: 'products',
      entityId: product.id,
    });

    return result.newPrice;
  }
}
