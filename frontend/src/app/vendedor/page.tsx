'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  DollarSign,
  FilePlus2,
  FileText,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { AppShell } from '@/components/AppShell';
import { JoyascoreBadge, KpiCard, StatusBadge } from '@/components/ui';
import { apiFetch } from '@/lib/api';

export default function VendedorDashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/analytics/seller')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell allowedRoles={['VENDEDOR', 'SUPERVISOR', 'ADMIN_MASTER']} title="Mi Dashboard">
      {loading ? (
        <div className="text-sm text-[#A99B8D]">Cargando indicadores...</div>
      ) : !data ? (
        <div className="text-sm text-[#D9534F]">No se pudo cargar el dashboard.</div>
      ) : (
        <div className="space-y-6">
          {/* Quick Actions (Mobile-first) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Link
              href="/vendedor/nueva-nota"
              className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-[#C6A15B] hover:bg-[#DDBB75] text-[#211108] font-semibold text-sm transition"
            >
              <FilePlus2 className="w-4 h-4" /> Nuevo Pedido
            </Link>
            <Link
              href="/vendedor/clientes?new=1"
              className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-[#352115] border border-[#C6A15B]/30 hover:border-[#C6A15B] text-[#DDBB75] font-medium text-sm transition"
            >
              <UserPlus className="w-4 h-4" /> Nuevo Cliente
            </Link>
            <Link
              href="/vendedor/cobranza"
              className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-[#352115] border border-[#C6A15B]/30 hover:border-[#C6A15B] text-[#E8E1D7] font-medium text-sm transition"
            >
              <Wallet className="w-4 h-4 text-[#C6A15B]" /> Registrar Pago
            </Link>
            <Link
              href="/vendedor/clientes"
              className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-[#352115] border border-[#C6A15B]/30 hover:border-[#C6A15B] text-[#E8E1D7] font-medium text-sm transition"
            >
              <Users className="w-4 h-4 text-[#C6A15B]" /> Clientes
            </Link>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            <KpiCard
              label="Ventas del día"
              value={`$${Number(data.salesToday).toFixed(2)}`}
              sub={`Mes: $${Number(data.salesMonth).toFixed(2)}`}
              icon={<DollarSign className="w-4 h-4" />}
            />
            <KpiCard
              label="Total por cobrar"
              value={`$${Number(data.totalReceivable).toFixed(2)}`}
              sub={`${data.customersWithDebt} cliente(s) con deuda`}
              tone={data.totalReceivable > 0 ? 'orange' : 'green'}
              icon={<Wallet className="w-4 h-4" />}
            />
            <KpiCard
              label="Clientes activos"
              value={data.activeCustomers}
              sub={`${data.registeredCustomers} registrados`}
              tone="neutral"
              icon={<Users className="w-4 h-4" />}
            />
            <KpiCard
              label="Notas emitidas"
              value={data.notesIssued}
              sub={`${data.notesPaid} pagadas • ${data.notesOverdue} vencidas`}
              tone={data.notesOverdue > 0 ? 'red' : 'green'}
              icon={<FileText className="w-4 h-4" />}
            />
          </div>

          {/* Chart + JOYASCORE */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5">
              <h2 className="text-sm font-semibold text-[#DDBB75] mb-4">Evolución de Ventas (7 días)</h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.salesChart}>
                    <defs>
                      <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#C6A15B" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#C6A15B" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" stroke="#A99B8D" fontSize={11} />
                    <YAxis stroke="#A99B8D" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#2B180E',
                        borderColor: '#C6A15B',
                        borderRadius: '12px',
                        color: '#fff',
                      }}
                    />
                    <Area type="monotone" dataKey="amount" stroke="#DDBB75" fill="url(#goldGrad)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 flex flex-col justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[#DDBB75]">JOYASCORE Promedio</h2>
                <p className="text-xs text-[#A99B8D] mt-1">Reputación comercial de su cartera</p>
              </div>
              <div className="my-6 flex flex-col items-center">
                <div className="text-4xl font-bold text-[#DDBB75]">
                  {data.avgJoyascore !== null ? `${data.avgJoyascore}/100` : '—'}
                </div>
                <div className="mt-3">
                  <JoyascoreBadge score={data.avgJoyascore} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-center border-t border-[#C6A15B]/15 pt-3">
                <div className="text-[#239B68] flex items-center justify-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {data.notesPaid} Pagadas
                </div>
                <div className="text-[#D9534F] flex items-center justify-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> {data.notesOverdue} Vencidas
                </div>
              </div>
            </div>
          </div>

          {/* Pending Receivables */}
          <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-[#DDBB75]">Clientes por cobrar</h2>
              <Link href="/vendedor/cobranza" className="text-xs text-[#C6A15B] hover:underline">
                Ver todos
              </Link>
            </div>
            {data.pendingReceivables.length === 0 ? (
              <p className="text-xs text-[#A99B8D]">No tiene cuentas pendientes por cobrar.</p>
            ) : (
              <div className="space-y-2.5">
                {data.pendingReceivables.map((r: any) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#2B180E] border border-[#C6A15B]/10"
                  >
                    <div>
                      <p className="text-sm font-medium text-white">{r.customer.businessName}</p>
                      <p className="text-xs text-[#A99B8D]">
                        {r.deliveryNote.correlative} • Vence: {new Date(r.dueDate).toLocaleDateString('es-VE')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-[#DDBB75]">${Number(r.balance).toFixed(2)}</p>
                      <StatusBadge status={r.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
