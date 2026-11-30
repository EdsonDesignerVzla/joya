'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, FileDown, Search, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { StatusBadge } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { apiFetch, UPLOADS_BASE } from '@/lib/api';

export default function FlujoComercialPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const canApprove = user?.roleCode === 'SUPERVISOR' || user?.roleCode === 'ADMIN_MASTER';

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<any[]>('/sales-orders');
      setOrders(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleApprove = async (order: any) => {
    setError('');
    setMessage('');
    try {
      const note = await apiFetch(`/sales-orders/${order.id}/approve`, { method: 'POST' });
      setMessage(`Pedido ${order.correlative} aprobado. Se generó la Nota de Entrega ${note.correlative}.`);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleCancel = async (order: any) => {
    if (!confirm(`¿Anular y eliminar el pedido ${order.correlative}?`)) return;
    setError('');
    setMessage('');
    try {
      await apiFetch(`/sales-orders/${order.id}`, { method: 'DELETE' });
      setMessage(`Pedido ${order.correlative} anulado y eliminado del Flujo Comercial.`);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const filteredOrders = orders.filter((ord) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      ord.customer.businessName.toLowerCase().includes(q) ||
      (ord.customer.rif || '').toLowerCase().includes(q) ||
      ord.correlative.toLowerCase().includes(q)
    );
  });

  return (
    <AppShell allowedRoles={['VENDEDOR', 'SUPERVISOR', 'ADMIN_MASTER']} title="Flujo Comercial — Pedidos">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#A99B8D]">
            {canApprove
              ? 'Pedidos pendientes de aprobación. Al aprobar, se genera automáticamente la Nota de Entrega.'
              : 'Vista de solo lectura de sus pedidos enviados a aprobación.'}
          </p>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#A99B8D] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente o pedido..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-xs text-white placeholder-[#A99B8D]"
            />
          </div>
        </div>

        {message && (
          <div className="p-3 rounded-xl bg-[#239B68]/15 border border-[#239B68]/40 text-xs text-[#239B68]">
            {message}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-[#D9534F]/15 border border-[#D9534F]/40 text-xs text-[#D9534F]">
            {error}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-[#A99B8D]">Cargando pedidos...</p>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-8 text-center text-sm text-[#A99B8D]">
            No hay pedidos pendientes en Flujo Comercial.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredOrders.map((ord) => (
              <div
                key={ord.id}
                className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-[#DDBB75]">{ord.correlative}</span>
                    <StatusBadge status={ord.status} />
                    {ord.deliveryNote && (
                      <span className="text-[11px] text-[#239B68] font-medium">
                        → Nota: {ord.deliveryNote.correlative}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-medium text-white">{ord.customer.businessName}</p>
                  <p className="text-xs text-[#A99B8D]">
                    Vendedor: {ord.seller.fullName} • {new Date(ord.issuedAt).toLocaleString('es-VE')} •{' '}
                    {ord.paymentCondition}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {ord.items.map((it: any) => (
                      <span key={it.id} className="text-[11px] px-2 py-0.5 rounded bg-[#2B180E] text-[#E8E1D7]">
                        {it.product.name}: {it.quantityBoxes > 0 ? `${it.quantityBoxes}c` : `${it.quantityBottles}b`}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col sm:items-end gap-2">
                  <span className="text-lg font-bold text-[#DDBB75]">${Number(ord.total).toFixed(2)}</span>
                  <div className="flex flex-wrap gap-2">
                    {ord.pdfPath && (
                      <a
                        href={`${UPLOADS_BASE}${ord.pdfPath}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#2B180E] border border-[#C6A15B]/30 text-xs text-[#DDBB75]"
                      >
                        <FileDown className="w-3.5 h-3.5" /> Pedido PDF
                      </a>
                    )}
                    {ord.deliveryNote?.pdfPath && (
                      <a
                        href={`${UPLOADS_BASE}${ord.deliveryNote.pdfPath}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#239B68]/20 border border-[#239B68]/40 text-xs text-[#239B68] font-semibold"
                      >
                        <FileDown className="w-3.5 h-3.5" /> Nota {ord.deliveryNote.correlative} PDF
                      </a>
                    )}
                    {canApprove && ord.status === 'PENDIENTE' && (
                      <>
                        <button
                          onClick={() => handleApprove(ord)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#239B68] text-white font-semibold text-xs cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Aprobar
                        </button>
                        <button
                          onClick={() => handleCancel(ord)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#D9534F] text-white font-semibold text-xs cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Anular
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
