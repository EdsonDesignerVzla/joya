import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';

@Injectable()
export class InventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async getSummary() {
    const items = await this.prisma.inventory.findMany({
      include: {
        product: {
          include: { images: { where: { isPrimary: true }, take: 1 } },
        },
      },
      orderBy: { product: { isInitial: 'desc' } },
    });

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const monthMovements = await this.prisma.inventoryMovement.findMany({
      where: { createdAt: { gte: startOfMonth } },
    });

    const entriesMonth = monthMovements
      .filter((m) => ['ENTRADA', 'DEVOLUCION', 'ANULACION'].includes(m.movementType))
      .reduce((acc, m) => acc + Math.max(0, m.equivalentBottlesDelta), 0);

    const exitsMonth = monthMovements
      .filter((m) => m.movementType === 'SALIDA')
      .reduce((acc, m) => acc + Math.abs(m.equivalentBottlesDelta), 0);

    const alerts = items.filter((i) => i.totalEquivalentBottles <= i.minStockAlert);
    const totalEquivalentBottles = items.reduce((acc, i) => acc + i.totalEquivalentBottles, 0);

    return {
      items,
      totalEquivalentBottles,
      entriesMonth,
      exitsMonth,
      alerts,
    };
  }

  async getMovements(filters: { productId?: string; movementType?: string; limit?: number }) {
    return this.prisma.inventoryMovement.findMany({
      where: {
        ...(filters.productId ? { productId: filters.productId } : {}),
        ...(filters.movementType ? { movementType: filters.movementType } : {}),
      },
      include: {
        product: { select: { id: true, sku: true, name: true, presentation: true, bottlesPerBox: true } },
        user: { select: { id: true, fullName: true, username: true } },
        deliveryNote: { select: { id: true, correlative: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: filters.limit ?? 100,
    });
  }

  async registerEntry(
    dto: {
      productId: string;
      boxes: number;
      looseBottles: number;
      supplierOrOrigin?: string;
      relatedDocument?: string;
      reason?: string;
    },
    actorId: string,
  ) {
    const boxes = Number(dto.boxes || 0);
    const looseBottles = Number(dto.looseBottles || 0);
    if (boxes < 0 || looseBottles < 0 || (boxes === 0 && looseBottles === 0)) {
      throw new BadRequestException('Debe indicar una cantidad positiva de cajas o botellas');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: dto.productId } });
      if (!product) throw new NotFoundException('Producto no encontrado');

      const inv = await tx.inventory.findUnique({ where: { productId: product.id } });
      if (!inv) throw new NotFoundException('Registro de inventario no encontrado');

      const eqDelta = boxes * product.bottlesPerBox + looseBottles;
      const newBoxes = inv.boxes + boxes;
      const newLoose = inv.looseBottles + looseBottles;
      const newEq = newBoxes * product.bottlesPerBox + newLoose;

      const updated = await tx.inventory.update({
        where: { productId: product.id },
        data: {
          boxes: newBoxes,
          looseBottles: newLoose,
          totalEquivalentBottles: newEq,
        },
      });

      const movement = await tx.inventoryMovement.create({
        data: {
          productId: product.id,
          movementType: 'ENTRADA',
          boxesDelta: boxes,
          looseBottlesDelta: looseBottles,
          equivalentBottlesDelta: eqDelta,
          supplierOrOrigin: dto.supplierOrOrigin || null,
          relatedDocument: dto.relatedDocument || null,
          reason: dto.reason || 'Entrada de mercancía',
          userId: actorId,
        },
      });

      return { updated, movement, product };
    });

    await this.audit.log({
      userId: actorId,
      action: 'INVENTORY_ENTRY',
      entity: 'inventory',
      entityId: result.updated.id,
      newValues: { boxes, looseBottles, productId: dto.productId },
      reason: dto.reason,
    });

    await this.notifications.create({
      targetRoleCode: 'SUPERVISOR',
      type: 'INVENTORY_ENTRY',
      title: 'Entrada de mercancía',
      message: `Ingreso de ${boxes} cajas y ${looseBottles} botellas de ${result.product.name}`,
      entityType: 'inventory',
      entityId: result.updated.id,
    });

    return result.updated;
  }

  async openBoxes(dto: { productId: string; boxesToOpen: number; reason?: string }, actorId: string) {
    const boxesToOpen = Number(dto.boxesToOpen || 0);
    if (boxesToOpen <= 0 || !Number.isInteger(boxesToOpen)) {
      throw new BadRequestException('La cantidad de cajas a abrir debe ser un entero positivo');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: dto.productId } });
      if (!product) throw new NotFoundException('Producto no encontrado');
      if (product.bottlesPerBox <= 1) {
        throw new BadRequestException('Este producto no corresponde a una caja multi-botella');
      }

      const inv = await tx.inventory.findUnique({ where: { productId: product.id } });
      if (!inv) throw new NotFoundException('Registro de inventario no encontrado');
      if (inv.boxes < boxesToOpen) {
        throw new BadRequestException('No hay suficientes cajas disponibles para abrir');
      }

      const bottlesAdded = boxesToOpen * product.bottlesPerBox;
      const newBoxes = inv.boxes - boxesToOpen;
      const newBoxEq = newBoxes * product.bottlesPerBox + inv.looseBottles;

      // Find the corresponding individual bottle product (same rumType, presentation = BOTELLA)
      const bottleProduct = await tx.product.findFirst({
        where: { rumType: product.rumType, presentation: 'BOTELLA', isActive: true },
        include: { inventory: true },
      });

      const updated = await tx.inventory.update({
        where: { productId: product.id },
        data: {
          boxes: newBoxes,
          totalEquivalentBottles: bottleProduct ? newBoxEq : newBoxEq + bottlesAdded,
          ...(bottleProduct ? {} : { looseBottles: inv.looseBottles + bottlesAdded }),
        },
      });

      await tx.inventoryMovement.create({
        data: {
          productId: product.id,
          movementType: 'APERTURA_CAJA',
          boxesDelta: -boxesToOpen,
          looseBottlesDelta: bottleProduct ? 0 : bottlesAdded,
          equivalentBottlesDelta: bottleProduct ? -bottlesAdded : 0,
          reason:
            dto.reason ||
            `Apertura de ${boxesToOpen} caja(s) -> +${bottlesAdded} botellas en ${bottleProduct?.name || product.name}`,
          userId: actorId,
        },
      });

      if (bottleProduct && bottleProduct.inventory) {
        const bInv = bottleProduct.inventory;
        const newLoose = bInv.looseBottles + bottlesAdded;
        const newBottleEq = bInv.boxes * bottleProduct.bottlesPerBox + newLoose;
        await tx.inventory.update({
          where: { productId: bottleProduct.id },
          data: {
            looseBottles: newLoose,
            totalEquivalentBottles: newBottleEq,
          },
        });

        await tx.inventoryMovement.create({
          data: {
            productId: bottleProduct.id,
            movementType: 'APERTURA_CAJA',
            boxesDelta: 0,
            looseBottlesDelta: bottlesAdded,
            equivalentBottlesDelta: bottlesAdded,
            reason:
              dto.reason ||
              `Ingreso por apertura de ${boxesToOpen} caja(s) de ${product.name}`,
            userId: actorId,
          },
        });
      }

      return updated;
    });

    await this.audit.log({
      userId: actorId,
      action: 'OPEN_BOX',
      entity: 'inventory',
      entityId: result.id,
      newValues: { boxesToOpen, productId: dto.productId },
      reason: dto.reason,
    });

    return result;
  }

  async adjustInventory(
    dto: {
      productId: string;
      boxesDelta: number;
      looseBottlesDelta: number;
      movementType?: 'AJUSTE' | 'DEVOLUCION';
      reason: string;
      minStockAlert?: number;
    },
    actorId: string,
  ) {
    if (!dto.reason || dto.reason.trim().length < 3) {
      throw new BadRequestException('Debe indicar un motivo para el ajuste de inventario');
    }

    const boxesDelta = Number(dto.boxesDelta || 0);
    const looseDelta = Number(dto.looseBottlesDelta || 0);

    const result = await this.prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: dto.productId } });
      if (!product) throw new NotFoundException('Producto no encontrado');

      const inv = await tx.inventory.findUnique({ where: { productId: product.id } });
      if (!inv) throw new NotFoundException('Registro de inventario no encontrado');

      const newBoxes = inv.boxes + boxesDelta;
      const newLoose = inv.looseBottles + looseDelta;
      const newEq = newBoxes * product.bottlesPerBox + newLoose;

      if (newBoxes < 0 || newLoose < 0 || newEq < 0) {
        throw new BadRequestException('No se permite inventario negativo');
      }

      const eqDelta = newEq - inv.totalEquivalentBottles;

      const updated = await tx.inventory.update({
        where: { productId: product.id },
        data: {
          boxes: newBoxes,
          looseBottles: newLoose,
          totalEquivalentBottles: newEq,
          ...(dto.minStockAlert !== undefined ? { minStockAlert: Number(dto.minStockAlert) } : {}),
        },
      });

      await tx.inventoryMovement.create({
        data: {
          productId: product.id,
          movementType: dto.movementType === 'DEVOLUCION' ? 'DEVOLUCION' : 'AJUSTE',
          boxesDelta,
          looseBottlesDelta: looseDelta,
          equivalentBottlesDelta: eqDelta,
          reason: dto.reason.trim(),
          userId: actorId,
        },
      });

      return { prev: inv, updated, product };
    });

    await this.audit.log({
      userId: actorId,
      action: dto.movementType === 'DEVOLUCION' ? 'INVENTORY_RETURN' : 'INVENTORY_ADJUST',
      entity: 'inventory',
      entityId: result.updated.id,
      previousValues: { boxes: result.prev.boxes, looseBottles: result.prev.looseBottles },
      newValues: { boxes: result.updated.boxes, looseBottles: result.updated.looseBottles },
      reason: dto.reason,
    });

    if (result.updated.totalEquivalentBottles <= result.updated.minStockAlert) {
      await this.notifications.create({
        targetRoleCode: 'ALMACEN',
        type: 'LOW_STOCK',
        title: 'Alerta de stock bajo',
        message: `${result.product.name} tiene ${result.updated.totalEquivalentBottles} botellas equivalentes`,
        entityType: 'inventory',
        entityId: result.updated.id,
      });
    }

    return result.updated;
  }
}
