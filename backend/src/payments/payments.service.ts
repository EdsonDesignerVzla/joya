import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { JoyascoreService } from '../customers/joyascore.service.js';
import type { AuthUser } from '../auth/decorators/current-user.decorator.js';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly joyascore: JoyascoreService,
  ) {}

  async listAccountsReceivable(user: AuthUser, filters: { status?: string; customerId?: string }) {
    const isVendedor = user.roleCode === 'VENDEDOR';
    const now = new Date();

    // Mark overdue accounts dynamically before querying
    await this.prisma.accountsReceivable.updateMany({
      where: {
        status: { in: ['PENDIENTE', 'ABONO_PARCIAL'] },
        dueDate: { lt: now },
        balance: { gt: 0 },
      },
      data: { status: 'VENCIDA' },
    });

    return this.prisma.accountsReceivable.findMany({
      where: {
        status: filters.status ? filters.status : { not: 'ANULADA' },
        originalAmount: { gt: 0 },
        ...(filters.customerId ? { customerId: filters.customerId } : {}),
        ...(isVendedor ? { deliveryNote: { sellerId: user.id } } : {}),
      },
      include: {
        customer: { select: { id: true, businessName: true, rif: true, phone: true } },
        deliveryNote: {
          select: {
            id: true,
            correlative: true,
            issuedAt: true,
            paymentCondition: true,
            observations: true,
            _count: { select: { items: true } },
            seller: { select: { id: true, fullName: true } },
          },
        },
        payments: {
          include: { evidences: true, registeredBy: { select: { fullName: true } } },
          orderBy: { paymentDate: 'desc' },
        },
      },
      orderBy: { dueDate: 'asc' },
    });
  }

  async listPayments(user: AuthUser, customerId?: string, status?: string) {
    const isVendedor = user.roleCode === 'VENDEDOR';
    return this.prisma.payment.findMany({
      where: {
        ...(customerId ? { customerId } : {}),
        ...(status && status !== 'ALL' ? { status } : {}),
        ...(isVendedor ? { registeredById: user.id } : {}),
      },
      include: {
        customer: { select: { id: true, businessName: true, rif: true } },
        deliveryNote: {
          select: {
            id: true,
            correlative: true,
            total: true,
            accountReceivable: { select: { id: true, balance: true, originalAmount: true } },
          },
        },
        registeredBy: { select: { id: true, fullName: true } },
        evidences: true,
      },
      orderBy: { paymentDate: 'desc' },
      take: 150,
    });
  }

  async registerPayment(
    dto: {
      accountReceivableId: string;
      amount: number;
      paymentMethod: string;
      paymentDate?: string;
      bankReference?: string;
      notes?: string;
    },
    file: Express.Multer.File | undefined,
    actor: AuthUser,
  ) {
    const amount = Math.round(Number(dto.amount) * 100) / 100;
    if (isNaN(amount) || amount <= 0) {
      throw new BadRequestException('El monto del pago debe ser mayor a cero');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const ar = await tx.accountsReceivable.findUnique({
        where: { id: dto.accountReceivableId },
        include: { deliveryNote: true, customer: true },
      });
      if (!ar) throw new NotFoundException('Cuenta por cobrar no encontrada');
      if (ar.status === 'ANULADA') throw new BadRequestException('La nota asociada está anulada');
      if (ar.status === 'PAGADA' || Number(ar.balance) <= 0) {
        throw new BadRequestException('Esta cuenta ya se encuentra pagada al 100%');
      }
      if (amount > Number(ar.balance) + 0.001) {
        throw new BadRequestException(
          `El monto ($${amount.toFixed(2)}) excede el saldo pendiente ($${Number(ar.balance).toFixed(2)})`,
        );
      }

      const isVendedor = actor.roleCode === 'VENDEDOR';
      const isAbono = amount < Number(ar.balance) - 0.001;
      const paymentType = isAbono ? 'ABONO' : 'PAGO_TOTAL';

      const payment = await tx.payment.create({
        data: {
          accountReceivableId: ar.id,
          deliveryNoteId: ar.deliveryNoteId,
          customerId: ar.customerId,
          registeredById: actor.id,
          amount,
          reportedAmount: amount,
          paymentType,
          paymentMethod: dto.paymentMethod || 'Transferencia bancaria',
          paymentDate: dto.paymentDate ? new Date(dto.paymentDate) : new Date(),
          bankReference: dto.bankReference?.trim() || null,
          notes: dto.notes?.trim() || null,
          status: isVendedor ? 'PENDIENTE' : 'CONFIRMADO',
          ...(isVendedor ? {} : { approvedById: actor.id, approvedAt: new Date() }),
        },
      });

      if (file) {
        await tx.paymentEvidence.create({
          data: {
            paymentId: payment.id,
            filePath: `/uploads/payments/${file.filename}`,
            fileName: file.originalname,
            mimeType: file.mimetype,
          },
        });
      }

      if (isVendedor) {
        return { payment, updatedAr: ar, ar, pendingApproval: true };
      }

      const newPaid = Math.round((Number(ar.paidAmount) + amount) * 100) / 100;
      const newBalance = Math.max(0, Math.round((Number(ar.originalAmount) - newPaid) * 100) / 100);
      const isFullyPaid = newBalance === 0;
      const isOverdue = !isFullyPaid && ar.dueDate < new Date();
      const newStatus = isFullyPaid ? 'PAGADA' : isOverdue ? 'VENCIDA' : 'ABONO_PARCIAL';

      const updatedAr = await tx.accountsReceivable.update({
        where: { id: ar.id },
        data: {
          paidAmount: newPaid,
          balance: newBalance,
          status: newStatus,
        },
      });

      return { payment, updatedAr, ar, pendingApproval: false };
    });

    if (result.pendingApproval) {
      await this.audit.log({
        userId: actor.id,
        action: 'SUBMIT_PAYMENT_APPROVAL',
        entity: 'payments',
        entityId: result.payment.id,
        newValues: {
          reportedAmount: amount,
          correlative: result.ar.deliveryNote.correlative,
        },
      });

      await this.notifications.create({
        targetRoleCode: 'SUPERVISOR',
        type: 'PAYMENT_PENDING_APPROVAL',
        title: `Cobro por aprobar — ${result.ar.deliveryNote.correlative}`,
        message: `${actor.fullName} reportó ${result.payment.paymentType === 'ABONO' ? 'abono' : 'pago'} de $${amount.toFixed(2)} (${result.ar.customer.businessName}). Requiere aprobación en Flujo Comercial.`,
        entityType: 'payments',
        entityId: result.payment.id,
      });

      return { payment: result.payment, accountReceivable: result.updatedAr, pendingApproval: true };
    }

    await this.joyascore.recalculate(result.ar.customerId);

    await this.audit.log({
      userId: actor.id,
      action: 'REGISTER_PAYMENT',
      entity: 'payments',
      entityId: result.payment.id,
      newValues: {
        amount,
        correlative: result.ar.deliveryNote.correlative,
        newBalance: Number(result.updatedAr.balance),
        newStatus: result.updatedAr.status,
      },
    });

    await this.notifications.create({
      targetRoleCode: 'SUPERVISOR',
      type: result.updatedAr.status === 'PAGADA' ? 'PAYMENT_FULL' : 'PAYMENT_PARTIAL',
      title:
        result.updatedAr.status === 'PAGADA'
          ? `Nota ${result.ar.deliveryNote.correlative} pagada`
          : `Abono recibido en ${result.ar.deliveryNote.correlative}`,
      message: `${actor.fullName} registró pago de $${amount.toFixed(2)} (${result.ar.customer.businessName}). Saldo: $${Number(result.updatedAr.balance).toFixed(2)}`,
      entityType: 'payments',
      entityId: result.payment.id,
    });

    return { payment: result.payment, accountReceivable: result.updatedAr };
  }

  async approvePayment(
    id: string,
    dto: { approvedAmount?: number; adjustmentNote?: string },
    actor: AuthUser,
  ) {
    const result = await this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id },
        include: {
          accountReceivable: { include: { deliveryNote: true, customer: true } },
        },
      });
      if (!payment) throw new NotFoundException('Pago no encontrado');
      if (payment.status !== 'PENDIENTE') {
        throw new BadRequestException('Este pago ya fue procesado');
      }

      const ar = payment.accountReceivable;
      const reportedAmount = Number(payment.reportedAmount ?? payment.amount);
      const approvedAmount =
        dto.approvedAmount !== undefined && !isNaN(Number(dto.approvedAmount))
          ? Math.round(Number(dto.approvedAmount) * 100) / 100
          : reportedAmount;

      if (approvedAmount <= 0) {
        throw new BadRequestException('El monto aprobado debe ser mayor a cero');
      }
      if (approvedAmount > Number(ar.balance) + 0.001) {
        throw new BadRequestException(
          `El monto aprobado ($${approvedAmount.toFixed(2)}) excede el saldo pendiente ($${Number(ar.balance).toFixed(2)})`,
        );
      }

      const isAdjusted = Math.abs(approvedAmount - reportedAmount) > 0.001;
      const isAbono = approvedAmount < Number(ar.balance) - 0.001;
      const paymentType = isAbono ? 'ABONO' : 'PAGO_TOTAL';

      const autoAdjustmentNote = isAdjusted
        ? `Ajustado por Supervisor (${actor.fullName}): reportado $${reportedAmount.toFixed(2)} → aprobado $${approvedAmount.toFixed(2)}${dto.adjustmentNote ? ` (${dto.adjustmentNote.trim()})` : ''}`
        : dto.adjustmentNote?.trim() || null;

      const updatedPayment = await tx.payment.update({
        where: { id },
        data: {
          amount: approvedAmount,
          reportedAmount,
          paymentType,
          status: 'CONFIRMADO',
          approvedById: actor.id,
          approvedAt: new Date(),
          adjustmentNote: autoAdjustmentNote,
        },
      });

      const newPaid = Math.round((Number(ar.paidAmount) + approvedAmount) * 100) / 100;
      const newBalance = Math.max(0, Math.round((Number(ar.originalAmount) - newPaid) * 100) / 100);
      const isFullyPaid = newBalance === 0;
      const isOverdue = !isFullyPaid && ar.dueDate < new Date();
      const newStatus = isFullyPaid ? 'PAGADA' : isOverdue ? 'VENCIDA' : 'ABONO_PARCIAL';

      const updatedAr = await tx.accountsReceivable.update({
        where: { id: ar.id },
        data: {
          paidAmount: newPaid,
          balance: newBalance,
          status: newStatus,
        },
      });

      return { updatedPayment, updatedAr, ar, reportedAmount, approvedAmount, isAdjusted };
    });

    await this.joyascore.recalculate(result.ar.customerId);

    await this.audit.log({
      userId: actor.id,
      action: 'APPROVE_PAYMENT',
      entity: 'payments',
      entityId: id,
      previousValues: { reportedAmount: result.reportedAmount, status: 'PENDIENTE' },
      newValues: {
        approvedAmount: result.approvedAmount,
        status: 'CONFIRMADO',
        isAdjusted: result.isAdjusted,
        newBalance: Number(result.updatedAr.balance),
      },
    });

    await this.notifications.create({
      userId: result.updatedPayment.registeredById,
      type: result.isAdjusted ? 'PAYMENT_ADJUSTED' : 'PAYMENT_APPROVED',
      title: result.isAdjusted
        ? `Cobro aprobado con ajuste — ${result.ar.deliveryNote.correlative}`
        : `Cobro aprobado — ${result.ar.deliveryNote.correlative}`,
      message: result.isAdjusted
        ? `${actor.fullName} aprobó el pago de ${result.ar.customer.businessName} por $${result.approvedAmount.toFixed(2)} (reportado: $${result.reportedAmount.toFixed(2)}).`
        : `${actor.fullName} aprobó el cobro de $${result.approvedAmount.toFixed(2)} (${result.ar.customer.businessName}).`,
      entityType: 'payments',
      entityId: id,
    });

    return { payment: result.updatedPayment, accountReceivable: result.updatedAr };
  }

  async rejectPayment(id: string, reason: string, actor: AuthUser) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: { accountReceivable: { include: { deliveryNote: true, customer: true } } },
    });
    if (!payment) throw new NotFoundException('Pago no encontrado');
    if (payment.status !== 'PENDIENTE') {
      throw new BadRequestException('Este pago ya fue procesado');
    }

    const updated = await this.prisma.payment.update({
      where: { id },
      data: {
        status: 'RECHAZADO',
        approvedById: actor.id,
        approvedAt: new Date(),
        adjustmentNote: reason?.trim() || 'Rechazado por Supervisor',
      },
    });

    await this.audit.log({
      userId: actor.id,
      action: 'REJECT_PAYMENT',
      entity: 'payments',
      entityId: id,
      reason: reason?.trim() || 'Rechazado por Supervisor',
    });

    await this.notifications.create({
      userId: payment.registeredById,
      type: 'PAYMENT_REJECTED',
      title: `Cobro rechazado — ${payment.accountReceivable.deliveryNote.correlative}`,
      message: `${actor.fullName} rechazó el reporte de pago de $${Number(payment.amount).toFixed(2)} (${payment.accountReceivable.customer.businessName}). ${reason ? `Motivo: ${reason}` : ''}`,
      entityType: 'payments',
      entityId: id,
    });

    return updated;
  }
}
