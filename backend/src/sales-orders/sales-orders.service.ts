import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PdfGeneratorService } from '../delivery-notes/pdf-generator.service.js';
import { DeliveryNotesService } from '../delivery-notes/delivery-notes.service.js';
import type { AuthUser } from '../auth/decorators/current-user.decorator.js';

@Injectable()
export class SalesOrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly pdfGenerator: PdfGeneratorService,
    private readonly deliveryNotes: DeliveryNotesService,
  ) {}

  async findAll(user: AuthUser, status?: string) {
    const isVendedor = user.roleCode === 'VENDEDOR';
    return this.prisma.salesOrder.findMany({
      where: {
        ...(isVendedor ? { sellerId: user.id } : {}),
        ...(status && status !== 'ALL' ? { status } : !isVendedor ? { status: 'PENDIENTE' } : {}),
      },
      include: {
        customer: { select: { id: true, businessName: true, rif: true } },
        seller: { select: { id: true, fullName: true } },
        deliveryNote: { select: { id: true, correlative: true, pdfPath: true } },
        items: { include: { product: { select: { id: true, name: true, sku: true, presentation: true } } } },
      },
      orderBy: { issuedAt: 'desc' },
      take: 150,
    });
  }

  async createOrder(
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
      throw new BadRequestException('Debe agregar al menos un producto al pedido');
    }

    const orderUuid = uuidv4();
    const issuedAt = new Date();

    const txResult = await this.prisma.$transaction(async (tx) => {
      const customer = await tx.customer.findUnique({ where: { id: dto.customerId } });
      if (!customer || !customer.isActive) {
        throw new BadRequestException('Cliente no válido o inactivo');
      }

      const settings = await tx.companySettings.findUnique({ where: { id: 'default' } });
      if (!settings) throw new BadRequestException('Configuración de empresa no inicializada');

      const seq = settings.nextOrderCorrelative;
      const correlative = `${settings.orderCorrelativePrefix}${String(seq).padStart(6, '0')}`;
      await tx.companySettings.update({
        where: { id: 'default' },
        data: { nextOrderCorrelative: seq + 1 },
      });

      const creditDays =
        dto.paymentCondition === 'CONTADO'
          ? 0
          : Number(dto.creditDays !== undefined ? dto.creditDays : customer.creditDays);
      const dueDate = new Date(issuedAt.getTime() + creditDays * 24 * 60 * 60 * 1000);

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
      }> = [];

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
          throw new BadRequestException('Producto no disponible');
        }

        const inv = product.inventory;
        if (!inv || inv.boxes < qtyBoxes || inv.looseBottles < qtyBottles) {
          throw new BadRequestException(
            `Inventario insuficiente para ${product.name}. Disponible: ${inv?.boxes || 0} cajas y ${inv?.looseBottles || 0} botellas.`,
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
        const itemUnits =
          product.presentation === 'CAJA' ? qtyBoxes + qtyBottles / product.bottlesPerBox : qtyBottles;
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
        });
      }

      subtotal = Math.round(subtotal * 100) / 100;
      const discountAmount = Math.min(
        subtotal,
        Math.max(0, Math.round(Number(dto.discountAmount || 0) * 100) / 100),
      );
      const taxRate = 0;
      const taxAmount = 0;
      const total = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);

      const order = await tx.salesOrder.create({
        data: {
          correlative,
          uuid: orderUuid,
          customerId: customer.id,
          sellerId: actor.id,
          status: 'PENDIENTE',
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

      return { order, customer, settings, builtItems };
    });

    const pdfPath = await this.pdfGenerator.generateDeliveryNotePdf({
      correlative: txResult.order.correlative,
      uuid: txResult.order.uuid,
      issuedAt,
      dueDate: txResult.order.dueDate,
      paymentCondition: txResult.order.paymentCondition,
      creditDays: txResult.order.creditDays,
      observations: txResult.order.observations,
      subtotal: Number(txResult.order.subtotal),
      discountAmount: Number(txResult.order.discountAmount),
      taxRate: Number(txResult.order.taxRate),
      taxAmount: Number(txResult.order.taxAmount),
      total: Number(txResult.order.total),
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
      documentTitle: 'PEDIDO COMERCIAL',
      outputFolder: 'orders',
    });

    const updatedOrder = await this.prisma.salesOrder.update({
      where: { id: txResult.order.id },
      data: { pdfPath },
      include: {
        customer: true,
        seller: { select: { id: true, fullName: true } },
        items: { include: { product: true } },
      },
    });

    await this.audit.log({
      userId: actor.id,
      action: 'CREATE_SALES_ORDER',
      entity: 'sales_orders',
      entityId: updatedOrder.id,
      newValues: { correlative: updatedOrder.correlative, total: Number(updatedOrder.total) },
    });

    await this.notifications.create({
      targetRoleCode: 'SUPERVISOR',
      type: 'NEW_ORDER',
      title: `Nuevo Pedido ${updatedOrder.correlative}`,
      message: `${actor.fullName} envió pedido por $${Number(updatedOrder.total).toFixed(2)} para ${txResult.customer.businessName} (pendiente en Flujo Comercial)`,
      entityType: 'sales_orders',
      entityId: updatedOrder.id,
    });

    return updatedOrder;
  }

  async approveOrder(id: string, actor: AuthUser) {
    const order = await this.prisma.salesOrder.findUnique({
      where: { id },
      include: {
        items: true,
        seller: { select: { id: true, fullName: true, username: true, role: true, department: true } },
      },
    });
    if (!order) throw new NotFoundException('Pedido no encontrado');
    if (order.status !== 'PENDIENTE') {
      throw new BadRequestException('Este pedido ya fue procesado');
    }

    // Create the official Delivery Note preserving original seller
    const sellerActor: AuthUser = {
      id: order.seller.id,
      username: order.seller.username,
      fullName: order.seller.fullName,
      email: null,
      roleCode: order.seller.role.code,
      roleName: order.seller.role.name,
      departmentCode: order.seller.department.code,
      departmentName: order.seller.department.name,
      permissions: [],
    };

    const note = await this.deliveryNotes.createAndConfirm(
      {
        customerId: order.customerId,
        paymentCondition: order.paymentCondition as 'CONTADO' | 'CREDITO',
        creditDays: order.creditDays,
        discountAmount: Number(order.discountAmount || 0),
        observations: order.observations
          ? `${order.observations} (Pedido ${order.correlative})`
          : `Generada desde Pedido ${order.correlative}`,
        items: order.items.map((it) => ({
          productId: it.productId,
          quantityBoxes: it.quantityBoxes,
          quantityBottles: it.quantityBottles,
          priceType: it.priceType as 'MAYOR' | 'DETAL' | 'EXONERADO',
        })),
      },
      sellerActor,
    );

    await this.prisma.salesOrder.update({
      where: { id },
      data: {
        status: 'APROBADO',
        deliveryNoteId: note.id,
        approvedById: actor.id,
        approvedAt: new Date(),
      },
    });

    await this.audit.log({
      userId: actor.id,
      action: 'APPROVE_SALES_ORDER',
      entity: 'sales_orders',
      entityId: id,
      newValues: { orderCorrelative: order.correlative, deliveryNoteCorrelative: note.correlative },
    });

    await this.notifications.create({
      userId: order.sellerId,
      type: 'ORDER_APPROVED',
      title: `Pedido ${order.correlative} aprobado`,
      message: `Se generó la Nota de Entrega ${note.correlative}`,
      entityType: 'delivery_notes',
      entityId: note.id,
    });

    return note;
  }

  async cancelAndDeleteOrder(id: string, actor: AuthUser) {
    const order = await this.prisma.salesOrder.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Pedido no encontrado');
    if (order.status !== 'PENDIENTE') {
      throw new BadRequestException('Solo se pueden anular pedidos pendientes en Flujo Comercial');
    }

    await this.prisma.salesOrder.delete({ where: { id } });

    await this.audit.log({
      userId: actor.id,
      action: 'CANCEL_SALES_ORDER',
      entity: 'sales_orders',
      entityId: id,
      previousValues: { correlative: order.correlative, total: Number(order.total) },
      reason: 'Pedido anulado y eliminado desde Flujo Comercial',
    });

    await this.notifications.create({
      userId: order.sellerId,
      type: 'ORDER_CANCELLED',
      title: `Pedido ${order.correlative} anulado`,
      message: `El supervisor ${actor.fullName} anuló el pedido ${order.correlative}`,
    });

    return { ok: true };
  }
}
