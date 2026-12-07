'use client';

import { useEffect, useState } from 'react';
import { Search, Upload, Wallet, X } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ConfirmCountdownModal } from '@/components/ConfirmCountdownModal';
import { StatusBadge } from '@/components/ui';
import { apiFetch, formatUsd, UPLOADS_BASE } from '@/lib/api';

export default function VendedorCobranzaPage() {
  const [receivables, setReceivables] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedAr, setSelectedAr] = useState<any>(null);
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Transferencia bancaria');
  const [bankReference, setBankReference] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [ar, st] = await Promise.all([apiFetch('/payments/receivables'), apiFetch('/settings')]);
      setReceivables(ar);
      setSettings(st);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openPaymentModal = (ar: any) => {
    setSelectedAr(ar);
    setAmount(String(Number(ar.balance).toFixed(2)));
    setBankReference('');
    setNotes('');
    setFile(null);
    setError('');
  };

  const submitPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setConfirmOpen(true);
  };

  const executePayment = async () => {
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('accountReceivableId', selectedAr.id);
      fd.append('amount', amount);
      fd.append('paymentMethod', paymentMethod);
      if (bankReference) fd.append('bankReference', bankReference);
      if (notes) fd.append('notes', notes);
      if (file) fd.append('evidence', file);

      await apiFetch('/payments', { method: 'POST', body: fd });
      setConfirmOpen(false);
      setSelectedAr(null);
      load();
    } catch (err: any) {
      setError(err.message);
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const methods: string[] = Array.isArray(settings?.paymentMethods)
    ? settings.paymentMethods
    : ['Transferencia bancaria', 'Pago móvil', 'Efectivo', 'Depósito'];

  const isHistoricalDebt = (r: any) =>
    r?.deliveryNote?._count?.items === 0 ||
    r?.deliveryNote?.correlative?.startsWith('HIST-');

  const [originFilter, setOriginFilter] = useState<'ALL' | 'SYSTEM' | 'HISTORICAL'>('ALL');

  const filteredReceivables = receivables.filter((ar) => {
    const hist = isHistoricalDebt(ar);
    if (originFilter === 'HISTORICAL' && !hist) return false;
    if (originFilter === 'SYSTEM' && hist) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      ar.customer.businessName.toLowerCase().includes(q) ||
      (ar.customer.rif || '').toLowerCase().includes(q) ||
      ar.deliveryNote.correlative.toLowerCase().includes(q)
    );
  });

  return (
    <AppShell allowedRoles={['VENDEDOR', 'SUPERVISOR', 'ADMIN_MASTER']} title="Cobranzas y Cuentas por Cobrar">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#A99B8D] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente por nombre, razón social o nota..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-sm text-white placeholder-[#A99B8D] focus:outline-none focus:border-[#C6A15B]"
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
        {loading ? (
          <p className="text-sm text-[#A99B8D]">Cargando cuentas por cobrar...</p>
        ) : filteredReceivables.length === 0 ? (
          <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-8 text-center text-sm text-[#A99B8D]">
            No hay cuentas por cobrar registradas.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredReceivables.map((ar) => (
              <div
                key={ar.id}
                className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-white">{ar.customer.businessName}</span>
                    <StatusBadge status={ar.status} />
                    {isHistoricalDebt(ar) && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E89A3C]/20 text-[#E89A3C] border border-[#E89A3C]/40">
                        Deuda Heredada
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#A99B8D]">
                    Nota {ar.deliveryNote.correlative} • Vence: {new Date(ar.dueDate).toLocaleDateString('es-VE')}
                  </p>
                  <p className="text-xs text-[#E8E1D7]">
                    Original: {formatUsd(ar.originalAmount)} • Pagado: {formatUsd(ar.paidAmount)}
                  </p>
                  {ar.payments?.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {ar.payments.map((p: any) => {
                        const isAbono = p.paymentType === 'ABONO';
                        const isAdjusted =
                          p.reportedAmount != null && Math.abs(Number(p.reportedAmount) - Number(p.amount)) > 0.001;
                        return (
                          <span
                            key={p.id}
                            className={`text-[11px] px-2 py-0.5 rounded border ${
                              p.status === 'PENDIENTE'
                                ? 'bg-[#C6A15B]/15 border-[#C6A15B]/40 text-[#DDBB75]'
                                : p.status === 'RECHAZADO'
                                  ? 'bg-[#D9534F]/15 border-[#D9534F]/40 text-[#D9534F]'
                                  : isAbono
                                    ? 'bg-[#E89A3C]/15 border-[#E89A3C]/40 text-[#E89A3C]'
                                    : 'bg-[#2B180E] border-transparent text-[#A99B8D]'
                            }`}
                          >
                            {p.status === 'PENDIENTE' ? 'Por aprobar • ' : p.status === 'RECHAZADO' ? 'Rechazado • ' : ''}
                            {isAbono ? 'ABONO ' : ''}
                            {formatUsd(p.amount)} ({p.paymentMethod})
                            {isAdjusted && ` [Reportado: ${formatUsd(p.reportedAmount)}]`}
                            {p.evidences?.[0] && (
                              <a
                                href={`${UPLOADS_BASE}${p.evidences[0].filePath}`}
                                target="_blank"
                                rel="noreferrer"
                                className="ml-1 text-[#DDBB75] underline"
                              >
                                {isAbono ? 'Soporte (Abono)' : 'Comprobante'}
                              </a>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between sm:flex-col sm:items-end gap-2">
                  <div className="text-right">
                    <span className="text-[11px] text-[#A99B8D] block">Saldo Pendiente</span>
                    <span className="text-lg font-bold text-[#DDBB75]">{formatUsd(ar.balance)}</span>
                  </div>
                  {ar.status !== 'PAGADA' && Number(ar.balance) > 0 && (
                    <button
                      onClick={() => openPaymentModal(ar)}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C6A15B] hover:bg-[#DDBB75] text-[#211108] font-semibold text-xs"
                    >
                      <Wallet className="w-3.5 h-3.5" /> Registrar Pago
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedAr && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#2B180E] border border-[#C6A15B]/30 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#DDBB75]">
                Registrar Pago — {selectedAr.deliveryNote.correlative}
              </h2>
              <button onClick={() => setSelectedAr(null)} className="text-[#A99B8D] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#E8E1D7]">
              Cliente: {selectedAr.customer.businessName} • Saldo: <strong>{formatUsd(selectedAr.balance)}</strong>
            </p>
            {error && <div className="p-2.5 rounded-xl bg-[#D9534F]/20 text-xs text-[#D9534F]">{error}</div>}

            <form onSubmit={submitPayment} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs text-[#A99B8D] mb-1">Monto recibido (USD) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={Number(selectedAr.balance)}
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                />
                {Number(amount) > 0 && Number(amount) < Number(selectedAr.balance) - 0.001 && (
                  <div className="mt-2 px-3 py-2 rounded-xl bg-[#E89A3C]/15 border border-[#E89A3C]/40 text-xs text-[#E89A3C]">
                    Se registrará automáticamente como <strong>ABONO</strong>. Saldo restante:{' '}
                    <strong>{formatUsd(Number(selectedAr.balance) - Number(amount))}</strong>
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs text-[#A99B8D] mb-1">Método de pago *</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                >
                  {methods.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <input
                placeholder="Referencia bancaria"
                value={bankReference}
                onChange={(e) => setBankReference(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
              />
              <input
                placeholder="Observaciones"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
              />
              <label className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#352115] border border-dashed border-[#C6A15B]/40 text-xs text-[#DDBB75] cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>{file ? file.name : 'Adjuntar comprobante (foto o PDF)'}</span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </label>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-[#C6A15B] hover:bg-[#DDBB75] text-[#211108] font-semibold cursor-pointer"
              >
                {submitting
                  ? 'Registrando...'
                  : Number(amount) > 0 && Number(amount) < Number(selectedAr.balance) - 0.001
                    ? 'Confirmar Abono'
                    : 'Confirmar Pago'}
              </button>
            </form>
          </div>
        </div>
      )}

      {selectedAr && (
        <ConfirmCountdownModal
          open={confirmOpen}
          title={
            Number(amount) < Number(selectedAr.balance) - 0.001
              ? `Enviar Abono a Aprobación — ${selectedAr.deliveryNote.correlative}`
              : `Enviar Pago a Aprobación — ${selectedAr.deliveryNote.correlative}`
          }
          description={`Cliente: ${selectedAr.customer.businessName}\nMonto: ${formatUsd(amount)}\nMétodo: ${paymentMethod}\n\nEl reporte se enviará a Flujo Comercial para aprobación del Supervisor.`}
          confirmLabel={Number(amount) < Number(selectedAr.balance) - 0.001 ? 'Confirmar Abono' : 'Confirmar Pago'}
          loading={submitting}
          onConfirm={executePayment}
          onCancel={() => setConfirmOpen(false)}
        />
      )}
    </AppShell>
  );
}
