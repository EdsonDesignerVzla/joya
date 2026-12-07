'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Check, Edit3, Eye, Plus, Search, Trash2, X } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { JoyascoreBadge } from '@/components/ui';
import { CustomerFormModal } from '@/components/CustomerFormModal';
import { CustomerProfileModal } from '@/components/CustomerProfileModal';
import { ConfirmCountdownModal } from '@/components/ConfirmCountdownModal';
import { CustomerFilterButton, EMPTY_CUSTOMER_FILTERS, type CustomerFilters } from '@/components/CustomerFilterBar';
import { useAuth } from '@/context/AuthContext';
import { apiFetch, formatUsd } from '@/lib/api';

export default function SupervisorClientesPage() {
  const { user } = useAuth();
  const isAdmin = user?.roleCode === 'ADMIN_MASTER';
  const [customers, setCustomers] = useState<any[]>([]);
  const [sellers, setSellers] = useState<any[]>([]);
  const [sellerFilter, setSellerFilter] = useState('ALL');
  const [filters, setFilters] = useState<CustomerFilters>(EMPTY_CUSTOMER_FILTERS);
  const [search, setSearch] = useState('');
  const [formTarget, setFormTarget] = useState<any | null | undefined>(undefined);
  const [selected, setSelected] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    const [c, s] = await Promise.all([apiFetch('/customers'), apiFetch('/users/sellers')]);
    setCustomers(c);
    setSellers(s);
  };

  useEffect(() => {
    load();
  }, []);

  const openDetail = async (id: string) => {
    const detail = await apiFetch(`/customers/${id}`);
    setSelected(detail);
  };

  const handleDelete = (c: any) => {
    setDeleteTarget(c);
  };

  const confirmSupervisorDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/customers/${deleteTarget.id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      load();
    } finally {
      setDeleting(false);
    }
  };

  const handleRejectDelete = async (c: any) => {
    await apiFetch(`/customers/${c.id}/reject-delete`, { method: 'POST' });
    load();
  };

  const pendingDeletes = customers.filter((c) => Boolean(c.deleteRequestedAt));

  const filtered = customers.filter((c) => {
    const matchesSeller =
      sellerFilter === 'ALL'
        ? true
        : sellerFilter === 'UNASSIGNED'
          ? !c.sellerId
          : c.sellerId === sellerFilter;
    if (!matchesSeller) return false;
    if (filters.customerType && c.customerType !== filters.customerType) return false;
    if (filters.state && c.state !== filters.state) return false;
    if (filters.municipality && c.municipality !== filters.municipality) return false;
    if (filters.parish && c.parish !== filters.parish) return false;
    const q = search.trim().toLowerCase();
    return (
      !q ||
      c.businessName.toLowerCase().includes(q) ||
      c.rif.toLowerCase().includes(q)
    );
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
            <CustomerFilterButton filters={filters} onChange={setFilters} />
            <button
              onClick={() => setFormTarget(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C6A15B] hover:bg-[#DDBB75] text-[#211108] font-semibold text-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Nuevo Cliente
            </button>
          </div>
        </div>

        {/* Pending Delete Requests Banner */}
        {pendingDeletes.length > 0 && (
          <div className="rounded-2xl bg-[#D9534F]/10 border border-[#D9534F]/35 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#E89A3C]">
              <AlertTriangle className="w-4 h-4" />
              <span>Solicitudes de Eliminación de Clientes ({pendingDeletes.length})</span>
            </div>
            <div className="space-y-2">
              {pendingDeletes.map((c) => {
                const cDebt = (c.accountsReceivable || []).reduce((s: number, a: any) => s + Number(a.balance), 0);
                const needsAdmin = cDebt > 0 && !isAdmin;
                return (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 bg-[#2B180E] border border-[#C6A15B]/20 rounded-xl px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-white">{c.businessName}</span>
                      <span className="text-[#A99B8D] ml-2">({c.rif})</span>
                      {cDebt > 0 && (
                        <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#D9534F]/20 text-[#D9534F]">
                          Deuda: {formatUsd(cDebt)}
                        </span>
                      )}
                      {c.deleteReason && (
                        <p className="text-[11px] text-[#A99B8D] mt-0.5">Motivo: {c.deleteReason}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {needsAdmin ? (
                        <span className="text-[11px] text-[#E89A3C] font-semibold">
                          Requiere aprobación del Admin
                        </span>
                      ) : (
                        <button
                          onClick={() => handleDelete(c)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#D9534F] text-white font-semibold hover:bg-red-600 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Aprobar Eliminación
                        </button>
                      )}
                      <button
                        onClick={() => handleRejectDelete(c)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#352115] border border-[#C6A15B]/25 text-[#E8E1D7] hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" /> Rechazar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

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
                  <th className="py-2.5 px-3">Vendedor</th>
                  <th className="py-2.5 px-3">Notas</th>
                  <th className="py-2.5 px-3">Deuda ($)</th>
                  <th className="py-2.5 px-3">JOYASCORE</th>
                  <th className="py-2.5 pl-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C6A15B]/10">
                {filtered.map((c) => {
                  const pendingAr = c.accountsReceivable || [];
                  const debt = pendingAr.reduce((s: number, a: any) => s + Number(a.balance), 0);
                  const notesCount = c.deliveryNotes?.length || 0;
                  const owedCorrelatives = pendingAr
                    .map((a: any) => a.deliveryNote?.correlative)
                    .filter(Boolean)
                    .join(', ');

                  return (
                    <tr
                      key={c.id}
                      onClick={() => openDetail(c.id)}
                      className="hover:bg-[#211108]/40 cursor-pointer"
                    >
                      <td className="py-3 pr-3 font-semibold text-white">{c.businessName}</td>
                      <td className="py-3 px-3 text-[#A99B8D]">{c.rif}</td>
                      <td className="py-3 px-3 text-[#E8E1D7]">{c.seller?.fullName || 'Sin asignar'}</td>
                      <td className="py-3 px-3 text-[#DDBB75] font-semibold">{notesCount}</td>
                      <td className="py-3 px-3">
                        {debt > 0 ? (
                          <div>
                            <span className="text-[#E89A3C] font-semibold">{formatUsd(debt)}</span>
                            {owedCorrelatives && (
                              <p className="text-[10px] text-[#A99B8D] truncate max-w-[140px]">
                                {owedCorrelatives}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#239B68]">Al día</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <JoyascoreBadge score={c.reputation?.score} classification={c.reputation?.classification} />
                      </td>
                      <td className="py-3 pl-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => openDetail(c.id)}
                            title="Ver perfil"
                            className="text-[#DDBB75] hover:text-white cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={async () => {
                              const detail = await apiFetch(`/customers/${c.id}`);
                              setFormTarget(detail);
                            }}
                            title="Editar"
                            className="text-[#DDBB75] hover:text-white cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(c)}
                            title="Eliminar"
                            className="text-[#D9534F] hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {formTarget !== undefined && (
        <CustomerFormModal
          initialData={formTarget}
          sellers={sellers}
          canAssignSeller={true}
          onClose={() => setFormTarget(undefined)}
          onSaved={() => {
            setFormTarget(undefined);
            load();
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
            load();
          }}
          onEdit={(c) => {
            setSelected(null);
            setFormTarget(c);
          }}
          onDeleted={() => {
            setSelected(null);
            load();
          }}
        />
      )}
      <ConfirmCountdownModal
        open={Boolean(deleteTarget)}
        title="Confirmar Eliminación de Cliente"
        description={
          deleteTarget
            ? `¿Aprobar y eliminar al cliente "${deleteTarget.businessName}" (${deleteTarget.rif}) del sistema?`
            : ''
        }
        confirmLabel="Eliminar Cliente"
        variant="danger"
        loading={deleting}
        onConfirm={confirmSupervisorDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppShell>
  );
}
