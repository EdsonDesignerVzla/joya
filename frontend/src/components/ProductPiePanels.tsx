'use client';

import Link from 'next/link';
import { Package, PieChart as PieIcon } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { formatUsd } from '@/lib/api';

export const VIVID_PIE_COLORS = ['#FF2E4C', '#2563EB', '#10B981', '#FACC15', '#EC4899', '#F97316'];

export function SalesByProductPiePanel({ salesByProduct }: { salesByProduct: any[] }) {
  const sorted = [...(salesByProduct || [])].sort((a, b) => Number(b.total) - Number(a.total));
  const grandTotal = sorted.reduce((s, p) => s + Number(p.total || 0), 0);
  const totalBottles = sorted.reduce((s, p) => s + Number(p.bottles || 0), 0);
  const activeSlices = sorted
    .map((p, idx) => ({ ...p, color: VIVID_PIE_COLORS[idx % VIVID_PIE_COLORS.length] }))
    .filter((p) => Number(p.total || 0) > 0);

  return (
    <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[#DDBB75] flex items-center gap-2">
          <PieIcon className="w-4 h-4" /> Ventas por Producto
        </h2>
        <div className="flex items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-full bg-[#2B180E] text-[#E8E1D7] border border-[#C6A15B]/20">
            {totalBottles} bot. equiv.
          </span>
          <span className="px-2.5 py-1 rounded-full bg-[#C6A15B]/15 text-[#DDBB75] font-semibold border border-[#C6A15B]/30">
            {formatUsd(grandTotal)}
          </span>
        </div>
      </div>

      {activeSlices.length === 0 ? (
        <p className="text-xs text-[#A99B8D] py-10 text-center">
          Sin ventas registradas aún para graficar.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={activeSlices}
                  dataKey="total"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {activeSlices.map((entry: any, idx: number) => (
                    <Cell key={idx} fill={entry.color} stroke="#211108" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#2B180E',
                    borderColor: '#C6A15B',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#FFFFFF',
                  }}
                  formatter={(value: any) => formatUsd(value)}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2">
            {sorted.map((p: any, idx: number) => {
              const amount = Number(p.total || 0);
              const pct = grandTotal > 0 ? (amount / grandTotal) * 100 : 0;
              const color = VIVID_PIE_COLORS[idx % VIVID_PIE_COLORS.length];
              return (
                <div key={p.name || idx} className="p-2.5 rounded-xl bg-[#2B180E] flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                    <span className="text-white truncate">{p.name}</span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-bold text-[#DDBB75] block">{formatUsd(amount)}</span>
                    <span className="text-[10px] text-[#A99B8D]">
                      {Number(p.bottles || 0)} bot. • {pct.toFixed(0)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function InventoryPiePanel({
  inventoryItems,
  detailHref,
}: {
  inventoryItems: any[];
  detailHref?: string;
}) {
  const items = inventoryItems || [];
  const totalStockBottles = items.reduce((s: number, it: any) => s + Number(it.totalEquivalentBottles || 0), 0);
  const pieData = items
    .map((it: any, idx: number) => ({
      name: it.product.name,
      value: Number(it.totalEquivalentBottles || 0),
      color: VIVID_PIE_COLORS[idx % VIVID_PIE_COLORS.length],
    }))
    .filter((it: any) => it.value > 0);

  return (
    <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[#DDBB75] flex items-center gap-2">
          <Package className="w-4 h-4" /> Inventario Disponible en Almacén
        </h2>
        <div className="flex items-center gap-3">
          <span className="text-xs px-2.5 py-1 rounded-full bg-[#2B180E] text-[#E8E1D7] border border-[#C6A15B]/20">
            Total: {totalStockBottles} bot. equiv.
          </span>
          {detailHref && (
            <Link href={detailHref} className="text-xs text-[#C6A15B] hover:underline">
              Ver detalle
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-5 h-56">
          {pieData.length === 0 ? (
            <p className="text-xs text-[#A99B8D] py-16 text-center">
              Almacén sin stock disponible (0 unidades).
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {pieData.map((entry: any, idx: number) => (
                    <Cell key={idx} fill={entry.color} stroke="#211108" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#2B180E',
                    borderColor: '#C6A15B',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#FFFFFF',
                  }}
                  formatter={(val: any) => `${val} bot. equiv.`}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {items.map((inv: any, idx: number) => {
            const eq = Number(inv.totalEquivalentBottles || 0);
            const pct = totalStockBottles > 0 ? (eq / totalStockBottles) * 100 : 0;
            const color = VIVID_PIE_COLORS[idx % VIVID_PIE_COLORS.length];
            return (
              <div key={inv.id} className="p-3 rounded-xl bg-[#2B180E] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                  <span className="text-white font-medium truncate">{inv.product.name}</span>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[#DDBB75] font-bold block">
                    {inv.product.presentation === 'CAJA' ? `${inv.boxes} cajas` : `${inv.looseBottles} bot.`}
                  </span>
                  <span className="text-[10px] text-[#A99B8D]">
                    {eq} bot. ({pct.toFixed(0)}%)
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
