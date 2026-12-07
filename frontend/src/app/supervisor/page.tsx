'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DollarSign, FileText, Package, Users, Wallet } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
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
            <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 space-y-4">
              {(() => {
                const sorted = [...(data.salesByProduct || [])].sort((a, b) => Number(b.total) - Number(a.total));
                const grandTotal = sorted.reduce((s, p) => s + Number(p.total || 0), 0);
                const totalBottles = sorted.reduce((s, p) => s + Number(p.bottles || 0), 0);
                return (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold text-[#DDBB75] flex items-center gap-2">
                        <Package className="w-4 h-4" /> Ventas por Producto
                      </h2>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="px-2.5 py-1 rounded-full bg-[#2B180E] text-[#E8E1D7] border border-[#C6A15B]/20">
                          {totalBottles} bot. equiv.
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-[#C6A15B]/15 text-[#DDBB75] font-semibold border border-[#C6A15B]/30">
                          {formatUsd(grandTotal)}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {sorted.map((p: any, idx: number) => {
                        const amount = Number(p.total || 0);
                        const pct = grandTotal > 0 ? (amount / grandTotal) * 100 : 0;
                        return (
                          <div key={p.name || idx} className="p-3 rounded-xl bg-[#2B180E] space-y-2">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-medium text-white">{p.name}</span>
                              <div className="flex items-center gap-2.5 shrink-0">
                                <span className="text-[#A99B8D]">{Number(p.bottles || 0)} bot.</span>
                                <span className="font-bold text-[#DDBB75]">{formatUsd(amount)}</span>
                                <span className="text-[11px] font-semibold text-[#239B68] w-11 text-right">
                                  {pct.toFixed(0)}%
                                </span>
                              </div>
                            </div>
                            <div className="h-2 rounded-full bg-[#352115] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#C6A15B] to-[#DDBB75] transition-all"
                                style={{ width: `${Math.max(pct, amount > 0 ? 4 : 0)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                );
              })()}
            </div>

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
            <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-[#DDBB75]">Inventario Disponible</h2>
                <Link href="/supervisor/inventario" className="text-xs text-[#C6A15B] hover:underline">
                  Ver detalle
                </Link>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                {invSummary.items.map((inv: any) => (
                  <div key={inv.id} className="p-3 rounded-xl bg-[#2B180E] flex items-center justify-between">
                    <span className="text-white font-medium truncate mr-2">{inv.product.name}</span>
                    <span className="text-[#DDBB75] font-bold shrink-0">
                      {inv.product.presentation === 'CAJA' ? `${inv.boxes} cajas` : `${inv.looseBottles} bot.`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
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
