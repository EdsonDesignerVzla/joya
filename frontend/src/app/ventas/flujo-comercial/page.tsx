'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, FileDown, Search, Trash2, Wallet, XCircle } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ConfirmCountdownModal } from '@/components/ConfirmCountdownModal';
import { StatusBadge } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { apiFetch, formatUsd, UPLOADS_BASE } from '@/lib/api';

type PendingConfirm = {
  title: string;
  description: string;
  confirmLabel: string;
  variant: 'gold' | 'danger';
  action: () => Promise<void>;
} | null;

export default function FlujoComercialPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<'orders' | 'payments'>('orders');
  const [orders, setOrders] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [approvedAmounts, setApprovedAmounts] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [confirmState, setConfirmState] = useState<PendingConfirm>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const canApprove = user?.roleCode === 'SUPERVISOR' || user?.roleCode === 'ADMIN_MASTER';

  const load = async () => {
    setLoading(true);
    try {
      const [ordData, payData] = await Promise.all([
        apiFetch<any[]>('/sales-orders'),
        apiFetch<any[]>('/payments?status=PENDIENTE'),
      ]);
      setOrders(ordData);
      setPayments(payData);
      const map: Record<string, string> = {};
      for (const p of payData) {
        map[p.id] = String(Number(p.amount));
      }
      setApprovedAmounts(map);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const runConfirmed = async () => {
    if (!confirmState) return;
    setConfirmLoading(true);
    setError('');
    setMessage('');
    try {
      await confirmState.action();
      setConfirmState(null);
    } catch (err: any) {
      setError(err.message);
      setConfirmState(null);
    } finally {
      setConfirmLoading(false);
    }
  };

  const requestApproveOrder = (order: any) => {
    setConfirmState({
      title: `Aprobar Pedido ${order.correlative}`,
      description: `Cliente: ${order.customer.businessName}\nTotal: ${formatUsd(order.total)}\n\nAl aprobar se generará la Nota de Entrega y se descontará el inventario.`,
      confirmLabel: 'Aprobar Pedido',
      variant: 'gold',
      action: async () => {
        const note = await apiFetch(`/sales-orders/${order.id}/approve`, { method: 'POST' });
        setMessage(`Pedido ${order.correlative} aprobado. Se generó la Nota de Entrega ${note.correlative}.`);
        await load();
      },
    });
  };

  const requestCancelOrder = (order: any) => {
    setConfirmState({
      title: `Anular Pedido ${order.correlative}`,
      description: `¿Seguro que deseas anular y eliminar el pedido ${order.correlative} de ${order.customer.businessName}?`,
      confirmLabel: 'Anular Pedido',
      variant: 'danger',
      action: async () => {
        await apiFetch(`/sales-orders/${order.id}`, { method: 'DELETE' });
        setMessage(`Pedido ${order.correlative} anulado y eliminado del Flujo Comercial.`);
        await load();
      },
    });
  };

  const requestApprovePayment = (p: any) => {
    const reported = Number(p.reportedAmount ?? p.amount);
    const approved = Number(approvedAmounts[p.id] ?? reported);
    const isAdjusted = Math.abs(approved - reported) > 0.001;
    setConfirmState({
      title: `Aprobar Cobro — ${p.deliveryNote.correlative}`,
      description:
        `Cliente: ${p.customer.businessName}\n` +
        `Reportado por vendedor: ${formatUsd(reported)}\n` +
        `Monto real a aprobar: ${formatUsd(approved)}` +
        (isAdjusted ? `\n\n⚠️ El reporte quedará marcado con ajuste de monto (${formatUsd(reported)} → ${formatUsd(approved)}).` : ''),
      confirmLabel: isAdjusted ? 'Aprobar con Ajuste' : 'Aprobar Cobro',
      variant: 'gold',
      action: async () => {
        await apiFetch(`/payments/${p.id}/approve`, {
          method: 'POST',
          body: JSON.stringify({ approvedAmount: approved }),
        });
        setMessage(
          isAdjusted
            ? `Cobro aprobado con ajuste (${formatUsd(reported)} → ${formatUsd(approved)}) para ${p.customer.businessName}.`
            : `Cobro de ${formatUsd(approved)} aprobado para ${p.customer.businessName}.`,
        );
        await load();
      },
    });
  };

  const requestRejectPayment = (p: any) => {
    setConfirmState({
      title: `Rechazar Cobro — ${p.deliveryNote.correlative}`,
      description: `¿Rechazar el reporte de pago de ${formatUsd(p.amount)} enviado por ${p.registeredBy?.fullName} para ${p.customer.businessName}?`,
      confirmLabel: 'Rechazar Cobro',
      variant: 'danger',
      action: async () => {
        await apiFetch(`/payments/${p.id}/reject`, {
          method: 'POST',
          body: JSON.stringify({ reason: 'Pago no verificado en cuenta bancaria' }),
        });
        setMessage(`Reporte de pago de ${p.customer.businessName} rechazado.`);
        await load();
      },
    });
  };

  const q = search.trim().toLowerCase();
  const filteredOrders = orders.filter((ord) => {
    if (!q) return true;
    return (
      ord.customer.businessName.toLowerCase().includes(q) ||
      (ord.customer.rif || '').toLowerCase().includes(q) ||
      ord.correlative.toLowerCase().includes(q)
    );
  });

  const filteredPayments = payments.filter((p) => {
    if (!q) return true;
    return (
      p.customer.businessName.toLowerCase().includes(q) ||
      (p.customer.rif || '').toLowerCase().includes(q) ||
      p.deliveryNote.correlative.toLowerCase().includes(q)
    );
  });

  return (
    <AppShell allowedRoles={['VENDEDOR', 'SUPERVISOR', 'ADMIN_MASTER']} title="Flujo Comercial — Aprobaciones">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                tab === 'orders' ? 'bg-[#C6A15B] text-[#211108]' : 'bg-[#352115] text-[#E8E1D7]'
              }`}
            >
              Pedidos ({filteredOrders.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('payments')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                tab === 'payments' ? 'bg-[#C6A15B] text-[#211108]' : 'bg-[#352115] text-[#E8E1D7]'
              }`}
            >
              <Wallet className="w-3.5 h-3.5" /> Cobros por Aprobar ({filteredPayments.length})
            </button>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#A99B8D] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente, pedido o nota..."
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
          <p className="text-sm text-[#A99B8D]">Cargando flujo comercial...</p>
        ) : tab === 'orders' ? (
          filteredOrders.length === 0 ? (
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
                    <span className="text-lg font-bold text-[#DDBB75]">{formatUsd(ord.total)}</span>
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
                            onClick={() => requestApproveOrder(ord)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#239B68] text-white font-semibold text-xs cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Aprobar
                          </button>
                          <button
                            onClick={() => requestCancelOrder(ord)}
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
          )
        ) : filteredPayments.length === 0 ? (
          <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-8 text-center text-sm text-[#A99B8D]">
            No hay cobros pendientes de aprobación.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredPayments.map((p) => {
              const reported = Number(p.reportedAmount ?? p.amount);
              const editedVal = Number(approvedAmounts[p.id] ?? reported);
              const isAdjusted = !isNaN(editedVal) && Math.abs(editedVal - reported) > 0.001;
              const maxBalance = Number(p.deliveryNote?.accountReceivable?.balance ?? reported);

              return (
                <div
                  key={p.id}
                  className="rounded-2xl bg-[#352115] border border-[#C6A15B]/25 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-white">{p.customer.businessName}</span>
                      <StatusBadge status={p.status} />
                      {p.paymentType === 'ABONO' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E89A3C]/20 text-[#E89A3C] border border-[#E89A3C]/40">
                          ABONO
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#DDBB75]">
                      Nota {p.deliveryNote.correlative} • Saldo actual de nota: {formatUsd(maxBalance)}
                    </p>
                    <p className="text-xs text-[#A99B8D]">
                      Reportado por: {p.registeredBy?.fullName} • {p.paymentMethod} • Ref: {p.bankReference || 'N/A'} •{' '}
                      {new Date(p.paymentDate).toLocaleString('es-VE')}
                    </p>
                    {p.notes && <p className="text-[11px] text-[#E8E1D7]">Obs: {p.notes}</p>}
                    {p.evidences?.[0] && (
                      <a
                        href={`${UPLOADS_BASE}${p.evidences[0].filePath}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#DDBB75] underline pt-1"
                      >
                        Ver comprobante adjunto
                      </a>
                    )}
                  </div>

                  <div className="flex flex-col sm:items-end gap-2">
                    <div className="text-xs text-[#A99B8D]">
                      Reportado: <span className="text-white font-semibold">{formatUsd(reported)}</span>
                    </div>

                    {canApprove && (
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex flex-col">
                          <label className="text-[10px] text-[#A99B8D] mb-0.5">Monto real en banco ($)</label>
                          <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            max={maxBalance}
                            value={approvedAmounts[p.id] ?? ''}
                            onChange={(e) =>
                              setApprovedAmounts((prev) => ({ ...prev, [p.id]: e.target.value }))
                            }
                            className="w-36 px-3 py-1.5 rounded-xl bg-[#2B180E] border border-[#C6A15B]/35 text-xs text-white font-semibold"
                          />
                        </div>
                        <button
                          onClick={() => requestApprovePayment(p)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#239B68] text-white font-semibold text-xs cursor-pointer mt-4"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> {isAdjusted ? 'Aprobar con Ajuste' : 'Aprobar Cobro'}
                        </button>
                        <button
                          onClick={() => requestRejectPayment(p)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#D9534F] text-white font-semibold text-xs cursor-pointer mt-4"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Rechazar
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmCountdownModal
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirmar'}
        variant={confirmState?.variant || 'gold'}
        loading={confirmLoading}
        onConfirm={runConfirmed}
        onCancel={() => setConfirmState(null)}
      />
    </AppShell>
  );
}
