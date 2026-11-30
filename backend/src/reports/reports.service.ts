import { BadRequestException, Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  private async getReportData(type: string, from?: string, to?: string) {
    const dateFilter =
      from || to
        ? {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(to) } : {}),
          }
        : undefined;

    switch (type) {
      case 'sales': {
        const notes = await this.prisma.deliveryNote.findMany({
          where: { ...(dateFilter ? { issuedAt: dateFilter } : {}) },
          include: { customer: true, seller: true },
          orderBy: { issuedAt: 'desc' },
        });
        return {
          title: 'Reporte de Notas de Entrega y Ventas',
          columns: ['Correlativo', 'Fecha', 'Cliente', 'RIF', 'Vendedor', 'Condición', 'Estado', 'Total USD'],
          rows: notes.map((n) => [
            n.correlative,
            n.issuedAt.toISOString().slice(0, 10),
            n.customer.businessName,
            n.customer.rif,
            n.seller.fullName,
            n.paymentCondition,
            n.status,
            Number(n.total).toFixed(2),
          ]),
        };
      }
      case 'receivables': {
        const ar = await this.prisma.accountsReceivable.findMany({
          where: { status: { not: 'ANULADA' } },
          include: { customer: true, deliveryNote: true },
          orderBy: { dueDate: 'asc' },
        });
        return {
          title: 'Reporte de Cuentas por Cobrar',
          columns: ['Nota', 'Cliente', 'RIF', 'Vencimiento', 'Original USD', 'Pagado USD', 'Saldo USD', 'Estado'],
          rows: ar.map((r) => [
            r.deliveryNote.correlative,
            r.customer.businessName,
            r.customer.rif,
            r.dueDate.toISOString().slice(0, 10),
            Number(r.originalAmount).toFixed(2),
            Number(r.paidAmount).toFixed(2),
            Number(r.balance).toFixed(2),
            r.status,
          ]),
        };
      }
      case 'inventory': {
        const inv = await this.prisma.inventory.findMany({ include: { product: true } });
        return {
          title: 'Reporte de Inventario Actual',
          columns: ['SKU', 'Producto', 'Presentación', 'Cajas', 'Botellas Sueltas', 'Botellas Eq.', 'Alerta Min.'],
          rows: inv.map((i) => [
            i.product.sku,
            i.product.name,
            i.product.presentation,
            i.boxes,
            i.looseBottles,
            i.totalEquivalentBottles,
            i.minStockAlert,
          ]),
        };
      }
      case 'movements': {
        const movs = await this.prisma.inventoryMovement.findMany({
          where: { ...(dateFilter ? { createdAt: dateFilter } : {}) },
          include: { product: true, user: true },
          orderBy: { createdAt: 'desc' },
          take: 500,
        });
        return {
          title: 'Reporte de Movimientos de Inventario',
          columns: ['Fecha', 'Tipo', 'Producto', 'Cajas Δ', 'Botellas Δ', 'Eq. Δ', 'Usuario', 'Motivo'],
          rows: movs.map((m) => [
            m.createdAt.toISOString().slice(0, 16).replace('T', ' '),
            m.movementType,
            m.product.name,
            m.boxesDelta,
            m.looseBottlesDelta,
            m.equivalentBottlesDelta,
            m.user.fullName,
            m.reason || '',
          ]),
        };
      }
      case 'marketing': {
        const pops = await this.prisma.customerMarketing.findMany({
          include: { customer: true, material: true },
        });
        return {
          title: 'Reporte de Presencia de Marca y Material POP',
          columns: ['Cliente', 'RIF', 'Material POP', 'Existe', 'Cantidad', 'Estado', 'Observaciones'],
          rows: pops.map((p) => [
            p.customer.businessName,
            p.customer.rif,
            p.material.name,
            p.exists ? 'Sí' : 'No',
            p.quantity,
            p.status,
            p.observations || '',
          ]),
        };
      }
      default:
        throw new BadRequestException('Tipo de reporte no soportado');
    }
  }

  async generateExcel(type: string, from?: string, to?: string): Promise<Buffer> {
    const data = await this.getReportData(type, from, to);
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Reporte');

    sheet.addRow([`JOYA COLONIAL — ${data.title}`]);
    sheet.addRow([`Generado: ${new Date().toLocaleString('es-VE')}`]);
    sheet.addRow([]);
    const headerRow = sheet.addRow(data.columns);
    headerRow.font = { bold: true };
    for (const row of data.rows) {
      sheet.addRow(row);
    }

    const arrayBuffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(arrayBuffer);
  }

  async generatePdf(type: string, from?: string, to?: string): Promise<Buffer> {
    const data = await this.getReportData(type, from, to);
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'LETTER', layout: 'landscape', margin: 36 });
      const chunks: Buffer[] = [];
      doc.on('data', (c: Buffer) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.font('Times-Bold').fontSize(16).fillColor('#211108').text(`JOYA COLONIAL — ${data.title}`);
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#555555')
        .text(`Generado: ${new Date().toLocaleString('es-VE')}`);
      doc.moveDown(1);

      const colWidth = Math.floor(720 / data.columns.length);
      let y = doc.y;

      doc.rect(36, y, 720, 20).fill('#211108');
      doc.font('Helvetica-Bold').fontSize(8).fillColor('#DDBB75');
      data.columns.forEach((col, idx) => {
        doc.text(col, 40 + idx * colWidth, y + 6, { width: colWidth - 6, ellipsis: true });
      });
      y += 24;

      doc.font('Helvetica').fontSize(8).fillColor('#222222');
      for (const row of data.rows.slice(0, 120)) {
        if (y > 540) {
          doc.addPage();
          y = 36;
        }
        row.forEach((val, idx) => {
          doc.text(String(val ?? ''), 40 + idx * colWidth, y, { width: colWidth - 6, ellipsis: true });
        });
        y += 16;
      }

      doc.end();
    });
  }
}
