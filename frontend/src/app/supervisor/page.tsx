'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DollarSign, FileText, Users, Wallet } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { AppShell } from '@/components/AppShell';
import { KpiCard, StatusBadge } from '@/components/ui';
import { apiFetch } from '@/lib/api';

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
              value={`$${Number(data.salesMonth).toFixed(2)}`}
              sub={`Hoy: $${Number(data.salesToday).toFixed(2)}`}
              icon={<DollarSign className="w-4 h-4" />}
            />
            <KpiCard
              label="Total Cobrado (Efectivo)"
              value={`$${Number(data.totalCollected).toFixed(2)}`}
              sub={`Facturado histórico: $${Number(data.totalBilled).toFixed(2)}`}
              tone="green"
              icon={<Wallet className="w-4 h-4" />}
            />
            <KpiCard
              label="Por Cobrar"
              value={`$${Number(data.totalReceivable).toFixed(2)}`}
              sub={`Vencido: $${Number(data.overdueAmount).toFixed(2)}`}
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
            <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5">
              <h2 className="text-sm font-semibold text-[#DDBB75] mb-4">Ventas por Producto (USD)</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.salesByProduct}>
                    <XAxis dataKey="name" stroke="#A99B8D" fontSize={10} />
                    <YAxis stroke="#A99B8D" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#2B180E', borderColor: '#C6A15B', borderRadius: '12px' }}
                    />
                    <Bar dataKey="total" radius={[8, 8, 0, 0]}>
                      {(data.salesByProduct || []).map((_: any, idx: number) => (
                        <Cell key={idx} fill={idx % 2 === 0 ? '#C6A15B' : '#DDBB75'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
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
                      <span className="text-sm font-bold text-[#DDBB75]">${Number(s.total).toFixed(2)}</span>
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
                      <td className="py-2.5 text-right font-semibold text-[#DDBB75]">${Number(n.total).toFixed(2)}</td>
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
