'use client';

import { useEffect, useState } from 'react';
import { Edit3, Search, X } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { JoyascoreBadge } from '@/components/ui';
import { apiFetch } from '@/lib/api';

export default function SupervisorClientesPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [sellers, setSellers] = useState<any[]>([]);
  const [sellerFilter, setSellerFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<any>(null);
  const [sellerId, setSellerId] = useState('');
  const [creditDays, setCreditDays] = useState(0);

  const load = async () => {
    const [c, s] = await Promise.all([apiFetch('/customers'), apiFetch('/users/sellers')]);
    setCustomers(c);
    setSellers(s);
  };

  useEffect(() => {
    load();
  }, []);

  const openEdit = (c: any) => {
    setEditing(c);
    setSellerId(c.sellerId || '');
    setCreditDays(c.creditDays || 0);
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch(`/customers/${editing.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ sellerId: sellerId || null, creditDays: Number(creditDays) }),
    });
    setEditing(null);
    load();
  };

  const filtered = customers.filter((c) => {
    const matchesSeller =
      sellerFilter === 'ALL'
        ? true
        : sellerFilter === 'UNASSIGNED'
          ? !c.sellerId
          : c.sellerId === sellerFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.businessName.toLowerCase().includes(q) ||
      c.rif.toLowerCase().includes(q);
    return matchesSeller && matchesSearch;
  });

  return (
    <AppShell allowedRoles={['SUPERVISOR', 'ADMIN_MASTER']} title="Administración de Clientes">
      <div className="space-y-4">
        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#A99B8D] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente o RIF/Cédula..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-xs text-white placeholder-[#A99B8D] focus:outline-none focus:border-[#C6A15B]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#A99B8D]">Vendedor:</span>
            <select
              value={sellerFilter}
              onChange={(e) => setSellerFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#352115] border border-[#C6A15B]/25 text-xs text-[#DDBB75] focus:outline-none focus:border-[#C6A15B]"
            >
              <option value="ALL">Todos ({customers.length})</option>
              <option value="UNASSIGNED">
                Sin asignar ({customers.filter((c) => !c.sellerId).length})
              </option>
              {sellers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({customers.filter((c) => c.sellerId === s.id).length})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 overflow-x-auto">
          {filtered.length === 0 ? (
            <p className="text-xs text-[#A99B8D] text-center py-6">
              No hay clientes para el filtro seleccionado.
            </p>
          ) : (
            <table className="w-full text-xs text-left">
              <thead className="text-[#A99B8D] border-b border-[#C6A15B]/15">
                <tr>
                  <th className="py-2.5 pr-3">Razón Social</th>
                  <th className="py-2.5 px-3">RIF / Cédula</th>
                  <th className="py-2.5 px-3">Vendedor Asignado</th>
                  <th className="py-2.5 px-3">Crédito</th>
                  <th className="py-2.5 px-3">JOYASCORE</th>
                  <th className="py-2.5 pl-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C6A15B]/10">
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 pr-3 font-semibold text-white">{c.businessName}</td>
                    <td className="py-3 px-3 text-[#A99B8D]">{c.rif}</td>
                    <td className="py-3 px-3 text-[#E8E1D7]">{c.seller?.fullName || 'Sin asignar'}</td>
                    <td className="py-3 px-3 text-[#E8E1D7]">{c.creditDays} días</td>
                    <td className="py-3 px-3">
                      <JoyascoreBadge score={c.reputation?.score} classification={c.reputation?.classification} />
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        onClick={() => openEdit(c)}
                        className="inline-flex items-center gap-1 text-[#DDBB75] hover:underline cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Asignar / Crédito
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#2B180E] border border-[#C6A15B]/30 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#DDBB75]">{editing.businessName}</h2>
              <button onClick={() => setEditing(null)} className="text-[#A99B8D] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={saveEdit} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs text-[#A99B8D] mb-1">Vendedor Asignado</label>
                <select
                  value={sellerId}
                  onChange={(e) => setSellerId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                >
                  <option value="">Sin asignar</option>
                  {sellers.map((s) => (
                    <option key={s.id} value={s.id}>{s.fullName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#A99B8D] mb-1">Días de Crédito</label>
                <input
                  type="number"
                  min={0}
                  value={creditDays}
                  onChange={(e) => setCreditDays(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                />
              </div>
              <button type="submit" className="w-full py-3 rounded-xl bg-[#C6A15B] text-[#211108] font-semibold">
                Guardar Cambios
              </button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
