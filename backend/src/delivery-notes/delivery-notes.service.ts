import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { JoyascoreService } from '../customers/joyascore.service.js';
import { PdfGeneratorService } from './pdf-generator.service.js';
import type { AuthUser } from '../auth/decorators/current-user.decorator.js';

@Injectable()
export class DeliveryNotesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly joyascore: JoyascoreService,
    private readonly pdfGenerator: PdfGeneratorService,
  ) {}

  async findAll(user: AuthUser, filters: { status?: string; customerId?: string; sellerId?: string }) {
    const isVendedor = user.roleCode === 'VENDEDOR';
    return this.prisma.deliveryNote.findMany({
      where: {
        ...(isVendedor ? { sellerId: user.id } : {}),
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.customerId ? { customerId: filters.customerId } : {}),
        ...(filters.sellerId && !isVendedor ? { sellerId: filters.sellerId } : {}),
      },
      include: {
        customer: { select: { id: true, businessName: true, rif: true } },
        seller: { select: { id: true, fullName: true } },
        salesOrder: { select: { id: true, correlative: true, pdfPath: true } },
        accountReceivable: { select: { id: true, paidAmount: true, balance: true, status: true } },
        items: { include: { product: { select: { id: true, name: true, sku: true, presentation: true } } } },
      },
      orderBy: { issuedAt: 'desc' },
      take: 150,
    });
  }

  async findOne(id: string) {
    const note = await this.prisma.deliveryNote.findUnique({
      where: { id },
      include: {
        customer: true,
        seller: { select: { id: true, fullName: true, username: true } },
        items: { include: { product: true } },
        accountReceivable: { include: { payments: { include: { evidences: true } } } },
      },
    });
    if (!note) throw new NotFoundException('Nota de entrega no encontrada');
    return note;
  }

  async createAndConfirm(
    dto: {
      customerId: string;
      paymentCondition: 'CONTADO' | 'CREDITO';
      creditDays?: number;
      discountAmount?: number;
      observations?: string;
      items: Array<{
        productId: string;
        quantityBoxes: number;
        quantityBottles: number;
        priceType: 'MAYOR' | 'DETAL' | 'EXONERADO';
      }>;
    },
    actor: AuthUser,
  ) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Debe agregar al menos un producto a la nota');
    }

    const noteUuid = uuidv4();
    const issuedAt = new Date();

    const txResult = await this.prisma.$transaction(async (tx) => {
      // 1. Validate customer
      const customer = await tx.customer.findUnique({ where: { id: dto.customerId } });
      if (!customer || !customer.isActive) {
        throw new BadRequestException('Cliente no válido o inactivo');
      }

      // 2. Company settings & correlative
      const settings = await tx.companySettings.findUnique({ where: { id: 'default' } });
      if (!settings) throw new BadRequestException('Configuración de empresa no inicializada');

      const seq = settings.nextNoteCorrelative;
      const correlative = `${settings.noteCorrelativePrefix}${String(seq).padStart(6, '0')}`;
      await tx.companySettings.update({
        where: { id: 'default' },
        data: { nextNoteCorrelative: seq + 1 },
      });

      const creditDays =
        dto.paymentCondition === 'CONTADO'
          ? 0
          : Number(dto.creditDays !== undefined ? dto.creditDays : customer.creditDays);

      const dueDate = new Date(issuedAt.getTime() + creditDays * 24 * 60 * 60 * 1000);

      // 3. Validate prices, stock & build items
      let subtotal = 0;
      const builtItems: Array<{
        productId: string;
        productName: string;
        presentation: string;
        quantityBoxes: number;
        quantityBottles: number;
        equivalentBottles: number;
        priceType: string;
        unitPrice: number;
        subtotal: number;
        bottlesPerBox: number;
      }> = [];

      const lowStockProducts: string[] = [];

      for (const rawItem of dto.items) {
        const qtyBoxes = Number(rawItem.quantityBoxes || 0);
        const qtyBottles = Number(rawItem.quantityBottles || 0);
        if (qtyBoxes < 0 || qtyBottles < 0 || (qtyBoxes === 0 && qtyBottles === 0)) {
          throw new BadRequestException('Cantidad inválida en uno de los productos');
        }

        const product = await tx.product.findUnique({
          where: { id: rawItem.productId },
          include: {
            inventory: true,
            priceLists: { where: { isActive: true }, take: 1, orderBy: { createdAt: 'desc' } },
          },
        });
        if (!product || !product.isActive) {
          throw new BadRequestException(`Producto no disponible`);
        }

        const inv = product.inventory;
        if (!inv) {
          throw new BadRequestException(`Sin registro de inventario para ${product.name}`);
        }

        // Critical rule #11: Block confirmation if insufficient stock
        if (inv.boxes < qtyBoxes || inv.looseBottles < qtyBottles) {
          throw new BadRequestException(
            `Inventario insuficiente para ${product.name}. Disponible: ${inv.boxes} cajas y ${inv.looseBottles} botellas sueltas.`,
          );
        }

        const activePrice = product.priceLists[0];
        if (!activePrice) {
          throw new BadRequestException(`No hay precio vigente configurado para ${product.name}`);
        }

        const unitPrice =
          rawItem.priceType === 'EXONERADO'
            ? 0
            : rawItem.priceType === 'DETAL'
              ? Number(activePrice.retailPrice)
              : Number(activePrice.wholesalePrice);

        const eqBottles = qtyBoxes * product.bottlesPerBox + qtyBottles;
        // Price applies per presentation unit (box or bottle)
        const itemUnits = product.presentation === 'CAJA' ? qtyBoxes + qtyBottles / product.bottlesPerBox : qtyBottles;
        const itemSubtotal = Math.round(unitPrice * itemUnits * 100) / 100;
        subtotal += itemSubtotal;

        builtItems.push({
          productId: product.id,
          productName: product.name,
          presentation: product.presentation,
          quantityBoxes: qtyBoxes,
          quantityBottles: qtyBottles,
          equivalentBottles: eqBottles,
          priceType: rawItem.priceType || 'MAYOR',
          unitPrice,
          subtotal: itemSubtotal,
          bottlesPerBox: product.bottlesPerBox,
        });

        // Deduct inventory
        const newBoxes = inv.boxes - qtyBoxes;
        const newLoose = inv.looseBottles - qtyBottles;
        const newEq = newBoxes * product.bottlesPerBox + newLoose;

        await tx.inventory.update({
          where: { productId: product.id },
          data: {
            boxes: newBoxes,
            looseBottles: newLoose,
            totalEquivalentBottles: newEq,
          },
        });

        if (newEq <= inv.minStockAlert) {
          lowStockProducts.push(`${product.name} (${newEq} bot. eq.)`);
        }
      }

      subtotal = Math.round(subtotal * 100) / 100;
      const discountAmount = Math.min(
        subtotal,
        Math.max(0, Math.round(Number(dto.discountAmount || 0) * 100) / 100),
      );
      const taxRate = 0;
      const taxAmount = 0;
      const total = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);

      // 4. Create Delivery Note
      const note = await tx.deliveryNote.create({
        data: {
          correlative,
          uuid: noteUuid,
          customerId: customer.id,
          sellerId: actor.id,
          status: 'CONFIRMADA',
          paymentCondition: dto.paymentCondition,
          creditDays,
          issuedAt,
          dueDate,
          subtotal,
          discountAmount,
          taxRate,
          taxAmount,
          total,
          observations: dto.observations?.trim() || null,
          customerSnapshot: {
            businessName: customer.businessName,
            rif: customer.rif,
            fiscalAddress: customer.fiscalAddress,
            phone: customer.phone,
          },
          items: {
            create: builtItems.map((it) => ({
              productId: it.productId,
              quantityBoxes: it.quantityBoxes,
              quantityBottles: it.quantityBottles,
              equivalentBottles: it.equivalentBottles,
              priceType: it.priceType,
              unitPrice: it.unitPrice,
              subtotal: it.subtotal,
            })),
          },
        },
        include: { items: true },
      });

      // 5. Log inventory exits
      for (const it of builtItems) {
        await tx.inventoryMovement.create({
          data: {
            productId: it.productId,
            movementType: 'SALIDA',
            boxesDelta: -it.quantityBoxes,
            looseBottlesDelta: -it.quantityBottles,
            equivalentBottlesDelta: -it.equivalentBottles,
            relatedDocument: correlative,
            deliveryNoteId: note.id,
            reason: `Salida por Nota de Entrega ${correlative} - ${customer.businessName}`,
            userId: actor.id,
          },
        });
      }

      // 6. Create Accounts Receivable only if total > 0
      if (total > 0) {
        await tx.accountsReceivable.create({
          data: {
            deliveryNoteId: note.id,
            customerId: customer.id,
            originalAmount: total,
            paidAmount: 0,
            balance: total,
            status: 'PENDIENTE',
            dueDate,
          },
        });
      }

      return { note, customer, settings, builtItems, lowStockProducts };
    });

    // 7. Generate PDF outside transaction and update pdfPath
    const pdfPath = await this.pdfGenerator.generateDeliveryNotePdf({
      correlative: txResult.note.correlative,
      uuid: txResult.note.uuid,
      issuedAt,
      dueDate: txResult.note.dueDate,
      paymentCondition: txResult.note.paymentCondition,
      creditDays: txResult.note.creditDays,
      observations: txResult.note.observations,
      subtotal: Number(txResult.note.subtotal),
      discountAmount: Number(txResult.note.discountAmount),
      taxRate: Number(txResult.note.taxRate),
      taxAmount: Number(txResult.note.taxAmount),
      total: Number(txResult.note.total),
      company: {
        companyName: txResult.settings.companyName,
        brandName: txResult.settings.brandName,
        rif: txResult.settings.rif,
        fiscalAddress: txResult.settings.fiscalAddress,
        phone: txResult.settings.phone,
        email: txResult.settings.email,
      },
      customer: {
        businessName: txResult.customer.businessName,
        rif: txResult.customer.rif,
        fiscalAddress: txResult.customer.fiscalAddress,
        phone: txResult.customer.phone,
      },
      sellerName: actor.fullName,
      items: txResult.builtItems,
    });

    await this.prisma.deliveryNote.update({
      where: { id: txResult.note.id },
      data: { pdfPath },
    });

    // 8. Recalculate JOYASCORE, Audit & Notify
    await this.joyascore.recalculate(txResult.customer.id);

    await this.audit.log({
      userId: actor.id,
      action: 'CREATE_DELIVERY_NOTE',
      entity: 'delivery_notes',
      entityId: txResult.note.id,
      newValues: {
        correlative: txResult.note.correlative,
        total: Number(txResult.note.total),
        customerId: txResult.customer.id,
      },
    });

    await this.notifications.create({
      targetRoleCode: 'SUPERVISOR',
      type: 'NEW_NOTE',
      title: `Nueva Nota ${txResult.note.correlative}`,
      message: `${actor.fullName} emitió nota por $${Number(txResult.note.total).toFixed(2)} a ${txResult.customer.businessName}`,
      entityType: 'delivery_notes',
      entityId: txResult.note.id,
    });

    if (txResult.lowStockProducts.length > 0) {
      await this.notifications.create({
        targetRoleCode: 'ALMACEN',
        type: 'LOW_STOCK',
        title: 'Alerta de stock bajo',
        message: `Productos con stock bajo: ${txResult.lowStockProducts.join(', ')}`,
        entityType: 'inventory',
      });
    }

    return this.findOne(txResult.note.id);
  }

  async cancelNote(id: string, reason: string, actor: AuthUser) {
    if (!reason || reason.trim().length < 5) {
      throw new BadRequestException('Debe indicar un motivo detallado para anular la nota');
    }

    const note = await this.prisma.deliveryNote.findUnique({
      where: { id },
      include: {
        items: { include: { product: true } },
        accountReceivable: true,
        payments: { where: { status: 'CONFIRMADO' } },
      },
    });
    if (!note) throw new NotFoundException('Nota de entrega no encontrada');
    if (note.status === 'ANULADA') throw new BadRequestException('La nota ya está anulada');
    if (note.payments.length > 0) {
      throw new BadRequestException(
        'Esta nota posee pagos asociados. Debe conciliarse antes de poder anularla.',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.deliveryNote.update({
        where: { id },
        data: {
          status: 'ANULADA',
          cancellationReason: reason.trim(),
          cancelledById: actor.id,
          cancelledAt: new Date(),
        },
      });

      if (note.accountReceivable) {
        await tx.accountsReceivable.update({
          where: { id: note.accountReceivable.id },
          data: { status: 'ANULADA', balance: 0 },
        });
      }

      for (const item of note.items) {
        const inv = await tx.inventory.findUnique({ where: { productId: item.productId } });
        if (inv) {
          const newBoxes = inv.boxes + item.quantityBoxes;
          const newLoose = inv.looseBottles + item.quantityBottles;
          const newEq = newBoxes * item.product.bottlesPerBox + newLoose;
          await tx.inventory.update({
            where: { productId: item.productId },
            data: { boxes: newBoxes, looseBottles: newLoose, totalEquivalentBottles: newEq },
          });

          await tx.inventoryMovement.create({
            data: {
              productId: item.productId,
              movementType: 'ANULACION',
              boxesDelta: item.quantityBoxes,
              looseBottlesDelta: item.quantityBottles,
              equivalentBottlesDelta: item.equivalentBottles,
              relatedDocument: note.correlative,
              deliveryNoteId: note.id,
              reason: `Reversión por anulación de nota ${note.correlative}: ${reason}`,
              userId: actor.id,
            },
          });
        }
      }
    });

    await this.joyascore.recalculate(note.customerId);

    await this.audit.log({
      userId: actor.id,
      action: 'CANCEL_DELIVERY_NOTE',
      entity: 'delivery_notes',
      entityId: id,
      previousValues: { status: 'CONFIRMADA' },
      newValues: { status: 'ANULADA' },
      reason: reason.trim(),
    });

    await this.notifications.create({
      targetRoleCode: 'SUPERVISOR',
      type: 'NOTE_CANCELLED',
      title: `Nota ${note.correlative} anulada`,
      message: `${actor.fullName} anuló la nota ${note.correlative}. Motivo: ${reason}`,
      entityType: 'delivery_notes',
      entityId: id,
    });

    return this.findOne(id);
  }

  async createHistoricalDebt(dto: any, actor: AuthUser) {
    const settings = await this.prisma.companySettings.findUnique({ where: { id: 'default' } });
    if (settings && settings.allowHistoricalDebtEntry === false) {
      throw new ForbiddenException(
        'La opción de cargar deudas históricas fue deshabilitada por el administrador',
      );
    }

    const amount = Number(dto.amount);
    if (!dto.customerId) throw new BadRequestException('Debe seleccionar un cliente');
    if (!amount || amount <= 0) throw new BadRequestException('El monto de la deuda debe ser mayor a 0');

    const customer = await this.prisma.customer.findUnique({ where: { id: dto.customerId } });
    if (!customer) throw new NotFoundException('Cliente no encontrado');

    const issuedAt = dto.issuedAt ? new Date(dto.issuedAt) : new Date();
    const dueDate = dto.dueDate
      ? new Date(dto.dueDate)
      : new Date(issuedAt.getTime() + (Number(customer.creditDays || 0) * 86400000));

    let correlative = dto.correlative?.trim();
    if (correlative) {
      const exists = await this.prisma.deliveryNote.findUnique({ where: { correlative } });
      if (exists) throw new BadRequestException(`Ya existe una nota con el correlativo ${correlative}`);
    } else {
      const count = await this.prisma.deliveryNote.count({
        where: { correlative: { startsWith: 'HIST-' } },
      });
      correlative = `HIST-${String(count + 1).padStart(6, '0')}`;
    }

    const now = new Date();
    const isPastDue = dueDate.getTime() < now.getTime();

    const note = await this.prisma.$transaction(async (tx) => {
      const createdNote = await tx.deliveryNote.create({
        data: {
          correlative,
          uuid: uuidv4(),
          customerId: customer.id,
          sellerId: customer.sellerId || actor.id,
          status: 'CONFIRMADA',
          paymentCondition: 'CREDITO',
          creditDays: Number(customer.creditDays || 0),
          issuedAt,
          dueDate,
          subtotal: amount,
          discountAmount: 0,
          taxRate: 0,
          taxAmount: 0,
          total: amount,
          observations: dto.observations?.trim() || 'Nota de cobranza histórica (saldo previo al sistema)',
          customerSnapshot: {
            businessName: customer.businessName,
            rif: customer.rif,
            fiscalAddress: customer.fiscalAddress,
            phone: customer.phone,
          },
        },
      });

      await tx.accountsReceivable.create({
        data: {
          deliveryNoteId: createdNote.id,
          customerId: customer.id,
          originalAmount: amount,
          paidAmount: 0,
          balance: amount,
          status: isPastDue ? 'VENCIDA' : 'PENDIENTE',
          dueDate,
        },
      });

      return createdNote;
    });

    await this.joyascore.recalculate(customer.id);

    await this.audit.log({
      userId: actor.id,
      action: 'CREATE_HISTORICAL_DEBT',
      entity: 'delivery_notes',
      entityId: note.id,
      newValues: { correlative: note.correlative, customerId: customer.id, amount },
      reason: 'Registro de nota de cobranza histórica (previa al sistema)',
    });

    return this.findOne(note.id);
  }
}
