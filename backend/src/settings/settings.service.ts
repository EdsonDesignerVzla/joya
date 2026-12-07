import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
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

  async listDatabaseTables() {
    const tables = await this.prisma.$queryRaw<Array<{ table_name: string }>>`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      ORDER BY table_name ASC
    `;

    const result: Array<{ name: string; rowCount: number }> = [];
    for (const t of tables) {
      if (!/^[a-zA-Z0-9_]+$/.test(t.table_name)) continue;
      const rows = await this.prisma.$queryRawUnsafe<Array<{ cnt: bigint | number }>>(
        `SELECT count(*)::int AS cnt FROM "${t.table_name}"`,
      );
      result.push({ name: t.table_name, rowCount: Number(rows[0]?.cnt ?? 0) });
    }
    return result;
  }

  async inspectDatabaseTable(tableName: string, page = 1, limit = 25) {
    if (!/^[a-zA-Z0-9_]+$/.test(tableName)) {
      throw new BadRequestException('Nombre de tabla inválido');
    }

    const exists = await this.prisma.$queryRaw<Array<{ table_name: string }>>`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name = ${tableName}
    `;
    if (exists.length === 0) {
      throw new NotFoundException(`La tabla "${tableName}" no existe`);
    }

    const columnsInfo = await this.prisma.$queryRaw<Array<{ column_name: string; data_type: string }>>`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = ${tableName}
      ORDER BY ordinal_position ASC
    `;
    const columns = columnsInfo.map((c) => c.column_name);

    const safeLimit = Math.min(Math.max(1, limit || 25), 100);
    const safePage = Math.max(1, page || 1);
    const offset = (safePage - 1) * safeLimit;

    const countRows = await this.prisma.$queryRawUnsafe<Array<{ cnt: number }>>(
      `SELECT count(*)::int AS cnt FROM "${tableName}"`,
    );
    const totalRows = Number(countRows[0]?.cnt ?? 0);

    let orderClause = '';
    if (columns.includes('createdAt')) orderClause = 'ORDER BY "createdAt" DESC';
    else if (columns.includes('updatedAt')) orderClause = 'ORDER BY "updatedAt" DESC';
    else if (columns.includes('recordedAt')) orderClause = 'ORDER BY "recordedAt" DESC';
    else if (columns.includes('id')) orderClause = 'ORDER BY "id" DESC';

    const rawRows = await this.prisma.$queryRawUnsafe<Array<Record<string, any>>>(
      `SELECT * FROM "${tableName}" ${orderClause} LIMIT ${safeLimit} OFFSET ${offset}`,
    );

    const hiddenCols = new Set(['passwordHash', 'refreshTokenHash']);
    const rows = rawRows.map((row) => {
      const clean: Record<string, any> = {};
      for (const col of columns) {
        if (hiddenCols.has(col)) {
          clean[col] = row[col] ? '••••••••' : null;
        } else {
          const val = row[col];
          clean[col] = typeof val === 'bigint' ? Number(val) : val;
        }
      }
      return clean;
    });

    return {
      tableName,
      columns,
      rows,
      totalRows,
      page: safePage,
      limit: safeLimit,
    };
  }
}
