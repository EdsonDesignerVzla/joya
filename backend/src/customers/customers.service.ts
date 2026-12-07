import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import type { AuthUser } from '../auth/decorators/current-user.decorator.js';

@Injectable()
export class CustomersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async findAll(
    user: AuthUser,
    search?: string,
    filters?: { customerType?: string; state?: string; municipality?: string; parish?: string },
  ) {
    const isMercadeo = user.roleCode === 'MERCADERISTA';
    const isVendedor = user.roleCode === 'VENDEDOR';

    const whereClause: any = {
      isActive: true,
      deletedAt: null,
      ...(isVendedor ? { sellerId: user.id } : {}),
      ...(filters?.customerType ? { customerType: filters.customerType } : {}),
      ...(filters?.state ? { state: filters.state } : {}),
      ...(filters?.municipality ? { municipality: filters.municipality } : {}),
      ...(filters?.parish ? { parish: filters.parish } : {}),
      ...(search
        ? {
            OR: [
              { businessName: { contains: search, mode: 'insensitive' } },
              { rif: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    if (isMercadeo) {
      // Mercadeo cannot see financial/commercial restricted fields (Rule #26)
      return this.prisma.customer.findMany({
        where: whereClause,
        select: {
          id: true,
          customerType: true,
          businessName: true,
          rif: true,
          fiscalAddress: true,
          commercialAddress: true,
          state: true,
          municipality: true,
          parish: true,
          phone: true,
          contactPerson: true,
          reputation: { select: { score: true, classification: true } },
          locations: { orderBy: { recordedAt: 'desc' }, take: 1 },
          marketingItems: { include: { material: true } },
          marketingPhotos: { orderBy: { createdAt: 'desc' }, take: 5 },
          createdAt: true,
        },
        orderBy: { businessName: 'asc' },
      });
    }

    return this.prisma.customer.findMany({
      where: whereClause,
      include: {
        seller: { select: { id: true, fullName: true, username: true } },
        reputation: true,
        locations: { orderBy: { recordedAt: 'desc' }, take: 1 },
        accountsReceivable: {
          where: { status: { in: ['PENDIENTE', 'ABONO_PARCIAL', 'VENCIDA'] } },
          select: {
            id: true,
            balance: true,
            originalAmount: true,
            status: true,
            dueDate: true,
            deliveryNote: { select: { id: true, correlative: true } },
          },
        },
        deliveryNotes: {
          where: { status: { not: 'ANULADA' } },
          select: { id: true, correlative: true, total: true, status: true, issuedAt: true },
          orderBy: { issuedAt: 'desc' },
        },
        salesOrders: {
          select: { id: true, correlative: true, total: true, status: true, createdAt: true },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { businessName: 'asc' },
    });
  }

  async findOne(id: string, user: AuthUser) {
    const isMercadeo = user.roleCode === 'MERCADERISTA';

    if (isMercadeo) {
      const customer = await this.prisma.customer.findUnique({
        where: { id },
        select: {
          id: true,
          customerType: true,
          businessName: true,
          rif: true,
          fiscalAddress: true,
          commercialAddress: true,
          state: true,
          municipality: true,
          parish: true,
          phone: true,
          contactPerson: true,
          reputation: { select: { score: true, classification: true } },
          locations: {
            include: { recordedBy: { select: { fullName: true } } },
            orderBy: { recordedAt: 'desc' },
          },
          visits: {
            where: { visitType: 'MERCADEO' },
            include: {
              user: { select: { fullName: true } },
              marketingPhotos: true,
            },
            orderBy: { visitedAt: 'desc' },
          },
          marketingItems: { include: { material: true, photos: true } },
          marketingPhotos: { orderBy: { createdAt: 'desc' } },
        },
      });
      if (!customer) throw new NotFoundException('Cliente no encontrado');
      return customer;
    }

    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        seller: { select: { id: true, fullName: true, username: true } },
        reputation: true,
        reputationHistory: { orderBy: { recordedAt: 'desc' }, take: 20 },
        locations: {
          include: { recordedBy: { select: { id: true, fullName: true } } },
          orderBy: { recordedAt: 'desc' },
        },
        visits: {
          include: { user: { select: { id: true, fullName: true } } },
          orderBy: { visitedAt: 'desc' },
        },
        deliveryNotes: {
          include: { items: { include: { product: true } }, accountReceivable: true },
          orderBy: { issuedAt: 'desc' },
        },
        payments: {
          include: { evidences: true, deliveryNote: { select: { correlative: true } } },
          orderBy: { paymentDate: 'desc' },
        },
        accountsReceivable: { orderBy: { dueDate: 'asc' } },
      },
    });

    if (!customer) throw new NotFoundException('Cliente no encontrado');
    return customer;
  }

  async create(dto: any, actor: AuthUser) {
    const rif = dto.rif.trim().toUpperCase();
    const existing = await this.prisma.customer.findUnique({ where: { rif } });
    if (existing) throw new BadRequestException('Ya existe un cliente registrado con este RIF o Cédula');

    const customerType = dto.customerType === 'PERSONA_NATURAL' ? 'PERSONA_NATURAL' : 'LOCAL_COMERCIAL';
    const sellerId = dto.sellerId || (actor.roleCode === 'VENDEDOR' ? actor.id : null);

    const customer = await this.prisma.$transaction(async (tx) => {
      const created = await tx.customer.create({
        data: {
          customerType,
          businessName: dto.businessName.trim(),
          rif,
          fiscalAddress: dto.fiscalAddress.trim(),
          commercialAddress:
            customerType === 'PERSONA_NATURAL' ? null : dto.commercialAddress?.trim() || null,
          state: dto.state?.trim() || null,
          municipality: dto.municipality?.trim() || null,
          parish: dto.parish?.trim() || null,
          phone: dto.phone.trim(),
          email: dto.email?.trim() || null,
          contactPerson:
            customerType === 'PERSONA_NATURAL' ? null : dto.contactPerson?.trim() || null,
          sellerId,
          creditDays: Number(dto.creditDays || 0),
          isActive: true,
        },
      });

      // Rule #20: New customers start with SIN_HISTORIAL
      await tx.customerReputation.create({
        data: {
          customerId: created.id,
          score: null,
          classification: 'SIN_HISTORIAL',
        },
      });

      if (dto.latitude !== undefined && dto.longitude !== undefined) {
        await tx.customerLocation.create({
          data: {
            customerId: created.id,
            latitude: Number(dto.latitude),
            longitude: Number(dto.longitude),
            recordedById: actor.id,
            notes: 'Ubicación inicial al registrar cliente',
          },
        });
      }

      return created;
    });

    await this.audit.log({
      userId: actor.id,
      action: 'CREATE_CUSTOMER',
      entity: 'customers',
      entityId: customer.id,
      newValues: customer,
    });

    await this.notifications.create({
      targetRoleCode: 'SUPERVISOR',
      type: 'NEW_CUSTOMER',
      title: 'Nuevo cliente registrado',
      message: `${customer.businessName} (${customer.rif}) registrado por ${actor.fullName}`,
      entityType: 'customers',
      entityId: customer.id,
    });

    return this.findOne(customer.id, actor);
  }

  async update(id: string, dto: any, actor: AuthUser) {
    const prev = await this.prisma.customer.findUnique({ where: { id } });
    if (!prev) throw new NotFoundException('Cliente no encontrado');

    if (actor.roleCode === 'VENDEDOR' && prev.sellerId && prev.sellerId !== actor.id) {
      throw new ForbiddenException('Solo puede editar clientes asignados a su cartera');
    }

    let nextRif: string | undefined;
    if (dto.rif !== undefined) {
      nextRif = dto.rif.trim().toUpperCase();
      if (nextRif !== prev.rif) {
        const dup = await this.prisma.customer.findUnique({ where: { rif: nextRif } });
        if (dup) throw new BadRequestException('Ya existe otro cliente con ese RIF o Cédula');
      }
    }

    const updated = await this.prisma.customer.update({
      where: { id },
      data: {
        ...(dto.customerType !== undefined
          ? { customerType: dto.customerType === 'PERSONA_NATURAL' ? 'PERSONA_NATURAL' : 'LOCAL_COMERCIAL' }
          : {}),
        ...(nextRif !== undefined ? { rif: nextRif } : {}),
        ...(dto.businessName !== undefined ? { businessName: dto.businessName.trim() } : {}),
        ...(dto.fiscalAddress !== undefined ? { fiscalAddress: dto.fiscalAddress.trim() } : {}),
        ...(dto.commercialAddress !== undefined
          ? { commercialAddress: dto.commercialAddress?.trim() || null }
          : {}),
        ...(dto.state !== undefined ? { state: dto.state?.trim() || null } : {}),
        ...(dto.municipality !== undefined ? { municipality: dto.municipality?.trim() || null } : {}),
        ...(dto.parish !== undefined ? { parish: dto.parish?.trim() || null } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone.trim() } : {}),
        ...(dto.email !== undefined ? { email: dto.email?.trim() || null } : {}),
        ...(dto.contactPerson !== undefined ? { contactPerson: dto.contactPerson?.trim() || null } : {}),
        ...(dto.sellerId !== undefined ? { sellerId: dto.sellerId || null } : {}),
        ...(dto.creditDays !== undefined ? { creditDays: Number(dto.creditDays) } : {}),
      },
    });

    if (dto.latitude !== undefined && dto.longitude !== undefined && dto.latitude !== '' && dto.longitude !== '') {
      await this.prisma.customerLocation.create({
        data: {
          customerId: id,
          latitude: Number(dto.latitude),
          longitude: Number(dto.longitude),
          recordedById: actor.id,
          notes: 'Ubicación actualizada al editar ficha del cliente',
        },
      });
    }

    await this.audit.log({
      userId: actor.id,
      action: 'UPDATE_CUSTOMER',
      entity: 'customers',
      entityId: id,
      previousValues: prev,
      newValues: updated,
    });

    return this.findOne(id, actor);
  }

  async addLocation(
    customerId: string,
    dto: { latitude: number; longitude: number; notes?: string },
    actorId: string,
  ) {
    const customer = await this.prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) throw new NotFoundException('Cliente no encontrado');

    const loc = await this.prisma.customerLocation.create({
      data: {
        customerId,
        latitude: Number(dto.latitude),
        longitude: Number(dto.longitude),
        recordedById: actorId,
        notes: dto.notes || null,
      },
    });

    await this.audit.log({
      userId: actorId,
      action: 'RECORD_GPS',
      entity: 'customer_locations',
      entityId: loc.id,
      newValues: { customerId, latitude: loc.latitude, longitude: loc.longitude },
    });

    return loc;
  }

  async softDelete(id: string, actor: AuthUser, reason?: string) {
    const prev = await this.prisma.customer.findUnique({ where: { id } });
    if (!prev) throw new NotFoundException('Cliente no encontrado');

    if (actor.roleCode === 'VENDEDOR' && prev.sellerId && prev.sellerId !== actor.id) {
      throw new ForbiddenException('Solo puede solicitar eliminación de clientes asignados a su cartera');
    }

    // Check if customer has pending debt
    const pendingAr = await this.prisma.accountsReceivable.findMany({
      where: {
        customerId: id,
        status: { in: ['PENDIENTE', 'ABONO_PARCIAL', 'VENCIDA'] },
        balance: { gt: 0 },
      },
    });
    const totalDebt = pendingAr.reduce((sum, a) => sum + Number(a.balance), 0);

    // If customer has debt, ONLY ADMIN_MASTER can approve deletion
    if (totalDebt > 0 && actor.roleCode !== 'ADMIN_MASTER') {
      const autoReason =
        reason?.trim() || `Cliente con deuda pendiente ($${totalDebt.toFixed(2)}) — requiere aprobación del Admin`;
      await this.prisma.customer.update({
        where: { id },
        data: {
          deleteRequestedAt: new Date(),
          deleteRequestedById: actor.id,
          deleteReason: autoReason,
        },
      });

      await this.audit.log({
        userId: actor.id,
        action: 'REQUEST_DELETE_DEBTOR_CUSTOMER',
        entity: 'customers',
        entityId: id,
        reason: autoReason,
      });

      await this.notifications.create({
        targetRoleCode: 'ADMIN_MASTER',
        type: 'CUSTOMER_DELETE_ADMIN_APPROVAL',
        title: `Aprobación Admin requerida: ${prev.businessName}`,
        message: `${actor.fullName} solicitó eliminar al cliente con deuda ${prev.businessName} (${prev.rif}, debe $${totalDebt.toFixed(2)}).`,
        entityType: 'customers',
        entityId: id,
      });

      return {
        ok: true,
        requested: true,
        requiresAdmin: true,
        message: `Este cliente tiene una deuda pendiente de $${totalDebt.toFixed(2)}. La solicitud fue enviada al Administrador Master para su aprobación.`,
      };
    }

    if (actor.roleCode === 'VENDEDOR') {
      await this.prisma.customer.update({
        where: { id },
        data: {
          deleteRequestedAt: new Date(),
          deleteRequestedById: actor.id,
          deleteReason: reason?.trim() || 'Solicitado por vendedor',
        },
      });

      await this.audit.log({
        userId: actor.id,
        action: 'REQUEST_DELETE_CUSTOMER',
        entity: 'customers',
        entityId: id,
        reason: reason?.trim() || 'Solicitud de eliminación enviada al Supervisor',
      });

      await this.notifications.create({
        targetRoleCode: 'SUPERVISOR',
        type: 'CUSTOMER_DELETE_REQUEST',
        title: `Solicitud de eliminar cliente: ${prev.businessName}`,
        message: `${actor.fullName} solicitó eliminar al cliente ${prev.businessName} (${prev.rif}). Requiere aprobación.`,
        entityType: 'customers',
        entityId: id,
      });

      return {
        ok: true,
        requested: true,
        message: 'Solicitud de eliminación enviada al Supervisor para su aprobación',
      };
    }

    await this.prisma.customer.update({
      where: { id },
      data: {
        isActive: false,
        deletedAt: new Date(),
        deleteRequestedAt: null,
      },
    });

    await this.audit.log({
      userId: actor.id,
      action: 'DEACTIVATE_CUSTOMER',
      entity: 'customers',
      entityId: id,
      reason: prev.deleteRequestedAt
        ? `Eliminación aprobada por ${actor.fullName} (historial conservado)`
        : 'Baja lógica de cliente (historial conservado)',
    });

    return { ok: true, requested: false };
  }

  async rejectDelete(id: string, actor: AuthUser) {
    const prev = await this.prisma.customer.findUnique({ where: { id } });
    if (!prev) throw new NotFoundException('Cliente no encontrado');

    await this.prisma.customer.update({
      where: { id },
      data: {
        deleteRequestedAt: null,
        deleteRequestedById: null,
        deleteReason: null,
      },
    });

    await this.audit.log({
      userId: actor.id,
      action: 'REJECT_DELETE_CUSTOMER',
      entity: 'customers',
      entityId: id,
      reason: `Solicitud de eliminación rechazada por ${actor.fullName}`,
    });

    return { ok: true };
  }
}
