'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DollarSign, FileText, Package, PieChart as PieIcon, Users, Wallet } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { AppShell } from '@/components/AppShell';
import { KpiCard, StatusBadge } from '@/components/ui';
import { apiFetch, formatUsd } from '@/lib/api';

const PIE_COLORS = ['#DDBB75', '#239B68', '#E89A3C', '#C6A15B', '#60A5FA', '#A78BFA'];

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
            {/* Gráfico de Torta: Ventas por Producto */}
            <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 space-y-4">
              {(() => {
                const sorted = [...(data.salesByProduct || [])].sort((a, b) => Number(b.total) - Number(a.total));
                const grandTotal = sorted.reduce((s, p) => s + Number(p.total || 0), 0);
                const totalBottles = sorted.reduce((s, p) => s + Number(p.bottles || 0), 0);
                const activeSlices = sorted.filter((p) => Number(p.total || 0) > 0);

                return (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold text-[#DDBB75] flex items-center gap-2">
                        <PieIcon className="w-4 h-4" /> Ventas por Producto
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

                    {activeSlices.length === 0 ? (
                      <p className="text-xs text-[#A99B8D] py-10 text-center">
                        Sin ventas registradas aún para graficar.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                        <div className="h-56">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={activeSlices}
                                dataKey="total"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                innerRadius={48}
                                outerRadius={82}
                                paddingAngle={3}
                              >
                                {activeSlices.map((_: any, idx: number) => (
                                  <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                                ))}
                              </Pie>
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: '#2B180E',
                                  borderColor: '#C6A15B',
                                  borderRadius: '12px',
                                  fontSize: '12px',
                                  color: '#FFFFFF',
                                }}
                                formatter={(value: any) => formatUsd(value)}
                              />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>

                        <div className="space-y-2">
                          {sorted.map((p: any, idx: number) => {
                            const amount = Number(p.total || 0);
                            const pct = grandTotal > 0 ? (amount / grandTotal) * 100 : 0;
                            const color =
                              amount > 0
                                ? PIE_COLORS[activeSlices.findIndex((a) => a.name === p.name) % PIE_COLORS.length]
                                : '#5C4636';
                            return (
                              <div key={p.name || idx} className="p-2.5 rounded-xl bg-[#2B180E] flex items-center justify-between gap-2 text-xs">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                                  <span className="text-white truncate">{p.name}</span>
                                </div>
                                <div className="text-right shrink-0">
                                  <span className="font-bold text-[#DDBB75] block">{formatUsd(amount)}</span>
                                  <span className="text-[10px] text-[#A99B8D]">
                                    {Number(p.bottles || 0)} bot. • {pct.toFixed(0)}%
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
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
            <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 space-y-4">
              {(() => {
                const items = invSummary.items || [];
                const totalStockBottles = items.reduce((s: number, it: any) => s + Number(it.totalEquivalentBottles || 0), 0);
                const pieData = items
                  .filter((it: any) => Number(it.totalEquivalentBottles || 0) > 0)
                  .map((it: any) => ({
                    name: it.product.name,
                    value: Number(it.totalEquivalentBottles || 0),
                  }));

                return (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold text-[#DDBB75] flex items-center gap-2">
                        <Package className="w-4 h-4" /> Inventario Disponible en Almacén
                      </h2>
                      <div className="flex items-center gap-3">
                        <span className="text-xs px-2.5 py-1 rounded-full bg-[#2B180E] text-[#E8E1D7] border border-[#C6A15B]/20">
                          Total: {totalStockBottles} bot. equiv.
                        </span>
                        <Link href="/supervisor/inventario" className="text-xs text-[#C6A15B] hover:underline">
                          Ver detalle
                        </Link>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                      <div className="lg:col-span-5 h-56">
                        {pieData.length === 0 ? (
                          <p className="text-xs text-[#A99B8D] py-16 text-center">
                            Almacén sin stock disponible (0 unidades).
                          </p>
                        ) : (
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={pieData}
                                dataKey="value"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                innerRadius={48}
                                outerRadius={82}
                                paddingAngle={3}
                              >
                                {pieData.map((_: any, idx: number) => (
                                  <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                                ))}
                              </Pie>
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: '#2B180E',
                                  borderColor: '#C6A15B',
                                  borderRadius: '12px',
                                  fontSize: '12px',
                                  color: '#FFFFFF',
                                }}
                                formatter={(val: any) => `${val} bot. equiv.`}
                              />
                            </PieChart>
                          </ResponsiveContainer>
                        )}
                      </div>

                      <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        {items.map((inv: any, idx: number) => {
                          const eq = Number(inv.totalEquivalentBottles || 0);
                          const pct = totalStockBottles > 0 ? (eq / totalStockBottles) * 100 : 0;
                          const pieIdx = pieData.findIndex((p: any) => p.name === inv.product.name);
                          const color = pieIdx >= 0 ? PIE_COLORS[pieIdx % PIE_COLORS.length] : '#5C4636';
                          return (
                            <div key={inv.id} className="p-3 rounded-xl bg-[#2B180E] flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                                <span className="text-white font-medium truncate">{inv.product.name}</span>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="text-[#DDBB75] font-bold block">
                                  {inv.product.presentation === 'CAJA' ? `${inv.boxes} cajas` : `${inv.looseBottles} bot.`}
                                </span>
                                <span className="text-[10px] text-[#A99B8D]">
                                  {eq} bot. ({pct.toFixed(0)}%)
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                );
              })()}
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
