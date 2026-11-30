'use client';

import { useEffect, useState } from 'react';
import { ArrowDownToLine, SlidersHorizontal, X } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch } from '@/lib/api';

export default function AlmacenInventarioPage() {
  const [summary, setSummary] = useState<any>(null);
  const [modal, setModal] = useState<'entry' | 'adjust' | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [boxes, setBoxes] = useState('');
  const [looseBottles, setLooseBottles] = useState('');
  const [supplier, setSupplier] = useState('');
  const [docRef, setDocRef] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const load = () => apiFetch('/inventory').then(setSummary);

  useEffect(() => {
    load();
  }, []);

  const openModal = (type: 'entry' | 'adjust', item: any) => {
    setModal(type);
    setSelectedItem(item);
    setBoxes('');
    setLooseBottles('');
    setSupplier('');
    setDocRef('');
    setReason('');
    setError('');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const isCaja = selectedItem?.product?.presentation === 'CAJA';
      if (modal === 'entry') {
        await apiFetch('/inventory/entry', {
          method: 'POST',
          body: JSON.stringify({
            productId: selectedItem.productId,
            boxes: isCaja ? Number(boxes || 0) : 0,
            looseBottles: isCaja ? 0 : Number(looseBottles || 0),
            supplierOrOrigin: supplier,
            relatedDocument: docRef,
            reason: reason || 'Entrada de mercancía',
          }),
        });
      } else if (modal === 'adjust') {
        await apiFetch('/inventory/adjust', {
          method: 'POST',
          body: JSON.stringify({
            productId: selectedItem.productId,
            boxesDelta: isCaja ? Number(boxes || 0) : 0,
            looseBottlesDelta: isCaja ? 0 : Number(looseBottles || 0),
            reason,
          }),
        });
      }
      setModal(null);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <AppShell allowedRoles={['ALMACEN', 'ADMIN_MASTER']} title="Control de Inventario">
      {!summary ? (
        <p className="text-sm text-[#A99B8D]">Cargando...</p>
      ) : (
        <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[#A99B8D] border-b border-[#C6A15B]/15">
              <tr>
                <th className="py-2.5">SKU</th>
                <th className="py-2.5">Producto</th>
                <th className="py-2.5 text-right">Cajas Completas</th>
                <th className="py-2.5 text-right">Botellas Sueltas</th>
                <th className="py-2.5 text-right">Total Eq. (Botellas)</th>
                <th className="py-2.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C6A15B]/10">
              {summary.items.map((inv: any) => {
                const isCaja = inv.product.presentation === 'CAJA';
                return (
                <tr key={inv.id}>
                  <td className="py-3 text-[#A99B8D]">{inv.product.sku}</td>
                  <td className="py-3 font-semibold text-white">{inv.product.name}</td>
                  <td className="py-3 text-right font-bold text-[#DDBB75]">{isCaja ? inv.boxes : '—'}</td>
                  <td className="py-3 text-right text-white">{!isCaja ? inv.looseBottles : '—'}</td>
                  <td className="py-3 text-right text-[#E8E1D7]">{inv.totalEquivalentBottles}</td>
                  <td className="py-3 text-right space-x-2">
                    <button
                      onClick={() => openModal('entry', inv)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#239B68]/20 text-[#239B68] border border-[#239B68]/40"
                    >
                      <ArrowDownToLine className="w-3.5 h-3.5" /> Entrada
                    </button>
                    <button
                      onClick={() => openModal('adjust', inv)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#2B180E] text-[#A99B8D] border border-[#C6A15B]/20"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" /> Ajuste
                    </button>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#2B180E] border border-[#C6A15B]/30 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#DDBB75]">
                {modal === 'entry' ? 'Entrada de Mercancía' : 'Ajuste de Inventario'}
              </h2>
              <button onClick={() => setModal(null)} className="text-[#A99B8D]"><X className="w-5 h-5" /></button>
            </div>
            {error && <div className="p-2.5 rounded-xl bg-[#D9534F]/20 text-xs text-[#D9534F]">{error}</div>}
            <form onSubmit={submit} className="space-y-3 text-sm">
              {selectedItem?.product?.presentation === 'CAJA' ? (
                <div>
                  <label className="block text-xs text-[#A99B8D] mb-1">
                    {modal === 'adjust' ? 'Variación de cajas (+/-)' : 'Cajas'}
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    value={boxes}
                    onChange={(e) => setBoxes(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs text-[#A99B8D] mb-1">
                    {modal === 'adjust' ? 'Variación de botellas (+/-)' : 'Botellas'}
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    value={looseBottles}
                    onChange={(e) => setLooseBottles(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                  />
                </div>
              )}
              {modal === 'entry' && (
                <>
                  <input
                    placeholder="Proveedor u origen"
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                  />
                  <input
                    placeholder="Documento asociado (Guía / Factura)"
                    value={docRef}
                    onChange={(e) => setDocRef(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                  />
                </>
              )}
              <input
                required={modal === 'adjust'}
                placeholder="Motivo / Observaciones"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
              />
              <button type="submit" className="w-full py-3 rounded-xl bg-[#C6A15B] text-[#211108] font-semibold">
                Confirmar Operación
              </button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
