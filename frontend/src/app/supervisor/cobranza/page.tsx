'use client';

import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { StatusBadge } from '@/components/ui';
import { apiFetch, formatUsd, UPLOADS_BASE } from '@/lib/api';

const isHistoricalDebt = (r: any) =>
  r?.deliveryNote?._count?.items === 0 ||
  r?.deliveryNote?.correlative?.startsWith('HIST-');

export default function SupervisorCobranzaPage() {
  const [receivables, setReceivables] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [originFilter, setOriginFilter] = useState<'ALL' | 'SYSTEM' | 'HISTORICAL'>('ALL');

  useEffect(() => {
    apiFetch('/payments/receivables').then(setReceivables).catch(() => {});
  }, []);

  const filtered = receivables.filter((r) => {
    const hist = isHistoricalDebt(r);
    if (originFilter === 'HISTORICAL' && !hist) return false;
    if (originFilter === 'SYSTEM' && hist) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      r.customer.businessName.toLowerCase().includes(q) ||
      (r.customer.rif || '').toLowerCase().includes(q) ||
      r.deliveryNote.correlative.toLowerCase().includes(q)
    );
  });

  return (
    <AppShell allowedRoles={['SUPERVISOR', 'ADMIN_MASTER']} title="Cuentas por Cobrar y Cobranzas">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#A99B8D] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente por nombre, razón social o nota..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-sm text-white placeholder-[#A99B8D]"
            />
          </div>
          <div className="flex items-center gap-1.5 bg-[#352115] border border-[#C6A15B]/20 rounded-xl p-1 text-xs">
            {[
              { id: 'ALL', label: 'Todas' },
              { id: 'HISTORICAL', label: 'Deudas Heredadas' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOriginFilter(opt.id as any)}
                className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                  originFilter === opt.id
                    ? 'bg-[#C6A15B] text-[#211108] font-semibold'
                    : 'text-[#A99B8D] hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[#A99B8D] border-b border-[#C6A15B]/15">
              <tr>
                <th className="py-2.5">Nota</th>
                <th className="py-2.5">Cliente</th>
                <th className="py-2.5">Vencimiento</th>
                <th className="py-2.5 text-right">Original</th>
                <th className="py-2.5 text-right">Pagado</th>
                <th className="py-2.5 text-right">Saldo</th>
                <th className="py-2.5 text-center">Estado</th>
                <th className="py-2.5 text-right">Comprobantes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C6A15B]/10">
              {filtered.map((r) => {
                const hist = isHistoricalDebt(r);
                return (
                  <tr key={r.id} className={hist ? 'bg-[#E89A3C]/5' : ''}>
                    <td className="py-3 font-semibold text-white">
                      <div className="flex items-center gap-2">
                        <span>{r.deliveryNote.correlative}</span>
                        {hist && (
                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E89A3C]/20 text-[#E89A3C] border border-[#E89A3C]/40">
                            Deuda Heredada
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 text-[#E8E1D7]">{r.customer.businessName}</td>
                    <td className="py-3 text-[#A99B8D]">{new Date(r.dueDate).toLocaleDateString('es-VE')}</td>
                    <td className="py-3 text-right">{formatUsd(r.originalAmount)}</td>
                    <td className="py-3 text-right text-[#239B68]">{formatUsd(r.paidAmount)}</td>
                    <td className="py-3 text-right font-semibold text-[#DDBB75]">{formatUsd(r.balance)}</td>
                    <td className="py-3 text-center"><StatusBadge status={r.status} /></td>
                    <td className="py-3 text-right">
                      {r.payments?.map((p: any) => {
                        const isAbono = p.paymentType === 'ABONO';
                        const isPending = p.status === 'PENDIENTE';
                        const isAdjusted =
                          p.reportedAmount != null && Math.abs(Number(p.reportedAmount) - Number(p.amount)) > 0.001;
                        const label = `${isPending ? 'Por aprobar ' : ''}${isAbono ? 'Abono ' : ''}${formatUsd(p.amount)}${isAdjusted ? ` (Rep. ${formatUsd(p.reportedAmount)})` : ''}`;
                        return p.evidences?.[0] ? (
                          <a
                            key={p.id}
                            href={`${UPLOADS_BASE}${p.evidences[0].filePath}`}
                            target="_blank"
                            rel="noreferrer"
                            className={`ml-2 underline ${isAbono || isAdjusted ? 'text-[#E89A3C] font-semibold' : 'text-[#DDBB75]'}`}
                          >
                            {label}
                          </a>
                        ) : isAbono || isPending || isAdjusted ? (
                          <span key={p.id} className="ml-2 text-[#E89A3C] font-semibold">
                            {label}
                          </span>
                        ) : null;
                      })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
