'use client';

import { useState } from 'react';
import { Filter, X } from 'lucide-react';
import { STATE_NAMES, getMunicipalities, getParishes } from '@/lib/venezuelaLocations';

export interface CustomerFilters {
  customerType: string;
  state: string;
  municipality: string;
  parish: string;
}

export const EMPTY_CUSTOMER_FILTERS: CustomerFilters = {
  customerType: '',
  state: '',
  municipality: '',
  parish: '',
};

export function CustomerFilterButton({
  filters,
  onChange,
}: {
  filters: CustomerFilters;
  onChange: (next: CustomerFilters) => void;
}) {
  const [open, setOpen] = useState(false);

  const activeCount = [
    filters.customerType,
    filters.state,
    filters.municipality,
    filters.parish,
  ].filter(Boolean).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
          activeCount > 0 || open
            ? 'bg-[#C6A15B]/20 border-[#C6A15B] text-[#DDBB75]'
            : 'bg-[#352115] border-[#C6A15B]/25 text-[#E8E1D7] hover:border-[#C6A15B]'
        }`}
      >
        <Filter className="w-3.5 h-3.5" />
        <span>Filtrar</span>
        {activeCount > 0 && (
          <span className="px-1.5 py-0.2 rounded-full bg-[#C6A15B] text-[#211108] text-[10px] font-bold">
            {activeCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 z-40 w-80 sm:w-96 rounded-2xl bg-[#2B180E] border border-[#C6A15B]/35 p-4 shadow-2xl space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#DDBB75]">Filtrar Clientes</span>
            <div className="flex items-center gap-2">
              {activeCount > 0 && (
                <button
                  type="button"
                  onClick={() => onChange(EMPTY_CUSTOMER_FILTERS)}
                  className="text-[11px] text-[#E89A3C] hover:underline cursor-pointer"
                >
                  Limpiar
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-[#A99B8D] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Tipo de cliente */}
          <div className="space-y-1.5">
            <label className="block text-[11px] text-[#A99B8D]">Tipo de Cliente</label>
            <div className="grid grid-cols-3 gap-1.5 text-[11px]">
              {[
                { id: '', label: 'Todos' },
                { id: 'PERSONA_NATURAL', label: 'Persona Natural' },
                { id: 'LOCAL_COMERCIAL', label: 'Jurídico' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChange({ ...filters, customerType: t.id })}
                  className={`py-1.5 px-2 rounded-lg border font-medium transition cursor-pointer ${
                    filters.customerType === t.id
                      ? 'bg-[#C6A15B] text-[#211108] border-[#C6A15B] font-semibold'
                      : 'bg-[#352115] text-[#E8E1D7] border-[#C6A15B]/20 hover:border-[#C6A15B]/50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Ubicación / Zona */}
          <div className="space-y-2 pt-1 border-t border-[#C6A15B]/15">
            <label className="block text-[11px] text-[#A99B8D]">Ubicación / Zona</label>
            <select
              value={filters.state}
              onChange={(e) =>
                onChange({ ...filters, state: e.target.value, municipality: '', parish: '' })
              }
              className="w-full px-3 py-2 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-xs text-white"
            >
              <option value="">Todos los Estados</option>
              {STATE_NAMES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              value={filters.municipality}
              disabled={!filters.state}
              onChange={(e) =>
                onChange({ ...filters, municipality: e.target.value, parish: '' })
              }
              className="w-full px-3 py-2 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-xs text-white disabled:opacity-45"
            >
              <option value="">Todos los Municipios</option>
              {getMunicipalities(filters.state).map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <select
              value={filters.parish}
              disabled={!filters.municipality}
              onChange={(e) => onChange({ ...filters, parish: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-xs text-white disabled:opacity-45"
            >
              <option value="">Todas las Parroquias</option>
              {getParishes(filters.state, filters.municipality).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
