'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowDownCircle, ArrowUpCircle, Boxes, PackageOpen } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { KpiCard } from '@/components/ui';
import { apiFetch, UPLOADS_BASE } from '@/lib/api';

export default function AlmacenDashboard() {
  const [summary, setSummary] = useState<any>(null);

  useEffect(() => {
    apiFetch('/inventory').then(setSummary).catch(() => {});
  }, []);

  return (
    <AppShell allowedRoles={['ALMACEN', 'ADMIN_MASTER']} title="Dashboard de Almacén">
      {!summary ? (
        <p className="text-sm text-[#A99B8D]">Cargando inventario...</p>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Total Botellas Equivalentes"
              value={summary.totalEquivalentBottles}
              icon={<Boxes className="w-4 h-4" />}
            />
            <KpiCard
              label="Entradas del Mes"
              value={`${summary.entriesMonth} bot.`}
              tone="green"
              icon={<ArrowDownCircle className="w-4 h-4" />}
            />
            <KpiCard
              label="Salidas del Mes"
              value={`${summary.exitsMonth} bot.`}
              tone="orange"
              icon={<ArrowUpCircle className="w-4 h-4" />}
            />
            <KpiCard
              label="Alertas Stock Bajo"
              value={summary.alerts.length}
              tone={summary.alerts.length > 0 ? 'red' : 'green'}
              icon={<AlertTriangle className="w-4 h-4" />}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {summary.items.map((inv: any) => {
              const img = inv.product.images?.[0]?.filePath;
              const low = inv.totalEquivalentBottles <= inv.minStockAlert;
              return (
                <div
                  key={inv.id}
                  className={`rounded-2xl bg-[#352115] border p-4 space-y-3 ${
                    low ? 'border-[#E89A3C]/60' : 'border-[#C6A15B]/20'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {img ? (
                      <img
                        src={`${UPLOADS_BASE}${img}`}
                        alt={inv.product.name}
                        className="w-12 h-12 rounded-xl object-cover border border-[#C6A15B]/20"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#2B180E] flex items-center justify-center text-[10px] text-[#A99B8D]">
                        Sin foto
                      </div>
                    )}
                    <div>
                      <h3 className="text-sm font-semibold text-white">{inv.product.name}</h3>
                      <p className="text-[11px] text-[#A99B8D]">{inv.product.sku}</p>
                    </div>
                  </div>
                  <div className="text-center bg-[#2B180E] rounded-xl p-2.5">
                    {inv.product.presentation === 'CAJA' ? (
                      <>
                        <span className="text-[10px] text-[#A99B8D] block">Cajas Completas</span>
                        <span className="text-lg font-bold text-[#DDBB75]">{inv.boxes}</span>
                      </>
                    ) : (
                      <>
                        <span className="text-[10px] text-[#A99B8D] block">Botellas Disponibles</span>
                        <span className="text-lg font-bold text-white">{inv.looseBottles}</span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#A99B8D]">Eq. total: {inv.totalEquivalentBottles} bot.</span>
                    {low && <span className="text-[#E89A3C] font-medium">Stock bajo</span>}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex gap-3">
            <Link
              href="/almacen/inventario"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C6A15B] text-[#211108] font-semibold text-sm"
            >
              <PackageOpen className="w-4 h-4" /> Gestionar Entradas y Apertura de Cajas
            </Link>
            <Link
              href="/almacen/productos"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/30 text-[#DDBB75] text-sm"
            >
              Ver Catálogo y Fichas Técnicas
            </Link>
          </div>
        </div>
      )}
    </AppShell>
  );
}
