import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class JoyascoreService {
  constructor(private readonly prisma: PrismaService) {}

  async recalculate(customerId: string) {
    const settings = await this.prisma.companySettings.findUnique({ where: { id: 'default' } });
    const cfg = (settings?.joyascoreConfig as Record<string, number>) || {
      punctualityWeight: 50,
      frequencyWeight: 20,
      volumeWeight: 20,
      complianceWeight: 10,
      volumeTarget90Days: 60,
      frequencyTarget90Days: 3,
    };

    const notes = await this.prisma.deliveryNote.findMany({
      where: { customerId, status: 'CONFIRMADA' },
      include: {
        items: true,
        accountReceivable: {
          include: { payments: { where: { status: 'CONFIRMADO' }, orderBy: { paymentDate: 'desc' } } },
        },
      },
    });

    if (notes.length === 0) {
      const rep = await this.prisma.customerReputation.upsert({
        where: { customerId },
        update: {
          score: null,
          classification: 'SIN_HISTORIAL',
          punctualityScore: null,
          frequencyScore: null,
          volumeScore: null,
          complianceScore: null,
          lastCalculatedAt: new Date(),
        },
        create: {
          customerId,
          score: null,
          classification: 'SIN_HISTORIAL',
        },
      });
      return rep;
    }

    // 1. Punctuality (50%)
    let punctualitySum = 0;
    let punctualityWeightTotal = 0;
    const now = new Date();

    for (const note of notes) {
      const ar = note.accountReceivable;
      if (!ar) continue;
      const amount = Number(note.total);
      let pts = 100;

      if (ar.status === 'PAGADA' && ar.payments.length > 0) {
        const lastPaymentDate = ar.payments[0].paymentDate;
        const diffDays = Math.floor(
          (lastPaymentDate.getTime() - ar.dueDate.getTime()) / (1000 * 60 * 60 * 24),
        );
        if (diffDays <= 0) pts = 100;
        else if (diffDays <= 5) pts = 80;
        else if (diffDays <= 15) pts = 60;
        else if (diffDays <= 30) pts = 30;
        else pts = 0;
      } else if (note.items.length === 0 && Number(ar.balance) > 0) {
        // Inherited historical debt still unpaid counts as overdue/bad punctuality
        pts = 0;
      } else if (ar.dueDate < now && Number(ar.balance) > 0) {
        const diffDays = Math.floor((now.getTime() - ar.dueDate.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays <= 5) pts = 80;
        else if (diffDays <= 15) pts = 60;
        else if (diffDays <= 30) pts = 30;
        else pts = 0;
      }

      punctualitySum += pts * amount;
      punctualityWeightTotal += amount;
    }

    const punctualityScore =
      punctualityWeightTotal > 0 ? Math.round((punctualitySum / punctualityWeightTotal) * 10) / 10 : 100;

    // 2. Frequency last 90 days (20%) - exclude inherited debts without items
    const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    const recentNotes = notes.filter((n) => n.issuedAt >= ninetyDaysAgo && n.items.length > 0);
    const freqTarget = cfg.frequencyTarget90Days || 3;
    const frequencyScore = Math.min(100, Math.round((recentNotes.length / freqTarget) * 1000) / 10);

    // 3. Volume last 90 days in equivalent bottles (20%)
    const recentBottles = recentNotes.reduce(
      (sum, n) => sum + n.items.reduce((s, it) => s + it.equivalentBottles, 0),
      0,
    );
    const volTarget = cfg.volumeTarget90Days || 60;
    const volumeScore = Math.min(100, Math.round((recentBottles / volTarget) * 1000) / 10);

    // 4. Historical compliance (10%): % of obligations 100% PAGADA
    const paidCount = notes.filter((n) => n.accountReceivable?.status === 'PAGADA').length;
    const complianceScore = Math.round((paidCount / notes.length) * 1000) / 10;

    const totalWeight =
      (cfg.punctualityWeight ?? 50) +
      (cfg.frequencyWeight ?? 20) +
      (cfg.volumeWeight ?? 20) +
      (cfg.complianceWeight ?? 10);

    const rawScore =
      (punctualityScore * (cfg.punctualityWeight ?? 50) +
        frequencyScore * (cfg.frequencyWeight ?? 20) +
        volumeScore * (cfg.volumeWeight ?? 20) +
        complianceScore * (cfg.complianceWeight ?? 10)) /
      (totalWeight || 100);

    const score = Math.round(rawScore * 10) / 10;

    let classification = 'RIESGOSO';
    if (score >= 90) classification = 'EXCELENTE';
    else if (score >= 75) classification = 'MUY_BUENO';
    else if (score >= 60) classification = 'BUENO';
    else if (score >= 40) classification = 'REGULAR';

    const rep = await this.prisma.customerReputation.upsert({
      where: { customerId },
      update: {
        score,
        classification,
        punctualityScore,
        frequencyScore,
        volumeScore,
        complianceScore,
        lastCalculatedAt: new Date(),
      },
      create: {
        customerId,
        score,
        classification,
        punctualityScore,
        frequencyScore,
        volumeScore,
        complianceScore,
      },
    });

    await this.prisma.reputationHistory.create({
      data: {
        customerId,
        score,
        classification,
        details: {
          punctualityScore,
          frequencyScore,
          volumeScore,
          complianceScore,
          recentNotesCount: recentNotes.length,
          recentBottles,
          totalNotes: notes.length,
          paidCount,
        },
      },
    });

    return rep;
  }
}
