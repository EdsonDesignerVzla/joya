import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';

@Injectable()
export class MarketingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listMaterials() {
    return this.prisma.marketingMaterial.findMany({ orderBy: { name: 'asc' } });
  }

  async getDashboard() {
    const [totalCustomers, popItems, recentVisits, recentPhotos] = await Promise.all([
      this.prisma.customer.count({ where: { isActive: true, deletedAt: null } }),
      this.prisma.customerMarketing.findMany({
        include: { material: true, customer: { select: { id: true, businessName: true } } },
      }),
      this.prisma.customerVisit.findMany({
        where: { visitType: 'MERCADEO' },
        include: {
          customer: { select: { id: true, businessName: true } },
          user: { select: { id: true, fullName: true } },
          marketingPhotos: true,
        },
        orderBy: { visitedAt: 'desc' },
        take: 25,
      }),
      this.prisma.marketingPhoto.findMany({
        include: { customer: { select: { id: true, businessName: true } } },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
    ]);

    const activePop = popItems.filter((p) => p.exists && p.status === 'ACTIVO').length;
    const deterioratedPop = popItems.filter((p) => p.exists && p.status === 'DETERIORADO').length;
    const pendingPop = popItems.filter((p) => p.status === 'PENDIENTE_INSTALACION').length;

    return {
      totalCustomers,
      activePop,
      deterioratedPop,
      pendingPop,
      recentVisits,
      recentPhotos,
    };
  }

  async upsertCustomerPop(
    customerId: string,
    dto: {
      materialId: string;
      exists: boolean;
      quantity: number;
      status: string;
      installationDate?: string;
      observations?: string;
    },
    actorId: string,
  ) {
    const customer = await this.prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) throw new NotFoundException('Cliente no encontrado');

    const item = await this.prisma.customerMarketing.upsert({
      where: { customerId_materialId: { customerId, materialId: dto.materialId } },
      update: {
        exists: Boolean(dto.exists),
        quantity: Number(dto.quantity || 0),
        status: dto.status || 'ACTIVO',
        installationDate: dto.installationDate ? new Date(dto.installationDate) : null,
        observations: dto.observations || null,
        updatedById: actorId,
      },
      create: {
        customerId,
        materialId: dto.materialId,
        exists: Boolean(dto.exists),
        quantity: Number(dto.quantity || 0),
        status: dto.status || 'ACTIVO',
        installationDate: dto.installationDate ? new Date(dto.installationDate) : null,
        observations: dto.observations || null,
        updatedById: actorId,
      },
      include: { material: true },
    });

    await this.audit.log({
      userId: actorId,
      action: 'UPSERT_MARKETING_POP',
      entity: 'customer_marketing',
      entityId: item.id,
      newValues: item,
    });

    return item;
  }

  async recordVisit(
    customerId: string,
    dto: { latitude?: number; longitude?: number; observations?: string },
    actorId: string,
  ) {
    const customer = await this.prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) throw new NotFoundException('Cliente no encontrado');

    const visit = await this.prisma.customerVisit.create({
      data: {
        customerId,
        userId: actorId,
        visitType: 'MERCADEO',
        latitude: dto.latitude !== undefined ? Number(dto.latitude) : null,
        longitude: dto.longitude !== undefined ? Number(dto.longitude) : null,
        observations: dto.observations || null,
      },
    });

    if (dto.latitude !== undefined && dto.longitude !== undefined) {
      await this.prisma.customerLocation.create({
        data: {
          customerId,
          latitude: Number(dto.latitude),
          longitude: Number(dto.longitude),
          recordedById: actorId,
          notes: 'Ubicación registrada durante visita de mercadeo',
        },
      });
    }

    await this.audit.log({
      userId: actorId,
      action: 'RECORD_MARKETING_VISIT',
      entity: 'customer_visits',
      entityId: visit.id,
      newValues: visit,
    });

    return visit;
  }

  async uploadPhoto(
    customerId: string,
    dto: { category?: string; visitId?: string; customerMarketingId?: string },
    file: Express.Multer.File,
    actorId: string,
  ) {
    return this.prisma.marketingPhoto.create({
      data: {
        customerId,
        visitId: dto.visitId || null,
        customerMarketingId: dto.customerMarketingId || null,
        category: dto.category || 'VISITA',
        filePath: `/uploads/marketing/${file.filename}`,
        fileName: file.originalname,
        uploadedById: actorId,
      },
    });
  }
}
