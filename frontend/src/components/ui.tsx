'use client';

import React from 'react';

export function KpiCard({
  label,
  value,
  sub,
  icon,
  tone = 'gold',
  onClick,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon?: React.ReactNode;
  tone?: 'gold' | 'green' | 'orange' | 'red' | 'neutral';
  onClick?: () => void;
}) {
  const valueColor =
    tone === 'green'
      ? 'text-[#239B68]'
      : tone === 'orange'
        ? 'text-[#E89A3C]'
        : tone === 'red'
          ? 'text-[#D9534F]'
          : tone === 'neutral'
            ? 'text-white'
            : 'text-[#DDBB75]';

  return (
    <div
      onClick={onClick}
      className={`rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-4 shadow-sm ${
        onClick ? 'cursor-pointer hover:border-[#C6A15B]/60 transition' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-[#A99B8D]">{label}</span>
        {icon && <span className="text-[#C6A15B]">{icon}</span>}
      </div>
      <div className={`text-xl xl:text-2xl font-bold mt-2 tabular-nums leading-tight break-words ${valueColor}`}>
        {value}
      </div>
      {sub && <div className="text-[11px] text-[#E8E1D7]/80 mt-1">{sub}</div>}
    </div>
  );
}

export function JoyascoreBadge({
  score,
  classification,
}: {
  score?: number | null;
  classification?: string;
}) {
  if (score === null || score === undefined || classification === 'SIN_HISTORIAL') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#2B180E] text-[#A99B8D] border border-[#C6A15B]/20">
        Sin historial
      </span>
    );
  }

  let color = 'bg-[#239B68]/20 text-[#239B68] border-[#239B68]/40';
  let label = 'Excelente';
  if (score < 40) {
    color = 'bg-[#D9534F]/20 text-[#D9534F] border-[#D9534F]/40';
    label = 'Riesgoso';
  } else if (score < 60) {
    color = 'bg-[#E89A3C]/20 text-[#E89A3C] border-[#E89A3C]/40';
    label = 'Regular';
  } else if (score < 75) {
    color = 'bg-[#C6A15B]/20 text-[#DDBB75] border-[#C6A15B]/40';
    label = 'Bueno';
  } else if (score < 90) {
    color = 'bg-[#239B68]/15 text-[#239B68] border-[#239B68]/30';
    label = 'Muy bueno';
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${color}`}>
      <span>{Math.round(score)}/100</span>
      <span>•</span>
      <span>{label}</span>
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    PAGADA: { label: 'Pagada', cls: 'bg-[#239B68]/20 text-[#239B68] border-[#239B68]/40' },
    CONFIRMADA: { label: 'Confirmada', cls: 'bg-[#239B68]/20 text-[#239B68] border-[#239B68]/40' },
    ACTIVO: { label: 'Activo', cls: 'bg-[#239B68]/20 text-[#239B68] border-[#239B68]/40' },
    ABONO_PARCIAL: { label: 'Abono parcial', cls: 'bg-[#E89A3C]/20 text-[#E89A3C] border-[#E89A3C]/40' },
    PENDIENTE: { label: 'Por aprobar', cls: 'bg-[#C6A15B]/20 text-[#DDBB75] border-[#C6A15B]/40' },
    RECHAZADO: { label: 'Rechazado', cls: 'bg-[#D9534F]/20 text-[#D9534F] border-[#D9534F]/40' },
    PENDIENTE_INSTALACION: { label: 'Pendiente', cls: 'bg-[#C6A15B]/20 text-[#DDBB75] border-[#C6A15B]/40' },
    DETERIORADO: { label: 'Deteriorado', cls: 'bg-[#E89A3C]/20 text-[#E89A3C] border-[#E89A3C]/40' },
    VENCIDA: { label: 'Vencida', cls: 'bg-[#D9534F]/20 text-[#D9534F] border-[#D9534F]/40' },
    ANULADA: { label: 'Anulada', cls: 'bg-[#D9534F]/20 text-[#D9534F] border-[#D9534F]/40' },
  };
  const cfg = map[status] || { label: status, cls: 'bg-[#2B180E] text-[#E8E1D7] border-[#C6A15B]/20' };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

export function Pagination({
  page,
  totalItems,
  pageSize,
  onPageChange,
}: {
  page: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs">
      <span className="text-[#A99B8D]">
        Mostrando {start}–{end} de {totalItems}
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="px-3 py-1.5 rounded-lg bg-[#352115] border border-[#C6A15B]/25 text-[#DDBB75] disabled:opacity-40 cursor-pointer"
        >
          Anterior
        </button>
        <span className="text-[#E8E1D7] font-medium">
          Página {safePage} de {totalPages}
        </span>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="px-3 py-1.5 rounded-lg bg-[#352115] border border-[#C6A15B]/25 text-[#DDBB75] disabled:opacity-40 cursor-pointer"
        >
          Siguiente
        </button>
      </div>
    </div>
  );
}
