'use client';

import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { StatusBadge } from '@/components/ui';
import { apiFetch, UPLOADS_BASE } from '@/lib/api';

export default function SupervisorCobranzaPage() {
  const [receivables, setReceivables] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    apiFetch('/payments/receivables').then(setReceivables).catch(() => {});
  }, []);

  const filtered = receivables.filter((r) => {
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
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#A99B8D] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente por nombre, razón social o nota..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-sm text-white placeholder-[#A99B8D]"
          />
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
              {filtered.map((r) => (
              <tr key={r.id}>
                <td className="py-3 font-semibold text-white">{r.deliveryNote.correlative}</td>
                <td className="py-3 text-[#E8E1D7]">{r.customer.businessName}</td>
                <td className="py-3 text-[#A99B8D]">{new Date(r.dueDate).toLocaleDateString('es-VE')}</td>
                <td className="py-3 text-right">${Number(r.originalAmount).toFixed(2)}</td>
                <td className="py-3 text-right text-[#239B68]">${Number(r.paidAmount).toFixed(2)}</td>
                <td className="py-3 text-right font-semibold text-[#DDBB75]">${Number(r.balance).toFixed(2)}</td>
                <td className="py-3 text-center"><StatusBadge status={r.status} /></td>
                <td className="py-3 text-right">
                  {r.payments?.map((p: any) =>
                    p.evidences?.[0] ? (
                      <a
                        key={p.id}
                        href={`${UPLOADS_BASE}${p.evidences[0].filePath}`}
                        target="_blank"
                        rel="noreferrer"
                        className="ml-2 text-[#DDBB75] underline"
                      >
                        ${Number(p.amount).toFixed(0)}
                      </a>
                    ) : null,
                  )}
                </td>
              </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
