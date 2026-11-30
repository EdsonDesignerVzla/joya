'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Boxes, DollarSign } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { KpiCard } from '@/components/ui';
import { apiFetch, UPLOADS_BASE } from '@/lib/api';

export default function SupervisorInventarioPage() {
  const [summary, setSummary] = useState<any>(null);
  const [priceMap, setPriceMap] = useState<Record<string, { wholesale: number; retail: number }>>({});

  useEffect(() => {
    Promise.all([apiFetch('/inventory'), apiFetch('/prices')])
      .then(([inv, prices]) => {
        setSummary(inv);
        const map: Record<string, { wholesale: number; retail: number }> = {};
        for (const p of prices || []) {
          map[p.productId] = {
            wholesale: Number(p.wholesalePrice || 0),
            retail: Number(p.retailPrice || 0),
          };
        }
        setPriceMap(map);
      })
      .catch(() => {});
  }, []);

  const totalInventoryValue = summary
    ? summary.items.reduce((acc: number, inv: any) => {
        const isCaja = inv.product.presentation === 'CAJA';
        const qty = isCaja ? inv.boxes : inv.looseBottles;
        const unit = priceMap[inv.productId]?.wholesale || 0;
        return acc + qty * unit;
      }, 0)
    : 0;

  return (
    <AppShell allowedRoles={['SUPERVISOR', 'ADMIN_MASTER']} title="Inventario Disponible">
      {!summary ? (
        <p className="text-sm text-[#A99B8D]">Cargando inventario...</p>
      ) : (
        <div className="space-y-6">
          {/* Top KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <KpiCard
              label="Total Botellas Equivalentes"
              value={summary.totalEquivalentBottles.toLocaleString('es-VE')}
              sub={`${summary.items.length} productos activos`}
              icon={<Boxes className="w-4 h-4" />}
            />
            <KpiCard
              label="Valor Estimado (Mayor)"
              value={`$${totalInventoryValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              sub="Según lista de precios vigente"
              tone="green"
              icon={<DollarSign className="w-4 h-4" />}
            />
            <KpiCard
              label="Alertas Stock Bajo"
              value={summary.alerts.length}
              sub={summary.alerts.length > 0 ? 'Requiere reposición' : 'Niveles óptimos'}
              tone={summary.alerts.length > 0 ? 'red' : 'green'}
              icon={<AlertTriangle className="w-4 h-4" />}
            />
          </div>

          {/* Product Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {summary.items.map((inv: any) => {
              const isCaja = inv.product.presentation === 'CAJA';
              const qty = isCaja ? inv.boxes : inv.looseBottles;
              const low = inv.totalEquivalentBottles <= inv.minStockAlert;
              const img = inv.product.images?.[0]?.filePath;
              const prices = priceMap[inv.productId] || { wholesale: 0, retail: 0 };
              const stockValue = qty * prices.wholesale;

              return (
                <div
                  key={inv.id}
                  className={`rounded-2xl bg-[#352115] border p-5 space-y-4 transition ${
                    low ? 'border-[#E89A3C]/50' : 'border-[#C6A15B]/25'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {img ? (
                        <img
                          src={`${UPLOADS_BASE}${img}`}
                          alt={inv.product.name}
                          className="w-12 h-12 rounded-xl object-cover border border-[#C6A15B]/25 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-[#2B180E] border border-[#C6A15B]/20 flex items-center justify-center text-[10px] text-[#A99B8D] shrink-0">
                          {isCaja ? 'CAJA' : 'BOT'}
                        </div>
                      )}
                      <div>
                        <h3 className="text-sm font-semibold text-white">{inv.product.name}</h3>
                        <p className="text-[11px] text-[#A99B8D]">{inv.product.sku}</p>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border shrink-0 ${
                        low
                          ? 'bg-[#E89A3C]/15 text-[#E89A3C] border-[#E89A3C]/40'
                          : 'bg-[#239B68]/15 text-[#239B68] border-[#239B68]/40'
                      }`}
                    >
                      {low ? 'Stock bajo' : 'Disponible'}
                    </span>
                  </div>

                  {/* Main Stock & Monetary Value Boxes */}
                  <div className="grid grid-cols-5 gap-2.5">
                    <div className="col-span-2 min-w-0 rounded-xl bg-[#2B180E] border border-[#C6A15B]/15 p-3 flex flex-col justify-between text-center">
                      <span className="text-[11px] text-[#A99B8D] block">
                        {isCaja ? 'Cajas' : 'Botellas'}
                      </span>
                      <span className="text-xl font-bold text-[#DDBB75] tabular-nums my-1 block">
                        {qty.toLocaleString('es-VE')}
                      </span>
                      <span className="text-[10px] text-[#A99B8D] block">
                        {inv.totalEquivalentBottles.toLocaleString('es-VE')} bot. eq.
                      </span>
                    </div>

                    <div className="col-span-3 min-w-0 rounded-xl bg-[#2B180E] border border-[#C6A15B]/15 p-3 flex flex-col justify-between text-center">
                      <span className="text-[11px] text-[#A99B8D] block">Valor en Stock</span>
                      <span className="text-base sm:text-lg font-bold text-[#239B68] tabular-nums my-1 block truncate">
                        ${stockValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                      <div className="text-[10px] text-[#A99B8D] flex flex-wrap justify-center gap-x-2">
                        <span>Mayor: ${prices.wholesale.toFixed(2)}</span>
                        <span>Detal: ${prices.retail.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </AppShell>
  );
}
