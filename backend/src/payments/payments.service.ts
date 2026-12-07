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

  async listPayments(user: AuthUser, customerId?: string) {
    const isVendedor = user.roleCode === 'VENDEDOR';
    return this.prisma.payment.findMany({
      where: {
        ...(customerId ? { customerId } : {}),
        ...(isVendedor ? { registeredById: user.id } : {}),
      },
      include: {
        customer: { select: { id: true, businessName: true, rif: true } },
        deliveryNote: { select: { id: true, correlative: true, total: true } },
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

      const isAbono = amount < Number(ar.balance) - 0.001;
      const paymentType = isAbono ? 'ABONO' : 'PAGO_TOTAL';

      const payment = await tx.payment.create({
        data: {
          accountReceivableId: ar.id,
          deliveryNoteId: ar.deliveryNoteId,
          customerId: ar.customerId,
          registeredById: actor.id,
          amount,
          paymentType,
          paymentMethod: dto.paymentMethod || 'Transferencia bancaria',
          paymentDate: dto.paymentDate ? new Date(dto.paymentDate) : new Date(),
          bankReference: dto.bankReference?.trim() || null,
          notes: dto.notes?.trim() || null,
          status: 'CONFIRMADO',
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

      return { payment, updatedAr, ar };
    });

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
}
