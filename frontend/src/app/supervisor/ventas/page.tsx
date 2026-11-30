'use client';

import { useEffect, useState } from 'react';
import { Ban, FileDown, Search, X } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { StatusBadge } from '@/components/ui';
import { apiFetch, UPLOADS_BASE } from '@/lib/api';

export default function SupervisorVentasPage() {
  const [notes, setNotes] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [cancelling, setCancelling] = useState<any>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const load = () => apiFetch('/delivery-notes').then(setNotes);

  useEffect(() => {
    load();
  }, []);

  const handleCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch(`/delivery-notes/${cancelling.id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      setCancelling(null);
      setReason('');
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const filteredNotes = notes.filter((n) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      n.customer.businessName.toLowerCase().includes(q) ||
      (n.customer.rif || '').toLowerCase().includes(q) ||
      n.correlative.toLowerCase().includes(q)
    );
  });

  return (
    <AppShell allowedRoles={['SUPERVISOR', 'ADMIN_MASTER']} title="Notas de Entrega">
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
                <th className="py-2.5">Correlativo</th>
                <th className="py-2.5">Cliente</th>
                <th className="py-2.5">Vendedor</th>
                <th className="py-2.5">Fecha</th>
                <th className="py-2.5">Condición</th>
                <th className="py-2.5 text-right">Total</th>
                <th className="py-2.5 text-center">Estado</th>
                <th className="py-2.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C6A15B]/10">
              {filteredNotes.map((n) => (
              <tr key={n.id}>
                <td className="py-3 font-semibold text-white">{n.correlative}</td>
                <td className="py-3 text-[#E8E1D7]">{n.customer.businessName}</td>
                <td className="py-3 text-[#A99B8D]">{n.seller.fullName}</td>
                <td className="py-3 text-[#A99B8D]">{new Date(n.issuedAt).toLocaleDateString('es-VE')}</td>
                <td className="py-3 text-[#A99B8D]">{n.paymentCondition}</td>
                <td className="py-3 text-right font-semibold text-[#DDBB75]">${Number(n.total).toFixed(2)}</td>
                <td className="py-3 text-center">
                  <StatusBadge status={n.status === 'ANULADA' ? 'ANULADA' : n.accountReceivable?.status || n.status} />
                </td>
                <td className="py-3 text-right space-x-2">
                  {n.pdfPath && (
                    <a
                      href={`${UPLOADS_BASE}${n.pdfPath}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#C6A15B] hover:underline"
                    >
                      <FileDown className="w-3.5 h-3.5" /> PDF
                    </a>
                  )}
                  {n.status !== 'ANULADA' && (
                    <button
                      onClick={() => {
                        setCancelling(n);
                        setError('');
                      }}
                      className="inline-flex items-center gap-1 text-[#D9534F] hover:underline"
                    >
                      <Ban className="w-3.5 h-3.5" /> Anular
                    </button>
                  )}
                </td>
              </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {cancelling && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#2B180E] border border-[#D9534F]/40 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#D9534F]">Anular Nota {cancelling.correlative}</h2>
              <button onClick={() => setCancelling(null)} className="text-[#A99B8D] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && <div className="p-2.5 rounded-xl bg-[#D9534F]/20 text-xs text-[#D9534F]">{error}</div>}
            <form onSubmit={handleCancel} className="space-y-3 text-sm">
              <textarea
                required
                rows={3}
                placeholder="Motivo obligatorio de anulación..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
              />
              <button type="submit" className="w-full py-3 rounded-xl bg-[#D9534F] text-white font-semibold">
                Confirmar Anulación y Revertir Stock
              </button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
