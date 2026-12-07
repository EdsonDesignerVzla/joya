import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import PDFDocument from 'pdfkit';
import { PrismaService } from '../prisma/prisma.service.js';

export interface AuditEntryInput {
  userId?: string;
  action: string;
  entity: string;
  entityId?: string;
  previousValues?: unknown;
  newValues?: unknown;
  reason?: string;
  ipAddress?: string;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(entry: AuditEntryInput) {
    return this.prisma.auditLog.create({
      data: {
        userId: entry.userId ?? null,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId ?? null,
        previousValues: (entry.previousValues as Prisma.InputJsonValue) ?? Prisma.JsonNull,
        newValues: (entry.newValues as Prisma.InputJsonValue) ?? Prisma.JsonNull,
        reason: entry.reason ?? null,
        ipAddress: entry.ipAddress ?? null,
      },
    });
  }

  async findAll(filters: { entity?: string; userId?: string; action?: string; limit?: number }) {
    return this.prisma.auditLog.findMany({
      where: {
        ...(filters.entity ? { entity: filters.entity } : {}),
        ...(filters.userId ? { userId: filters.userId } : {}),
        ...(filters.action ? { action: filters.action } : {}),
      },
      include: {
        user: { select: { id: true, username: true, fullName: true, role: { select: { code: true, name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: filters.limit ?? 500,
    });
  }

  async exportHistoryPdf(filters: { entity?: string; userId?: string; action?: string }): Promise<Buffer> {
    const logs = await this.prisma.auditLog.findMany({
      where: {
        ...(filters.entity ? { entity: filters.entity } : {}),
        ...(filters.userId ? { userId: filters.userId } : {}),
        ...(filters.action ? { action: filters.action } : {}),
      },
      include: {
        user: { select: { username: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const PAGE_SIZE = 50;
    const totalPages = Math.max(1, Math.ceil(logs.length / PAGE_SIZE));

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'LETTER', margin: 36 });
      const chunks: Buffer[] = [];
      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const drawHeader = (pageNum: number) => {
        doc.fontSize(13).fillColor('#2B180E').text('INNOVA GROUP, C.A. — JOYA COLONIAL', 36, 28, { bold: true } as any);
        doc.fontSize(10).fillColor('#555555').text('HISTÓRICO DE OPERACIONES Y AUDITORÍA', 36, 44);
        doc.fontSize(8).fillColor('#666666').text(
          `Generado: ${new Date().toLocaleString('es-VE')}   |   Total registros: ${logs.length}   |   Página ${pageNum} de ${totalPages}`,
          36,
          58,
        );

        // Table Header
        const y = 76;
        doc.rect(36, y, 540, 16).fill('#2B180E');
        doc.fillColor('#DDBB75').fontSize(7.5);
        doc.text('FECHA / HORA', 40, y + 4, { width: 92 });
        doc.text('USUARIO', 134, y + 4, { width: 100 });
        doc.text('ACCIÓN', 236, y + 4, { width: 115 });
        doc.text('ENTIDAD', 353, y + 4, { width: 70 });
        doc.text('DETALLE / MOTIVO', 425, y + 4, { width: 148 });
      };

      if (logs.length === 0) {
        drawHeader(1);
        doc.fillColor('#333333').fontSize(9).text('No hay registros de auditoría.', 36, 110);
        doc.end();
        return;
      }

      for (let p = 0; p < totalPages; p++) {
        if (p > 0) doc.addPage();
        drawHeader(p + 1);

        const slice = logs.slice(p * PAGE_SIZE, (p + 1) * PAGE_SIZE);
        let y = 96;
        slice.forEach((l, idx) => {
          if (idx % 2 === 1) {
            doc.rect(36, y - 1, 540, 12.5).fill('#F8F5F0');
          }
          doc.fillColor('#222222').fontSize(6.8);
          doc.text(new Date(l.createdAt).toLocaleString('es-VE'), 40, y + 1, { width: 92, lineBreak: false, ellipsis: true });
          doc.text(l.user?.fullName || 'Sistema', 134, y + 1, { width: 100, lineBreak: false, ellipsis: true });
          doc.text(l.action, 236, y + 1, { width: 115, lineBreak: false, ellipsis: true });
          doc.text(l.entity, 353, y + 1, { width: 70, lineBreak: false, ellipsis: true });
          doc.text((l.reason || '—').replace(/\s+/g, ' '), 425, y + 1, { width: 148, lineBreak: false, ellipsis: true });
          y += 12.5;
        });
      }

      doc.end();
    });
  }
}
