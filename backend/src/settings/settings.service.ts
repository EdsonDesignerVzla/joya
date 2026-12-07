import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';

@Injectable()
export class SettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getSettings() {
    let settings = await this.prisma.companySettings.findUnique({ where: { id: 'default' } });
    if (!settings) {
      settings = await this.prisma.companySettings.create({
        data: {
          id: 'default',
          companyName: 'Innova Group, C.A.',
          brandName: 'Joya Colonial',
        },
      });
    }
    return settings;
  }

  async updateSettings(dto: any, actorId: string) {
    const prev = await this.getSettings();
    const updated = await this.prisma.companySettings.update({
      where: { id: 'default' },
      data: {
        ...(dto.companyName !== undefined ? { companyName: dto.companyName } : {}),
        ...(dto.brandName !== undefined ? { brandName: dto.brandName } : {}),
        ...(dto.rif !== undefined ? { rif: dto.rif } : {}),
        ...(dto.fiscalAddress !== undefined ? { fiscalAddress: dto.fiscalAddress } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
        ...(dto.email !== undefined ? { email: dto.email } : {}),
        ...(dto.taxRatePercent !== undefined ? { taxRatePercent: dto.taxRatePercent } : {}),
        ...(dto.noteCorrelativePrefix !== undefined
          ? { noteCorrelativePrefix: dto.noteCorrelativePrefix }
          : {}),
        ...(dto.nextNoteCorrelative !== undefined
          ? { nextNoteCorrelative: Number(dto.nextNoteCorrelative) }
          : {}),
        ...(dto.allowHistoricalDebtEntry !== undefined
          ? { allowHistoricalDebtEntry: Boolean(dto.allowHistoricalDebtEntry) }
          : {}),
        ...(dto.paymentMethods !== undefined
          ? { paymentMethods: dto.paymentMethods as Prisma.InputJsonValue }
          : {}),
        ...(dto.joyascoreConfig !== undefined
          ? { joyascoreConfig: dto.joyascoreConfig as Prisma.InputJsonValue }
          : {}),
        ...(dto.logoPath !== undefined ? { logoPath: dto.logoPath } : {}),
      },
    });

    await this.audit.log({
      userId: actorId,
      action: 'UPDATE_SETTINGS',
      entity: 'company_settings',
      entityId: 'default',
      previousValues: prev,
      newValues: updated,
    });

    return updated;
  }

  async exportBackupSnapshot(actorId: string) {
    const [
      settings,
      departments,
      roles,
      products,
      inventory,
      customers,
      deliveryNotes,
      accountsReceivable,
      payments,
    ] = await Promise.all([
      this.prisma.companySettings.findMany(),
      this.prisma.department.findMany(),
      this.prisma.role.findMany(),
      this.prisma.product.findMany({ include: { technicalSheet: true, priceLists: true } }),
      this.prisma.inventory.findMany(),
      this.prisma.customer.findMany({ include: { locations: true, reputation: true } }),
      this.prisma.deliveryNote.findMany({ include: { items: true } }),
      this.prisma.accountsReceivable.findMany(),
      this.prisma.payment.findMany(),
    ]);

    await this.audit.log({
      userId: actorId,
      action: 'EXPORT_BACKUP',
      entity: 'system',
      reason: 'Respaldo integral de base de datos',
    });

    return {
      exportedAt: new Date().toISOString(),
      version: '1.0.0',
      data: {
        settings,
        departments,
        roles,
        products,
        inventory,
        customers,
        deliveryNotes,
        accountsReceivable,
        payments,
      },
    };
  }
}
