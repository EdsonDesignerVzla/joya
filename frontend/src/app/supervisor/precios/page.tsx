'use client';

import { useEffect, useState } from 'react';
import { Edit3, X } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch } from '@/lib/api';

export default function SupervisorPreciosPage() {
  const [prices, setPrices] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [editing, setEditing] = useState<any>(null);
  const [wholesalePrice, setWholesalePrice] = useState('');
  const [retailPrice, setRetailPrice] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const [p, h] = await Promise.all([apiFetch('/prices'), apiFetch('/prices/history')]);
    setPrices(p);
    setHistory(h);
  };

  useEffect(() => {
    load();
  }, []);

  const openEdit = (p: any) => {
    setEditing(p);
    setWholesalePrice(String(Number(p.wholesalePrice)));
    setRetailPrice(String(Number(p.retailPrice)));
    setReason('');
    setError('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/prices', {
        method: 'POST',
        body: JSON.stringify({
          productId: editing.productId,
          wholesalePrice: Number(wholesalePrice),
          retailPrice: Number(retailPrice),
          reason,
        }),
      });
      setEditing(null);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <AppShell allowedRoles={['SUPERVISOR', 'ADMIN_MASTER']} title="Lista de Precios (USD)">
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {prices.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 flex items-center justify-between"
            >
              <div>
                <h3 className="text-sm font-semibold text-white">{p.product.name}</h3>
                <p className="text-xs text-[#A99B8D]">SKU: {p.product.sku}</p>
                <div className="flex gap-4 mt-2 text-xs">
                  <span>
                    Mayor: <strong className="text-[#DDBB75]">${Number(p.wholesalePrice).toFixed(2)}</strong>
                  </span>
                  <span>
                    Detal: <strong className="text-[#E8E1D7]">${Number(p.retailPrice).toFixed(2)}</strong>
                  </span>
                </div>
              </div>
              <button
                onClick={() => openEdit(p)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2B180E] border border-[#C6A15B]/30 text-xs text-[#DDBB75] hover:border-[#C6A15B]"
              >
                <Edit3 className="w-3.5 h-3.5" /> Modificar
              </button>
            </div>
          ))}
        </div>

        <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5">
          <h2 className="text-sm font-semibold text-[#DDBB75] mb-4">Historial de Cambios de Precios</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[#A99B8D] border-b border-[#C6A15B]/15">
                <tr>
                  <th className="py-2">Fecha</th>
                  <th className="py-2">Producto</th>
                  <th className="py-2">Mayor Ant. → Nuevo</th>
                  <th className="py-2">Detal Ant. → Nuevo</th>
                  <th className="py-2">Usuario</th>
                  <th className="py-2">Motivo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C6A15B]/10">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2.5 text-[#A99B8D]">{new Date(h.changedAt).toLocaleString('es-VE')}</td>
                    <td className="py-2.5 text-white font-medium">{h.product.name}</td>
                    <td className="py-2.5 text-[#DDBB75]">
                      ${Number(h.previousWholesale).toFixed(2)} → ${Number(h.newWholesale).toFixed(2)}
                    </td>
                    <td className="py-2.5 text-[#E8E1D7]">
                      ${Number(h.previousRetail).toFixed(2)} → ${Number(h.newRetail).toFixed(2)}
                    </td>
                    <td className="py-2.5 text-[#A99B8D]">{h.changedBy.fullName}</td>
                    <td className="py-2.5 text-[#E8E1D7]">{h.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#2B180E] border border-[#C6A15B]/30 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#DDBB75]">Actualizar Precio — {editing.product.name}</h2>
              <button onClick={() => setEditing(null)} className="text-[#A99B8D] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && <div className="p-2.5 rounded-xl bg-[#D9534F]/20 text-xs text-[#D9534F]">{error}</div>}
            <form onSubmit={handleSave} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs text-[#A99B8D] mb-1">Precio Mayor (USD)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={wholesalePrice}
                  onChange={(e) => setWholesalePrice(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A99B8D] mb-1">Precio Detal (USD)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={retailPrice}
                  onChange={(e) => setRetailPrice(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A99B8D] mb-1">Motivo del cambio *</label>
                <input
                  required
                  placeholder="Ej: Ajuste de lista trimestral"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                />
              </div>
              <button type="submit" className="w-full py-3 rounded-xl bg-[#C6A15B] text-[#211108] font-semibold">
                Guardar Nuevo Precio
              </button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
