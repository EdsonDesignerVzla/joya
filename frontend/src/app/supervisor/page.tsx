'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DollarSign, FileText, Users, Wallet } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { InventoryPiePanel, SalesByProductPiePanel } from '@/components/ProductPiePanels';
import { KpiCard, StatusBadge } from '@/components/ui';
import { apiFetch, formatUsd } from '@/lib/api';

export default function SupervisorDashboard() {
  const [data, setData] = useState<any>(null);
  const [invSummary, setInvSummary] = useState<any>(null);

  useEffect(() => {
    apiFetch('/analytics/supervisor').then(setData).catch(() => {});
    apiFetch('/inventory').then(setInvSummary).catch(() => {});
  }, []);

  return (
    <AppShell allowedRoles={['SUPERVISOR', 'ADMIN_MASTER']} title="Dashboard de Ventas">
      {!data ? (
        <p className="text-sm text-[#A99B8D]">Cargando indicadores de ventas...</p>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Ventas del Mes (Facturado)"
              value={formatUsd(data.salesMonth)}
              sub={`Hoy: ${formatUsd(data.salesToday)}`}
              icon={<DollarSign className="w-4 h-4" />}
            />
            <KpiCard
              label="Total Cobrado (Efectivo)"
              value={formatUsd(data.totalCollected)}
              sub={`Facturado histórico: ${formatUsd(data.totalBilled)}`}
              tone="green"
              icon={<Wallet className="w-4 h-4" />}
            />
            <KpiCard
              label="Por Cobrar"
              value={formatUsd(data.totalReceivable)}
              sub={`Vencido: ${formatUsd(data.overdueAmount)}`}
              tone={data.overdueAmount > 0 ? 'red' : 'orange'}
              icon={<FileText className="w-4 h-4" />}
            />
            <KpiCard
              label="Clientes Activos"
              value={data.activeCustomers}
              sub={`${data.newCustomersMonth} nuevo(s) este mes`}
              tone="neutral"
              icon={<Users className="w-4 h-4" />}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <SalesByProductPiePanel salesByProduct={data.salesByProduct || []} />

            <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5">
              <h2 className="text-sm font-semibold text-[#DDBB75] mb-4">Ventas por Vendedor</h2>
              {data.salesBySeller.length === 0 ? (
                <p className="text-xs text-[#A99B8D]">Sin ventas registradas aún.</p>
              ) : (
                <div className="space-y-3">
                  {data.salesBySeller.map((s: any) => (
                    <div key={s.name} className="flex items-center justify-between p-3 rounded-xl bg-[#2B180E]">
                      <div>
                        <p className="text-sm font-medium text-white">{s.name}</p>
                        <p className="text-xs text-[#A99B8D]">{s.count} nota(s)</p>
                      </div>
                      <span className="text-sm font-bold text-[#DDBB75]">{formatUsd(s.total)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {invSummary && (
            <InventoryPiePanel inventoryItems={invSummary.items || []} detailHref="/supervisor/inventario" />
          )}

          <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-[#DDBB75]">Últimas Notas de Entrega</h2>
              <Link href="/supervisor/ventas" className="text-xs text-[#C6A15B] hover:underline">
                Ver todas
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-[#A99B8D] border-b border-[#C6A15B]/15">
                  <tr>
                    <th className="py-2">N° Nota</th>
                    <th className="py-2">Cliente</th>
                    <th className="py-2">Vendedor</th>
                    <th className="py-2">Fecha</th>
                    <th className="py-2 text-right">Monto</th>
                    <th className="py-2 text-right">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C6A15B]/10">
                  {data.recentNotes.map((n: any) => (
                    <tr key={n.id}>
                      <td className="py-2.5 font-semibold text-white">{n.correlative}</td>
                      <td className="py-2.5 text-[#E8E1D7]">{n.customer.businessName}</td>
                      <td className="py-2.5 text-[#A99B8D]">{n.seller.fullName}</td>
                      <td className="py-2.5 text-[#A99B8D]">{new Date(n.issuedAt).toLocaleDateString('es-VE')}</td>
                      <td className="py-2.5 text-right font-semibold text-[#DDBB75]">{formatUsd(n.total)}</td>
                      <td className="py-2.5 text-right">
                        <StatusBadge status={n.accountReceivable?.status || n.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
