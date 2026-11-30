import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async findAll(includeInactive = false) {
    return this.prisma.product.findMany({
      where: includeInactive ? {} : { isActive: true },
      include: {
        images: { orderBy: [{ isPrimary: 'desc' }, { createdAt: 'desc' }] },
        technicalSheet: true,
        inventory: true,
        priceLists: { where: { isActive: true }, take: 1, orderBy: { createdAt: 'desc' } },
      },
      orderBy: [{ isInitial: 'desc' }, { createdAt: 'asc' }],
    });
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        images: { orderBy: [{ isPrimary: 'desc' }, { createdAt: 'desc' }] },
        technicalSheet: true,
        inventory: true,
        priceLists: { where: { isActive: true }, take: 1, orderBy: { createdAt: 'desc' } },
      },
    });
    if (!product) throw new NotFoundException('Producto no encontrado');
    return product;
  }

  async create(dto: any, actorId: string) {
    const existing = await this.prisma.product.findUnique({ where: { sku: dto.sku.trim() } });
    if (existing) throw new BadRequestException('Ya existe un producto con ese SKU');

    const product = await this.prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          sku: dto.sku.trim(),
          name: dto.name.trim(),
          brand: dto.brand?.trim() || 'Joya Colonial',
          rumType: dto.rumType.trim(),
          presentation: dto.presentation || 'BOTELLA',
          netContentMl: Number(dto.netContentMl || 700),
          bottlesPerBox: Number(dto.bottlesPerBox || 1),
          description: dto.description || null,
          isInitial: false,
          isActive: true,
        },
      });

      await tx.productTechnicalSheet.create({
        data: {
          productId: created.id,
          commercialName: created.name,
          brand: created.brand,
          rumType: created.rumType,
          presentation:
            created.presentation === 'CAJA'
              ? `Caja (${created.bottlesPerBox} botellas)`
              : 'Botella individual',
          netContent: `${created.netContentMl} ml`,
          bottlesPerBox: String(created.bottlesPerBox),
          sku: created.sku,
        },
      });

      await tx.inventory.create({
        data: {
          productId: created.id,
          boxes: 0,
          looseBottles: 0,
          totalEquivalentBottles: 0,
          minStockAlert: 12,
        },
      });

      await tx.priceList.create({
        data: {
          productId: created.id,
          wholesalePrice: Number(dto.wholesalePrice || 0),
          retailPrice: Number(dto.retailPrice || 0),
          currency: 'USD',
          reason: 'Precio inicial de creación',
          updatedById: actorId,
          isActive: true,
        },
      });

      return created;
    });

    await this.audit.log({
      userId: actorId,
      action: 'CREATE_PRODUCT',
      entity: 'products',
      entityId: product.id,
      newValues: product,
    });

    return this.findOne(product.id);
  }

  async update(id: string, dto: any, actorId: string) {
    const prev = await this.findOne(id);
    const updated = await this.prisma.product.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.brand !== undefined ? { brand: dto.brand.trim() } : {}),
        ...(dto.rumType !== undefined ? { rumType: dto.rumType.trim() } : {}),
        ...(dto.presentation !== undefined ? { presentation: dto.presentation } : {}),
        ...(dto.netContentMl !== undefined ? { netContentMl: Number(dto.netContentMl) } : {}),
        ...(dto.bottlesPerBox !== undefined ? { bottlesPerBox: Number(dto.bottlesPerBox) } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.isActive !== undefined ? { isActive: Boolean(dto.isActive) } : {}),
      },
    });

    await this.audit.log({
      userId: actorId,
      action: 'UPDATE_PRODUCT',
      entity: 'products',
      entityId: id,
      previousValues: prev,
      newValues: updated,
    });

    return this.findOne(id);
  }

  async addImage(productId: string, filePath: string, fileName: string, isPrimary: boolean, actorId: string) {
    await this.findOne(productId);
    if (isPrimary) {
      await this.prisma.productImage.updateMany({
        where: { productId },
        data: { isPrimary: false },
      });
    }
    const img = await this.prisma.productImage.create({
      data: { productId, filePath, fileName, isPrimary, uploadedById: actorId },
    });
    await this.audit.log({
      userId: actorId,
      action: 'UPLOAD_PRODUCT_IMAGE',
      entity: 'product_images',
      entityId: img.id,
      newValues: { productId, filePath },
    });
    return img;
  }

  async updateTechnicalSheet(productId: string, dto: any, actorId: string) {
    await this.findOne(productId);
    const clean = (v: unknown) => (v === '' || v === undefined ? null : String(v));

    const sheet = await this.prisma.productTechnicalSheet.upsert({
      where: { productId },
      update: {
        ...(dto.commercialName !== undefined ? { commercialName: clean(dto.commercialName) } : {}),
        ...(dto.brand !== undefined ? { brand: clean(dto.brand) } : {}),
        ...(dto.rumType !== undefined ? { rumType: clean(dto.rumType) } : {}),
        ...(dto.presentation !== undefined ? { presentation: clean(dto.presentation) } : {}),
        ...(dto.netContent !== undefined ? { netContent: clean(dto.netContent) } : {}),
        ...(dto.bottlesPerBox !== undefined ? { bottlesPerBox: clean(dto.bottlesPerBox) } : {}),
        ...(dto.alcoholGrade !== undefined ? { alcoholGrade: clean(dto.alcoholGrade) } : {}),
        ...(dto.originCountry !== undefined ? { originCountry: clean(dto.originCountry) } : {}),
        ...(dto.manufacturer !== undefined ? { manufacturer: clean(dto.manufacturer) } : {}),
        ...(dto.description !== undefined ? { description: clean(dto.description) } : {}),
        ...(dto.ingredients !== undefined ? { ingredients: clean(dto.ingredients) } : {}),
        ...(dto.labelingInfo !== undefined ? { labelingInfo: clean(dto.labelingInfo) } : {}),
        ...(dto.storageConditions !== undefined ? { storageConditions: clean(dto.storageConditions) } : {}),
        ...(dto.containerFeatures !== undefined ? { containerFeatures: clean(dto.containerFeatures) } : {}),
        ...(dto.barcode !== undefined ? { barcode: clean(dto.barcode) } : {}),
        ...(dto.sku !== undefined ? { sku: clean(dto.sku) } : {}),
        ...(dto.observations !== undefined ? { observations: clean(dto.observations) } : {}),
        ...(dto.pdfPath !== undefined ? { pdfPath: dto.pdfPath } : {}),
        updatedById: actorId,
      },
      create: {
        productId,
        commercialName: clean(dto.commercialName),
        brand: clean(dto.brand),
        rumType: clean(dto.rumType),
        presentation: clean(dto.presentation),
        netContent: clean(dto.netContent),
        bottlesPerBox: clean(dto.bottlesPerBox),
        alcoholGrade: clean(dto.alcoholGrade),
        originCountry: clean(dto.originCountry),
        manufacturer: clean(dto.manufacturer),
        description: clean(dto.description),
        ingredients: clean(dto.ingredients),
        labelingInfo: clean(dto.labelingInfo),
        storageConditions: clean(dto.storageConditions),
        containerFeatures: clean(dto.containerFeatures),
        barcode: clean(dto.barcode),
        sku: clean(dto.sku),
        observations: clean(dto.observations),
        pdfPath: dto.pdfPath ?? null,
        updatedById: actorId,
      },
    });

    await this.audit.log({
      userId: actorId,
      action: 'UPDATE_TECHNICAL_SHEET',
      entity: 'product_technical_sheets',
      entityId: sheet.id,
      newValues: sheet,
    });

    return sheet;
  }
}
