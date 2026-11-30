'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { apiFetch } from '@/lib/api';

export default function AlmacenMovimientosPage() {
  const [movements, setMovements] = useState<any[]>([]);
  const [filterType, setFilterType] = useState('');

  const load = (type = '') =>
    apiFetch(`/inventory/movements${type ? `?movementType=${type}` : ''}`).then(setMovements);

  useEffect(() => {
    load();
  }, []);

  return (
    <AppShell allowedRoles={['ALMACEN', 'ADMIN_MASTER']} title="Historial de Movimientos">
      <div className="space-y-4">
        <div className="flex gap-2 flex-wrap">
          {['', 'ENTRADA', 'SALIDA', 'APERTURA_CAJA', 'AJUSTE', 'ANULACION'].map((t) => (
            <button
              key={t || 'ALL'}
              onClick={() => {
                setFilterType(t);
                load(t);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs ${
                filterType === t ? 'bg-[#C6A15B] text-[#211108] font-semibold' : 'bg-[#352115] text-[#E8E1D7]'
              }`}
            >
              {t || 'Todos'}
            </button>
          ))}
        </div>

        <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[#A99B8D] border-b border-[#C6A15B]/15">
              <tr>
                <th className="py-2">Fecha</th>
                <th className="py-2">Tipo</th>
                <th className="py-2">Producto</th>
                <th className="py-2 text-right">Cajas Δ</th>
                <th className="py-2 text-right">Botellas Δ</th>
                <th className="py-2 text-right">Eq. Δ</th>
                <th className="py-2">Usuario</th>
                <th className="py-2">Motivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C6A15B]/10">
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="py-2.5 text-[#A99B8D]">{new Date(m.createdAt).toLocaleString('es-VE')}</td>
                  <td className="py-2.5 font-semibold text-[#DDBB75]">{m.movementType}</td>
                  <td className="py-2.5 text-white">{m.product.name}</td>
                  <td className="py-2.5 text-right">{m.boxesDelta}</td>
                  <td className="py-2.5 text-right">{m.looseBottlesDelta}</td>
                  <td className="py-2.5 text-right font-semibold">{m.equivalentBottlesDelta}</td>
                  <td className="py-2.5 text-[#E8E1D7]">{m.user.fullName}</td>
                  <td className="py-2.5 text-[#A99B8D]">{m.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
