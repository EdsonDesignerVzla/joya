'use client';

import { useEffect, useState } from 'react';
import { MapPin, Plus, Search, X } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { JoyascoreBadge, StatusBadge } from '@/components/ui';
import { apiFetch } from '@/lib/api';

export default function VendedorClientesPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    customerType: 'LOCAL_COMERCIAL' as 'LOCAL_COMERCIAL' | 'PERSONA_NATURAL',
    businessName: '',
    rif: '',
    fiscalAddress: '',
    commercialAddress: '',
    phone: '',
    email: '',
    contactPerson: '',
    creditDays: 0,
    latitude: '',
    longitude: '',
  });

  const load = async (q = '') => {
    setLoading(true);
    try {
      const data = await apiFetch<any[]>(`/customers${q ? `?search=${encodeURIComponent(q)}` : ''}`);
      setCustomers(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const captureGps = (onResult: (lat: number, lng: number) => void) => {
    if (!navigator.geolocation) {
      setError('Geolocalización no disponible en este dispositivo');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => onResult(pos.coords.latitude, pos.coords.longitude),
      () => setError('No se pudo obtener la ubicación GPS. Verifique los permisos.'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/customers', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          creditDays: Number(form.creditDays),
          ...(form.latitude && form.longitude
            ? { latitude: Number(form.latitude), longitude: Number(form.longitude) }
            : {}),
        }),
      });
      setShowNew(false);
      setForm({
        customerType: 'LOCAL_COMERCIAL',
        businessName: '',
        rif: '',
        fiscalAddress: '',
        commercialAddress: '',
        phone: '',
        email: '',
        contactPerson: '',
        creditDays: 0,
        latitude: '',
        longitude: '',
      });
      load(search);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const openDetail = async (id: string) => {
    const detail = await apiFetch(`/customers/${id}`);
    setSelected(detail);
  };

  const updateClientGps = async (id: string) => {
    captureGps(async (lat, lng) => {
      await apiFetch(`/customers/${id}/locations`, {
        method: 'POST',
        body: JSON.stringify({ latitude: lat, longitude: lng, notes: 'Actualización en visita' }),
      });
      openDetail(id);
    });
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
                load(e.target.value);
              }}
              placeholder="Buscar por razón social o RIF..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-sm text-white placeholder-[#A99B8D] focus:outline-none focus:border-[#C6A15B]"
            />
          </div>
          <button
            onClick={() => setShowNew(true)}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#C6A15B] hover:bg-[#DDBB75] text-[#211108] font-semibold text-sm"
          >
            <Plus className="w-4 h-4" /> Nuevo Cliente
          </button>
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
              const debt = (c.accountsReceivable || []).reduce((s: number, a: any) => s + Number(a.balance), 0);
              return (
                <div
                  key={c.id}
                  onClick={() => openDetail(c.id)}
                  className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 hover:border-[#C6A15B]/60 p-4 cursor-pointer transition space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-white">{c.businessName}</h3>
                      <p className="text-xs text-[#A99B8D]">
                        {c.customerType === 'PERSONA_NATURAL' ? 'Cédula' : 'RIF'}: {c.rif}
                      </p>
                    </div>
                    <JoyascoreBadge score={c.reputation?.score} classification={c.reputation?.classification} />
                  </div>
                  <p className="text-xs text-[#E8E1D7] line-clamp-1">{c.fiscalAddress}</p>
                  <div className="flex items-center justify-between pt-2 border-t border-[#C6A15B]/10 text-xs">
                    <span className="text-[#A99B8D]">{c.phone}</span>
                    {debt > 0 ? (
                      <span className="text-[#E89A3C] font-semibold">Saldo: ${debt.toFixed(2)}</span>
                    ) : (
                      <span className="text-[#239B68]">Al día</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Nuevo Cliente */}
      {showNew && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-[#2B180E] border border-[#C6A15B]/30 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#DDBB75]">Registrar Nuevo Cliente</h2>
              <button onClick={() => setShowNew(false)} className="text-[#A99B8D] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && <div className="p-2.5 rounded-xl bg-[#D9534F]/20 text-xs text-[#D9534F]">{error}</div>}
            <form onSubmit={handleCreate} className="space-y-3 text-sm">
              {/* Tipo de Cliente */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#211108] border border-[#C6A15B]/20">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, customerType: 'LOCAL_COMERCIAL' })}
                  className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    form.customerType === 'LOCAL_COMERCIAL'
                      ? 'bg-[#C6A15B] text-[#211108]'
                      : 'text-[#A99B8D] hover:text-white'
                  }`}
                >
                  Local Comercial
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, customerType: 'PERSONA_NATURAL' })}
                  className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    form.customerType === 'PERSONA_NATURAL'
                      ? 'bg-[#C6A15B] text-[#211108]'
                      : 'text-[#A99B8D] hover:text-white'
                  }`}
                >
                  Persona Natural
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  placeholder={
                    form.customerType === 'PERSONA_NATURAL'
                      ? 'Nombre Completo *'
                      : 'Razón Social / Local Comercial *'
                  }
                  value={form.businessName}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                  className="px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                />
                <input
                  required
                  placeholder={
                    form.customerType === 'PERSONA_NATURAL'
                      ? 'Cédula (Ej: V-12345678) *'
                      : 'RIF (Ej: J-12345678-9) *'
                  }
                  value={form.rif}
                  onChange={(e) => setForm({ ...form, rif: e.target.value })}
                  className="px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                />
              </div>
              <input
                required
                placeholder={form.customerType === 'PERSONA_NATURAL' ? 'Dirección *' : 'Dirección Fiscal *'}
                value={form.fiscalAddress}
                onChange={(e) => setForm({ ...form, fiscalAddress: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
              />
              {form.customerType === 'LOCAL_COMERCIAL' && (
                <input
                  placeholder="Dirección Comercial (opcional)"
                  value={form.commercialAddress}
                  onChange={(e) => setForm({ ...form, commercialAddress: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                />
              )}
              <div className={`grid grid-cols-1 ${form.customerType === 'LOCAL_COMERCIAL' ? 'sm:grid-cols-2' : ''} gap-3`}>
                <input
                  required
                  placeholder="Teléfono *"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                />
                {form.customerType === 'LOCAL_COMERCIAL' && (
                  <input
                    placeholder="Persona de Contacto"
                    value={form.contactPerson}
                    onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                    className="px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                  />
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  placeholder="Correo electrónico"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                />
                <select
                  value={form.creditDays}
                  onChange={(e) => setForm({ ...form, creditDays: Number(e.target.value) })}
                  className="px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                >
                  <option value={0}>Contado (0 días)</option>
                  <option value={7}>7 días</option>
                  <option value={15}>15 días</option>
                  <option value={30}>30 días</option>
                  <option value={45}>45 días</option>
                  <option value={60}>60 días</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    captureGps((lat, lng) =>
                      setForm((f) => ({ ...f, latitude: lat.toFixed(6), longitude: lng.toFixed(6) })),
                    )
                  }
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#352115] border border-[#C6A15B]/30 text-xs text-[#DDBB75]"
                >
                  <MapPin className="w-3.5 h-3.5" /> Capturar GPS
                </button>
                {form.latitude && (
                  <span className="text-xs text-[#239B68]">
                    {form.latitude}, {form.longitude}
                  </span>
                )}
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#C6A15B] hover:bg-[#DDBB75] text-[#211108] font-semibold"
              >
                Guardar Cliente
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Ficha del Cliente */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-[#2B180E] border border-[#C6A15B]/30 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold text-[#DDBB75]">{selected.businessName}</h2>
                <p className="text-xs text-[#A99B8D]">RIF: {selected.rif} • {selected.phone}</p>
              </div>
              <button onClick={() => setSelected(null)} className="text-[#A99B8D] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <JoyascoreBadge score={selected.reputation?.score} classification={selected.reputation?.classification} />
              <button
                onClick={() => updateClientGps(selected.id)}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#352115] border border-[#C6A15B]/30 text-xs text-[#DDBB75]"
              >
                <MapPin className="w-3.5 h-3.5" /> Actualizar GPS
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#352115] p-4 rounded-xl">
              <div><span className="text-[#A99B8D]">Dirección Fiscal:</span> {selected.fiscalAddress}</div>
              <div><span className="text-[#A99B8D]">Contacto:</span> {selected.contactPerson || '—'}</div>
              <div><span className="text-[#A99B8D]">Crédito:</span> {selected.creditDays} días</div>
              <div>
                <span className="text-[#A99B8D]">Último GPS:</span>{' '}
                {selected.locations?.[0]
                  ? `${selected.locations[0].latitude.toFixed(5)}, ${selected.locations[0].longitude.toFixed(5)}`
                  : 'No registrado'}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[#DDBB75] mb-2">Notas de Entrega</h3>
              {selected.deliveryNotes?.length === 0 ? (
                <p className="text-xs text-[#A99B8D]">Sin notas registradas.</p>
              ) : (
                <div className="space-y-2">
                  {selected.deliveryNotes?.map((n: any) => (
                    <div key={n.id} className="flex items-center justify-between p-2.5 rounded-xl bg-[#352115] text-xs">
                      <div>
                        <span className="font-semibold text-white">{n.correlative}</span>
                        <span className="text-[#A99B8D] ml-2">
                          {new Date(n.issuedAt).toLocaleDateString('es-VE')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[#DDBB75] font-semibold">${Number(n.total).toFixed(2)}</span>
                        <StatusBadge status={n.accountReceivable?.status || n.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
