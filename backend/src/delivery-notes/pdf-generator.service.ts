import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { createWriteStream, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

@Injectable()
export class PdfGeneratorService {
  async generateDeliveryNotePdf(data: {
    correlative: string;
    uuid: string;
    issuedAt: Date;
    dueDate: Date;
    paymentCondition: string;
    creditDays: number;
    observations?: string | null;
    subtotal: number;
    discountAmount?: number;
    taxRate: number;
    taxAmount: number;
    total: number;
    company: {
      companyName: string;
      brandName: string;
      rif: string;
      fiscalAddress: string;
      phone: string;
      email: string;
    };
    customer: {
      businessName: string;
      rif: string;
      fiscalAddress: string;
      phone: string;
    };
    sellerName: string;
    items: Array<{
      productName: string;
      presentation: string;
      quantityBoxes: number;
      quantityBottles: number;
      unitPrice: number;
      subtotal: number;
    }>;
    documentTitle?: string;
    outputFolder?: 'notes' | 'orders';
  }): Promise<string> {
    const folder = data.outputFolder || 'notes';
    const docTitle = data.documentTitle || 'NOTA DE ENTREGA';
    const dir = `./uploads/${folder}`;
    mkdirSync(dir, { recursive: true });
    const fileName = `${data.correlative}.pdf`;
    const fullPath = join(dir, fileName);

    await new Promise<void>((resolve, reject) => {
      const doc = new PDFDocument({ size: 'LETTER', margin: 45 });
      const stream = createWriteStream(fullPath);
      doc.pipe(stream);

      const leftX = 45;
      const rightColX = 360;
      const pageWidth = 520; // 612 - 92 margins

      // 1. Header Left: Innova Group Logo + Company Legal Info (dynamic Y)
      let leftY = 40;
      const innovaLogoPath = join(process.cwd(), 'assets', 'logo-innova.png');
      if (existsSync(innovaLogoPath)) {
        doc.image(innovaLogoPath, leftX, leftY, { height: 46 });
        leftY += 54;
      } else {
        doc.fillColor('#211108').fontSize(18).font('Helvetica-Bold').text('INNOVA GROUP, C.A.', leftX, leftY);
        leftY += 26;
      }

      doc
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .fillColor('#211108')
        .text(data.company.companyName || 'Innova Group, C.A.', leftX, leftY, { width: 295 });
      leftY = doc.y + 2;

      doc
        .font('Helvetica')
        .fontSize(8.5)
        .fillColor('#444444')
        .text(`RIF: ${data.company.rif || 'Por configurar'}`, leftX, leftY, { width: 295 });
      leftY = doc.y + 2;

      doc.text(`Dirección: ${data.company.fiscalAddress || 'Por configurar'}`, leftX, leftY, {
        width: 295,
        lineGap: 1.5,
      });
      leftY = doc.y;

      // 2. Header Right: Document Box
      const boxY = 40;
      const boxH = 82;
      doc.rect(rightColX, boxY, 205, boxH).lineWidth(1.2).strokeColor('#C6A15B').stroke();

      doc
        .fillColor('#211108')
        .fontSize(11.5)
        .font('Helvetica-Bold')
        .text(docTitle, rightColX + 8, boxY + 10, { width: 189, align: 'center' });

      doc
        .fillColor('#8B6B2E')
        .fontSize(13)
        .text(data.correlative, rightColX + 8, boxY + 27, { width: 189, align: 'center' });

      doc
        .fillColor('#444444')
        .fontSize(8)
        .font('Helvetica')
        .text(`Fecha: ${data.issuedAt.toLocaleDateString('es-VE')}`, rightColX + 12, boxY + 49)
        .text(`Vence: ${data.dueDate.toLocaleDateString('es-VE')}`, rightColX + 110, boxY + 49)
        .text(`UUID: ${data.uuid.slice(0, 22)}...`, rightColX + 12, boxY + 63, { width: 182 });

      // 3. Divider guaranteed below both header columns
      let y = Math.max(leftY, boxY + boxH) + 14;
      doc.moveTo(leftX, y).lineTo(leftX + pageWidth, y).strokeColor('#C6A15B').lineWidth(1.5).stroke();
      y += 12;

      // 4. Client Info Section (dynamic Y for both columns)
      doc.fillColor('#211108').fontSize(10).font('Helvetica-Bold').text('DATOS DEL CLIENTE', leftX, y);
      y = doc.y + 6;

      const clientLeftStart = y;
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#222222')
        .text(`Razón Social / Nombre: ${data.customer.businessName}`, leftX, y, { width: 295 });
      let cLeftY = doc.y + 4;
      doc.text(`Dirección: ${data.customer.fiscalAddress}`, leftX, cLeftY, { width: 295, lineGap: 1.5 });
      cLeftY = doc.y + 4;
      doc.text(`Vendedor: ${data.sellerName}`, leftX, cLeftY, { width: 295 });
      cLeftY = doc.y;

      let cRightY = clientLeftStart;
      doc.text(`RIF / Cédula: ${data.customer.rif}`, rightColX, cRightY, { width: 205 });
      cRightY = doc.y + 4;
      doc.text(`Teléfono: ${data.customer.phone}`, rightColX, cRightY, { width: 205 });
      cRightY = doc.y + 4;
      doc.text(
        `Condición: ${data.paymentCondition === 'CONTADO' ? 'Contado' : `Crédito (${data.creditDays} días)`}`,
        rightColX,
        cRightY,
        { width: 205 },
      );
      cRightY = doc.y;

      y = Math.max(cLeftY, cRightY) + 16;

      // 5. Products Table Header
      doc.rect(leftX, y, pageWidth, 24).fill('#211108');
      doc
        .fillColor('#DDBB75')
        .fontSize(8.5)
        .font('Helvetica-Bold')
        .text('PRODUCTO', leftX + 8, y + 8, { width: 185 })
        .text('PRESENTACIÓN', leftX + 200, y + 8, { width: 90 })
        .text('CANTIDAD', leftX + 295, y + 8, { width: 68, align: 'right' })
        .text('PRECIO UNIT.', leftX + 368, y + 8, { width: 70, align: 'right' })
        .text('SUBTOTAL', leftX + 444, y + 8, { width: 68, align: 'right' });

      y += 30;
      doc.font('Helvetica').fontSize(9).fillColor('#222222');

      for (const item of data.items) {
        const qtyParts: string[] = [];
        if (item.quantityBoxes > 0) qtyParts.push(`${item.quantityBoxes} caja(s)`);
        if (item.quantityBottles > 0) qtyParts.push(`${item.quantityBottles} bot.`);
        const qtyStr = qtyParts.join(' + ') || '0';

        const nameHeight = doc.heightOfString(item.productName, { width: 185 });
        const rowHeight = Math.max(16, nameHeight);

        doc
          .text(item.productName, leftX + 8, y, { width: 185 })
          .text(item.presentation, leftX + 200, y, { width: 90 })
          .text(qtyStr, leftX + 295, y, { width: 68, align: 'right' })
          .text(`$${item.unitPrice.toFixed(2)}`, leftX + 368, y, { width: 70, align: 'right' })
          .text(`$${item.subtotal.toFixed(2)}`, leftX + 444, y, { width: 68, align: 'right' });

        y += rowHeight + 8;
        doc.moveTo(leftX, y - 3).lineTo(leftX + pageWidth, y - 3).strokeColor('#E5E0D8').lineWidth(0.6).stroke();
        y += 4;
      }

      // 6. Totals Block
      y += 10;
      doc
        .font('Helvetica')
        .fontSize(9.5)
        .fillColor('#333333')
        .text('Subtotal:', leftX + 350, y, { width: 85, align: 'right' })
        .text(`$${data.subtotal.toFixed(2)}`, leftX + 444, y, { width: 68, align: 'right' });
      y += 17;

      if (data.discountAmount && data.discountAmount > 0) {
        doc
          .text('Descuento:', leftX + 350, y, { width: 85, align: 'right' })
          .text(`-$${data.discountAmount.toFixed(2)}`, leftX + 444, y, { width: 68, align: 'right' });
        y += 17;
      }

      doc.rect(leftX + 345, y - 3, 175, 25).fill('#211108');
      doc
        .font('Helvetica-Bold')
        .fontSize(10.5)
        .fillColor('#DDBB75')
        .text('TOTAL USD:', leftX + 352, y + 4, { width: 82, align: 'right' })
        .text(`$${data.total.toFixed(2)}`, leftX + 444, y + 4, { width: 68, align: 'right' });
      y += 34;

      // 7. Observations
      if (data.observations) {
        doc.fillColor('#211108').font('Helvetica-Bold').fontSize(9).text('Observaciones:', leftX, y);
        y = doc.y + 3;
        doc.font('Helvetica').fontSize(8.5).fillColor('#444444').text(data.observations, leftX, y, {
          width: pageWidth,
        });
        y = doc.y + 16;
      }

      // 8. Signatures (near bottom, or below content if tall)
      const sigY = Math.max(y + 24, 670);
      doc.moveTo(65, sigY).lineTo(245, sigY).strokeColor('#444444').lineWidth(0.8).stroke();
      doc.moveTo(350, sigY).lineTo(530, sigY).strokeColor('#444444').lineWidth(0.8).stroke();
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#444444')
        .text('Firma y Sello del Cliente', 65, sigY + 6, { width: 180, align: 'center' })
        .text('Firma del Vendedor / Despacho', 350, sigY + 6, { width: 180, align: 'center' });

      doc
        .fontSize(7.5)
        .fillColor('#888888')
        .text(`Documento oficial generado por ${data.company.companyName || 'Innova Group, C.A.'} — UUID: ${data.uuid}`, leftX, 738, {
          align: 'center',
          width: pageWidth,
        });

      doc.end();
      stream.on('finish', () => resolve());
      stream.on('error', (err) => reject(err));
    });

    return `/uploads/${folder}/${fileName}`;
  }
}
