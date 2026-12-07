import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from '../auth/decorators/current-user.decorator.js';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSellerDashboard(user: AuthUser) {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const sevenDaysAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const [notes, customers, receivables] = await Promise.all([
      this.prisma.deliveryNote.findMany({
        where: { sellerId: user.id, status: 'CONFIRMADA' },
        include: {
          customer: { select: { id: true, businessName: true } },
          accountReceivable: { select: { status: true, balance: true, dueDate: true } },
        },
        orderBy: { issuedAt: 'desc' },
      }),
      this.prisma.customer.findMany({
        where: { sellerId: user.id, deletedAt: null },
        include: { reputation: true },
      }),
      this.prisma.accountsReceivable.findMany({
        where: {
          deliveryNote: { sellerId: user.id },
          status: { in: ['PENDIENTE', 'ABONO_PARCIAL', 'VENCIDA'] },
        },
        include: { customer: { select: { id: true, businessName: true } }, deliveryNote: { select: { correlative: true } } },
        orderBy: { dueDate: 'asc' },
      }),
    ]);

    const salesToday = notes
      .filter((n) => n.issuedAt >= startOfDay)
      .reduce((s, n) => s + Number(n.total), 0);

    const salesMonth = notes
      .filter((n) => n.issuedAt >= startOfMonth)
      .reduce((s, n) => s + Number(n.total), 0);

    const totalReceivable = receivables.reduce((s, r) => s + Number(r.balance), 0);
    const customersWithDebt = new Set(receivables.map((r) => r.customerId)).size;

    const paidNotes = notes.filter((n) => n.accountReceivable?.status === 'PAGADA').length;
    const overdueNotes = notes.filter(
      (n) =>
        n.accountReceivable &&
        n.accountReceivable.status !== 'PAGADA' &&
        n.accountReceivable.dueDate < now,
    ).length;
    const pendingNotes = notes.length - paidNotes;

    const scoredCustomers = customers.filter((c) => c.reputation?.score !== null && c.reputation?.score !== undefined);
    const avgJoyascore =
      scoredCustomers.length > 0
        ? Math.round(
            scoredCustomers.reduce((s, c) => s + (c.reputation?.score || 0), 0) / scoredCustomers.length,
          )
        : null;

    // 7-day chart
    const dailyMap = new Map<string, number>();
    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo.getTime() + i * 24 * 60 * 60 * 1000);
      dailyMap.set(d.toISOString().slice(0, 10), 0);
    }
    for (const n of notes) {
      if (n.issuedAt >= sevenDaysAgo) {
        const key = n.issuedAt.toISOString().slice(0, 10);
        if (dailyMap.has(key)) dailyMap.set(key, (dailyMap.get(key) || 0) + Number(n.total));
      }
    }

    const salesChart = Array.from(dailyMap.entries()).map(([date, amount]) => ({
      date: date.slice(5),
      amount: Math.round(amount * 100) / 100,
    }));

    return {
      salesToday,
      salesMonth,
      registeredCustomers: customers.length,
      activeCustomers: customers.filter((c) => c.isActive).length,
      customersWithDebt,
      totalReceivable,
      notesIssued: notes.length,
      notesPaid: paidNotes,
      notesPending: pendingNotes,
      notesOverdue: overdueNotes,
      avgJoyascore,
      salesChart,
      pendingReceivables: receivables.slice(0, 8),
      recentNotes: notes.slice(0, 8),
    };
  }

  async getSupervisorDashboard() {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [notes, payments, receivables, customers, products] = await Promise.all([
      this.prisma.deliveryNote.findMany({
        where: { status: 'CONFIRMADA' },
        include: {
          seller: { select: { id: true, fullName: true } },
          customer: { select: { id: true, businessName: true } },
          items: { include: { product: { select: { id: true, name: true, rumType: true } } } },
          accountReceivable: true,
        },
        orderBy: { issuedAt: 'desc' },
      }),
      this.prisma.payment.findMany({
        where: { status: 'CONFIRMADO' },
        orderBy: { paymentDate: 'desc' },
      }),
      this.prisma.accountsReceivable.findMany({
        where: { status: { in: ['PENDIENTE', 'ABONO_PARCIAL', 'VENCIDA'] } },
      }),
      this.prisma.customer.findMany({ where: { deletedAt: null } }),
      this.prisma.product.findMany({ where: { isActive: true } }),
    ]);

    const salesToday = notes
      .filter((n) => n.issuedAt >= startOfDay)
      .reduce((s, n) => s + Number(n.total), 0);

    const salesMonth = notes
      .filter((n) => n.issuedAt >= startOfMonth)
      .reduce((s, n) => s + Number(n.total), 0);

    const totalBilled = notes.reduce((s, n) => s + Number(n.total), 0);
    const totalCollected = payments.reduce((s, p) => s + Number(p.amount), 0);
    const totalReceivable = receivables.reduce((s, r) => s + Number(r.balance), 0);
    const overdueAmount = receivables
      .filter((r) => r.dueDate < now)
      .reduce((s, r) => s + Number(r.balance), 0);

    // By Seller
    const sellerMap = new Map<string, { name: string; total: number; count: number }>();
    for (const n of notes) {
      const curr = sellerMap.get(n.sellerId) || { name: n.seller.fullName, total: 0, count: 0 };
      curr.total += Number(n.total);
      curr.count += 1;
      sellerMap.set(n.sellerId, curr);
    }

    // By Product
    const prodMap = new Map<string, { name: string; total: number; bottles: number }>();
    for (const p of products) {
      prodMap.set(p.id, { name: p.name, total: 0, bottles: 0 });
    }
    for (const n of notes) {
      for (const it of n.items) {
        const curr = prodMap.get(it.productId) || { name: it.product.name, total: 0, bottles: 0 };
        curr.total += Number(it.subtotal);
        curr.bottles += it.equivalentBottles;
        prodMap.set(it.productId, curr);
      }
    }

    return {
      salesToday,
      salesMonth,
      totalBilled,
      totalCollected,
      totalReceivable,
      overdueAmount,
      activeCustomers: customers.filter((c) => c.isActive).length,
      newCustomersMonth: customers.filter((c) => c.createdAt >= startOfMonth).length,
      notesCount: notes.length,
      salesBySeller: Array.from(sellerMap.values()),
      salesByProduct: Array.from(prodMap.values()),
      recentNotes: notes.slice(0, 10),
    };
  }

  async getOwnerDashboard(months = 6, dateStr?: string) {
    const now = new Date();
    const toLocalYmd = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const minDateStr = '2026-11-27';
    const todayStr = toLocalYmd(now);
    const selectedDate =
      dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr) && dateStr >= minDateStr ? dateStr : todayStr;

    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const periodStart = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);

    const [notes, payments, receivables, customers, customerList, merchandisers, inventory, products] = await Promise.all([
      this.prisma.deliveryNote.findMany({
        where: { status: 'CONFIRMADA' },
        include: {
          seller: { select: { id: true, fullName: true } },
          customer: { select: { businessName: true } },
          items: { include: { product: { select: { name: true, presentation: true } } } },
        },
        orderBy: { issuedAt: 'asc' },
      }),
      this.prisma.payment.findMany({
        where: { status: 'CONFIRMADO' },
        include: {
          deliveryNote: { select: { correlative: true } },
          customer: { select: { businessName: true } },
        },
        orderBy: { paymentDate: 'desc' },
      }),
      this.prisma.accountsReceivable.findMany({
        where: { status: { in: ['PENDIENTE', 'ABONO_PARCIAL', 'VENCIDA'] } },
        include: {
          customer: { select: { businessName: true } },
          deliveryNote: { select: { correlative: true } },
        },
        orderBy: { dueDate: 'asc' },
      }),
      this.prisma.customer.count({ where: { isActive: true, deletedAt: null } }),
      this.prisma.customer.findMany({
        where: { isActive: true, deletedAt: null },
        select: {
          id: true,
          businessName: true,
          rif: true,
          createdAt: true,
          sellerId: true,
          seller: { select: { id: true, fullName: true } },
          marketingItems: {
            where: { exists: true, status: 'ACTIVO' },
            select: { id: true, updatedById: true, material: { select: { name: true } } },
          },
          visits: {
            where: { visitType: 'MERCADEO' },
            select: { id: true, userId: true, visitedAt: true },
          },
          marketingPhotos: { select: { id: true, uploadedById: true } },
        },
        orderBy: { businessName: 'asc' },
      }),
      this.prisma.user.findMany({
        where: { isActive: true, role: { code: 'MERCADERISTA' } },
        select: { id: true, fullName: true },
      }),
      this.prisma.inventory.findMany({ include: { product: true } }),
      this.prisma.product.findMany({ where: { isActive: true } }),
    ]);

    const sumSince = (d: Date) =>
      notes.filter((n) => n.issuedAt >= d).reduce((s, n) => s + Number(n.total), 0);

    const totalBilled = notes.reduce((s, n) => s + Number(n.total), 0);
    const totalCollected = payments.reduce((s, p) => s + Number(p.amount), 0);
    const totalReceivable = receivables.reduce((s, r) => s + Number(r.balance), 0);
    const overdueCount = receivables.filter((r) => r.dueDate < now).length;

    // Monthly trend from November 2026 (2026-11) to November 2027 (2027-11)
    const novStart = new Date(2026, 10, 1);
    const nov2027End = new Date(2027, 10, 1);
    const monthBuckets = new Map<string, { month: string; billed: number; collected: number }>();
    const cursor = new Date(novStart.getFullYear(), novStart.getMonth(), 1);
    while (cursor <= nov2027End) {
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
      const label = cursor.toLocaleDateString('es-VE', { month: 'short', year: '2-digit' });
      monthBuckets.set(key, { month: label, billed: 0, collected: 0 });
      cursor.setMonth(cursor.getMonth() + 1);
    }
    for (const n of notes) {
      const key = `${n.issuedAt.getFullYear()}-${String(n.issuedAt.getMonth() + 1).padStart(2, '0')}`;
      const b = monthBuckets.get(key);
      if (b) b.billed += Number(n.total);
    }
    for (const p of payments) {
      const key = `${p.paymentDate.getFullYear()}-${String(p.paymentDate.getMonth() + 1).padStart(2, '0')}`;
      const b = monthBuckets.get(key);
      if (b) b.collected += Number(p.amount);
    }

    const totalBottlesSold = notes.reduce(
      (s, n) => s + n.items.reduce((si, it) => si + it.equivalentBottles, 0),
      0,
    );
    const totalBoxesSold = notes.reduce(
      (s, n) => s + n.items.reduce((si, it) => si + it.quantityBoxes, 0),
      0,
    );

    const dayNotes = notes.filter((n) => toLocalYmd(n.issuedAt) === selectedDate);
    const dayPayments = payments.filter((p) => toLocalYmd(p.paymentDate) === selectedDate);
    const salesSelectedDay = dayNotes.reduce((s, n) => s + Number(n.total), 0);
    const collectedSelectedDay = dayPayments.reduce((s, p) => s + Number(p.amount), 0);

    const summarizePayments = (list: typeof payments) =>
      list.map((p) => ({
        id: p.id,
        correlative: p.deliveryNote.correlative,
        customerName: p.customer.businessName,
        amount: Number(p.amount),
        paymentMethod: p.paymentMethod,
        paymentDate: p.paymentDate,
        bankReference: p.bankReference,
      }));

    const groupByMethod = (list: typeof payments) => {
      const map = new Map<string, number>();
      for (const p of list) {
        map.set(p.paymentMethod, (map.get(p.paymentMethod) || 0) + Number(p.amount));
      }
      return Array.from(map.entries()).map(([method, total]) => ({ method, total }));
    };

    // Bottles sold per customer (Caja Añejo = 6 bot, Caja Ultra = 4 bot, + loose bottles)
    const bottlesByCustomer = new Map<string, number>();
    for (const n of notes) {
      const noteBottles = n.items.reduce((s, it) => s + it.equivalentBottles, 0);
      bottlesByCustomer.set(n.customerId, (bottlesByCustomer.get(n.customerId) || 0) + noteBottles);
    }

    // Seller cards & Merchandiser cards
    const sellerCardsMap = new Map<
      string,
      {
        sellerName: string;
        totalCustomers: number;
        totalBilled: number;
        customers: Array<{
          id: string;
          businessName: string;
          rif: string;
          createdAt: Date;
          activated: boolean;
          bottlesSold: number;
        }>;
      }
    >();

    for (const c of customerList) {
      const key = c.sellerId || 'unassigned';
      const sellerName = c.seller?.fullName || 'Sin vendedor asignado';
      const entry = sellerCardsMap.get(key) || {
        sellerName,
        totalCustomers: 0,
        totalBilled: 0,
        customers: [],
      };
      const isActivated =
        c.marketingItems.length > 0 || c.visits.length > 0 || c.marketingPhotos.length > 0;
      entry.totalCustomers += 1;
      entry.customers.push({
        id: c.id,
        businessName: c.businessName,
        rif: c.rif,
        createdAt: c.createdAt,
        activated: isActivated,
        bottlesSold: bottlesByCustomer.get(c.id) || 0,
      });
      sellerCardsMap.set(key, entry);
    }

    for (const n of notes) {
      const entry = sellerCardsMap.get(n.sellerId);
      if (entry) entry.totalBilled += Number(n.total);
    }

    const ownerProdMap = new Map<string, { name: string; total: number; bottles: number }>();
    for (const p of products) {
      ownerProdMap.set(p.id, { name: p.name, total: 0, bottles: 0 });
    }
    for (const n of notes) {
      for (const it of n.items) {
        const curr = ownerProdMap.get(it.productId) || { name: it.product.name, total: 0, bottles: 0 };
        curr.total += Number(it.subtotal);
        curr.bottles += it.equivalentBottles;
        ownerProdMap.set(it.productId, curr);
      }
    }

    const merchandiserCards = merchandisers.map((m) => {
      const activatedCustomers = customerList.filter(
        (c) =>
          c.marketingItems.some((mi) => mi.updatedById === m.id) ||
          c.visits.some((v) => v.userId === m.id) ||
          c.marketingPhotos.some((ph) => ph.uploadedById === m.id) ||
          (merchandisers.length === 1 &&
            (c.marketingItems.length > 0 || c.visits.length > 0 || c.marketingPhotos.length > 0)),
      );
      return {
        id: m.id,
        merchandiserName: m.fullName,
        activatedPoints: activatedCustomers.length,
        popItemsCount: activatedCustomers.reduce((s, c) => s + c.marketingItems.length, 0),
        visitsCount: activatedCustomers.reduce((s, c) => s + c.visits.length, 0),
        points: activatedCustomers.map((c) => ({
          id: c.id,
          businessName: c.businessName,
          rif: c.rif,
          popCount: c.marketingItems.length,
          visitsCount: c.visits.length,
          lastVisitAt: c.visits[0]?.visitedAt || c.createdAt,
        })),
      };
    });

    return {
      selectedDate,
      minCalendarDate: minDateStr,
      salesSelectedDay,
      collectedSelectedDay,
      notesSelectedDay: dayNotes.length,
      collectedDetails: summarizePayments(payments),
      dayCollectedDetails: summarizePayments(dayPayments),
      paymentMethodTotals: groupByMethod(payments),
      dayPaymentMethodTotals: groupByMethod(dayPayments),
      billedDetails: [...notes]
        .reverse()
        .slice(0, 50)
        .map((n) => ({
          id: n.id,
          correlative: n.correlative,
          customerName: n.customer.businessName,
          sellerName: n.seller.fullName,
          issuedAt: n.issuedAt,
          total: Number(n.total),
          paymentCondition: n.paymentCondition,
        })),
      receivableDetails: receivables.map((r) => ({
        id: r.id,
        correlative: r.deliveryNote.correlative,
        customerName: r.customer.businessName,
        dueDate: r.dueDate,
        balance: Number(r.balance),
        status: r.status,
      })),
      activeCustomersDetails: customerList.map((c) => ({
        id: c.id,
        businessName: c.businessName,
        rif: c.rif,
        createdAt: c.createdAt,
        sellerName: c.seller?.fullName || 'Sin asignar',
        activated: c.marketingItems.length > 0 || c.visits.length > 0 || c.marketingPhotos.length > 0,
        bottlesSold: bottlesByCustomer.get(c.id) || 0,
      })),
      sellerCards: Array.from(sellerCardsMap.values()),
      merchandiserCards,
      salesDaily: sumSince(startOfDay),
      salesWeekly: sumSince(startOfWeek),
      salesMonthly: sumSince(startOfMonth),
      salesAnnual: sumSince(startOfYear),
      totalBilled,
      totalCollected,
      totalReceivable,
      activeCustomers: customers,
      overdueNotesCount: overdueCount,
      totalBottlesSold,
      totalBoxesSold,
      monthlyTrend: Array.from(monthBuckets.values()),
      inventorySummary: inventory,
      salesByProduct: Array.from(ownerProdMap.values()),
    };
  }

  async getJoyaIntelligence(months = 6) {
    const now = new Date();
    const periodStart = new Date(now.getFullYear(), now.getMonth() - months, 1);

    const [notes, payments, customers, inventory, products] = await Promise.all([
      this.prisma.deliveryNote.findMany({
        where: { status: 'CONFIRMADA', issuedAt: { gte: periodStart } },
        include: { items: true, customer: true },
        orderBy: { issuedAt: 'asc' },
      }),
      this.prisma.payment.findMany({
        where: { status: 'CONFIRMADO', paymentDate: { gte: periodStart } },
      }),
      this.prisma.customer.findMany({
        where: { isActive: true, deletedAt: null },
        include: {
          deliveryNotes: { where: { status: 'CONFIRMADA' }, orderBy: { issuedAt: 'desc' }, take: 1 },
          accountsReceivable: { where: { status: { in: ['PENDIENTE', 'ABONO_PARCIAL', 'VENCIDA'] } } },
        },
      }),
      this.prisma.inventory.findMany({ include: { product: true } }),
      this.prisma.product.findMany({ where: { isActive: true } }),
    ]);

    // Group by YYYY-MM
    const monthlySales = new Map<string, number>();
    for (const n of notes) {
      const k = `${n.issuedAt.getFullYear()}-${String(n.issuedAt.getMonth() + 1).padStart(2, '0')}`;
      monthlySales.set(k, (monthlySales.get(k) || 0) + Number(n.total));
    }

    const distinctMonths = monthlySales.size;
    const hasSufficientData = distinctMonths >= 3 && notes.length >= 5;

    let salesPrediction: any = null;
    if (hasSufficientData) {
      const values = Array.from(monthlySales.values());
      const avg = values.reduce((a, b) => a + b, 0) / values.length;
      const last = values[values.length - 1];
      const estimatedNextMonth = Math.round(((avg * 0.6 + last * 0.4)) * 100) / 100;
      const collectionRatio =
        notes.reduce((s, n) => s + Number(n.total), 0) > 0
          ? payments.reduce((s, p) => s + Number(p.amount), 0) /
            notes.reduce((s, n) => s + Number(n.total), 0)
          : 0;

      salesPrediction = {
        periodAnalyzedMonths: months,
        dataPointsUsed: notes.length,
        distinctMonths,
        estimatedNextMonthSales: estimatedNextMonth,
        estimatedNextMonthCollections: Math.round(estimatedNextMonth * collectionRatio * 100) / 100,
        confidenceLevel: distinctMonths >= 6 ? 82 : 65,
        marginOfErrorPercent: distinctMonths >= 6 ? 10 : 18,
        note: 'Proyección estadística basada en promedio móvil ponderado histórico (no constituye certeza).',
      };
    }

    // Smart Alerts (always computed from real DB state)
    const alerts: Array<{ severity: 'HIGH' | 'MEDIUM' | 'LOW'; category: string; message: string }> = [];

    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const inactiveCustomers = customers.filter(
      (c) => c.deliveryNotes.length === 0 || c.deliveryNotes[0].issuedAt < thirtyDaysAgo,
    );
    if (inactiveCustomers.length > 0) {
      alerts.push({
        severity: 'MEDIUM',
        category: 'Clientes Inactivos',
        message: `${inactiveCustomers.length} cliente(s) activo(s) sin compras en los últimos 30 días.`,
      });
    }

    const overdueCustomers = customers.filter((c) =>
      c.accountsReceivable.some((ar) => ar.dueDate < now && Number(ar.balance) > 0),
    );
    if (overdueCustomers.length > 0) {
      alerts.push({
        severity: 'HIGH',
        category: 'Riesgo de Cartera',
        message: `${overdueCustomers.length} cliente(s) presentan cuentas por cobrar vencidas.`,
      });
    }

    const lowStock = inventory.filter((inv) => inv.totalEquivalentBottles <= inv.minStockAlert);
    for (const inv of lowStock) {
      alerts.push({
        severity: inv.totalEquivalentBottles === 0 ? 'HIGH' : 'MEDIUM',
        category: 'Inventario Bajo',
        message: `${inv.product.name}: ${inv.totalEquivalentBottles} botellas equivalentes (alerta: ${inv.minStockAlert}).`,
      });
    }

    return {
      periodMonths: months,
      hasSufficientData,
      insufficientDataMessage: hasSufficientData
        ? null
        : 'No existe información histórica suficiente (mínimo 3 meses y 5 notas confirmadas) para realizar una estimación confiable.',
      salesPrediction,
      alerts,
      totalProducts: products.length,
    };
  }
}
