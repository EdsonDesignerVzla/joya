'use client';

import { useEffect, useState } from 'react';
import { Edit3, FileText, MapPin, Plus, Search, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { JoyascoreBadge } from '@/components/ui';
import { CustomerFormModal } from '@/components/CustomerFormModal';
import { CustomerProfileModal } from '@/components/CustomerProfileModal';
import { ConfirmCountdownModal } from '@/components/ConfirmCountdownModal';
import { CustomerFilterButton, EMPTY_CUSTOMER_FILTERS, type CustomerFilters } from '@/components/CustomerFilterBar';
import { useAuth } from '@/context/AuthContext';
import { apiFetch, formatUsd } from '@/lib/api';

export default function VendedorClientesPage() {
  const { user } = useAuth();
  const isVendedor = user?.roleCode === 'VENDEDOR';
  const [customers, setCustomers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<CustomerFilters>(EMPTY_CUSTOMER_FILTERS);
  const [loading, setLoading] = useState(true);
  const [formTarget, setFormTarget] = useState<any | null | undefined>(undefined);
  const [selected, setSelected] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async (q = search, f = filters) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('search', q.trim());
      if (f.customerType) params.set('customerType', f.customerType);
      if (f.state) params.set('state', f.state);
      if (f.municipality) params.set('municipality', f.municipality);
      if (f.parish) params.set('parish', f.parish);
      const qs = params.toString();
      const data = await apiFetch<any[]>(`/customers${qs ? `?${qs}` : ''}`);
      setCustomers(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(search, filters);
  }, [filters]);

  const openDetail = async (id: string) => {
    const detail = await apiFetch(`/customers/${id}`);
    setSelected(detail);
  };

  const handleQuickDelete = (e: React.MouseEvent, c: any) => {
    e.stopPropagation();
    setDeleteTarget(c);
  };

  const confirmQuickDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiFetch<{ ok: boolean; requested?: boolean; message?: string }>(
        `/customers/${deleteTarget.id}`,
        { method: 'DELETE' },
      );
      setDeleteTarget(null);
      if (res?.requested) {
        window.alert(res.message || 'Solicitud de eliminación enviada al Supervisor');
      }
      load(search, filters);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppShell allowedRoles={['VENDEDOR', 'SUPERVISOR', 'ADMIN_MASTER']} title="Clientes">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#A99B8D] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                load(e.target.value, filters);
              }}
              placeholder="Buscar por razón social o RIF..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-sm text-white placeholder-[#A99B8D] focus:outline-none focus:border-[#C6A15B]"
            />
          </div>
          <div className="flex items-center gap-2">
            <CustomerFilterButton filters={filters} onChange={setFilters} />
            <button
              onClick={() => setFormTarget(null)}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#C6A15B] hover:bg-[#DDBB75] text-[#211108] font-semibold text-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Nuevo Cliente
            </button>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-[#A99B8D]">Cargando clientes...</p>
        ) : customers.length === 0 ? (
          <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-8 text-center text-sm text-[#A99B8D]">
            No hay clientes registrados.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {customers.map((c) => {
              const pendingAr = c.accountsReceivable || [];
              const debt = pendingAr.reduce((s: number, a: any) => s + Number(a.balance), 0);
              const notesCount = c.deliveryNotes?.length || 0;
              const owedCorrelatives = pendingAr
                .map((a: any) => a.deliveryNote?.correlative)
                .filter(Boolean)
                .join(', ');
              const hasGps = Boolean(c.locations?.[0]);

              return (
                <div
                  key={c.id}
                  onClick={() => openDetail(c.id)}
                  className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 hover:border-[#C6A15B]/60 p-4 cursor-pointer transition space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-white truncate">{c.businessName}</h3>
                      <p className="text-xs text-[#A99B8D]">
                        {c.customerType === 'PERSONA_NATURAL' ? 'Cédula' : 'RIF'}: {c.rif}
                      </p>
                    </div>
                    <JoyascoreBadge score={c.reputation?.score} classification={c.reputation?.classification} />
                  </div>

                  <p className="text-xs text-[#E8E1D7] line-clamp-1">
                    {[c.state, c.municipality, c.parish].filter(Boolean).join(' • ') || c.fiscalAddress}
                  </p>

                  {/* Quick indicators: Notes count, GPS, Debt */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#211108] text-[#DDBB75] border border-[#C6A15B]/20">
                      <FileText className="w-3 h-3" /> {notesCount} nota(s)
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border ${
                        hasGps
                          ? 'bg-[#239B68]/15 text-[#239B68] border-[#239B68]/30'
                          : 'bg-[#211108] text-[#A99B8D] border-[#C6A15B]/15'
                      }`}
                    >
                      <MapPin className="w-3 h-3" /> {hasGps ? 'GPS' : 'Sin GPS'}
                    </span>
                    {c.deleteRequestedAt && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#E89A3C]/20 text-[#E89A3C] border border-[#E89A3C]/40 font-semibold">
                        Eliminación pendiente
                      </span>
                    )}
                  </div>

                  {debt > 0 && owedCorrelatives && (
                    <p className="text-[11px] text-[#E89A3C] truncate">
                      Debe: {owedCorrelatives}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-[#C6A15B]/10 text-xs">
                    {debt > 0 ? (
                      <span className="text-[#E89A3C] font-semibold">Debe: {formatUsd(debt)}</span>
                    ) : (
                      <span className="text-[#239B68]">Al día ($0.00)</span>
                    )}
                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => openDetail(c.id).then(() => {})}
                        className="hidden"
                      />
                      <button
                        type="button"
                        title="Editar cliente"
                        onClick={async (e) => {
                          e.stopPropagation();
                          const detail = await apiFetch(`/customers/${c.id}`);
                          setFormTarget(detail);
                        }}
                        className="p-1.5 rounded-lg bg-[#211108] text-[#DDBB75] hover:text-white cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Eliminar cliente"
                        onClick={(e) => handleQuickDelete(e, c)}
                        className="p-1.5 rounded-lg bg-[#211108] text-[#D9534F] hover:bg-[#D9534F]/20 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {formTarget !== undefined && (
        <CustomerFormModal
          initialData={formTarget}
          onClose={() => setFormTarget(undefined)}
          onSaved={() => {
            setFormTarget(undefined);
            load(search);
            if (selected) openDetail(selected.id);
          }}
        />
      )}

      {selected && (
        <CustomerProfileModal
          customer={selected}
          onClose={() => setSelected(null)}
          onRefresh={() => {
            openDetail(selected.id);
            load(search);
          }}
          onEdit={(c) => {
            setSelected(null);
            setFormTarget(c);
          }}
          onDeleted={() => {
            setSelected(null);
            load(search);
          }}
        />
      )}
      <ConfirmCountdownModal
        open={Boolean(deleteTarget)}
        title={isVendedor ? 'Solicitar Eliminación de Cliente' : 'Eliminar Cliente'}
        description={
          deleteTarget
            ? isVendedor
              ? `¿Enviar solicitud al Supervisor para eliminar al cliente "${deleteTarget.businessName}" (${deleteTarget.rif})?`
              : `¿Seguro que deseas eliminar al cliente "${deleteTarget.businessName}" (${deleteTarget.rif})?`
            : ''
        }
        confirmLabel={isVendedor ? 'Enviar Solicitud' : 'Eliminar Cliente'}
        variant="danger"
        loading={deleting}
        onConfirm={confirmQuickDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppShell>
  );
}
