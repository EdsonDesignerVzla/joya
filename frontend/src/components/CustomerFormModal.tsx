'use client';

import { useEffect, useState } from 'react';
import { MapPin, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { STATE_NAMES, getMunicipalities, getParishes } from '@/lib/venezuelaLocations';

interface CustomerFormModalProps {
  initialData?: any | null;
  sellers?: any[];
  canAssignSeller?: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export function CustomerFormModal({
  initialData,
  sellers = [],
  canAssignSeller = false,
  onClose,
  onSaved,
}: CustomerFormModalProps) {
  const isEditing = Boolean(initialData?.id);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    customerType: (initialData?.customerType || 'LOCAL_COMERCIAL') as 'LOCAL_COMERCIAL' | 'PERSONA_NATURAL',
    businessName: initialData?.businessName || '',
    rif: initialData?.rif || '',
    fiscalAddress: initialData?.fiscalAddress || '',
    commercialAddress: initialData?.commercialAddress || '',
    state: initialData?.state || '',
    municipality: initialData?.municipality || '',
    parish: initialData?.parish || '',
    phone: initialData?.phone || '',
    email: initialData?.email || '',
    contactPerson: initialData?.contactPerson || '',
    creditDays: initialData?.creditDays ?? 0,
    sellerId: initialData?.sellerId || '',
    latitude: initialData?.locations?.[0]?.latitude != null ? String(initialData.locations[0].latitude) : '',
    longitude: initialData?.locations?.[0]?.longitude != null ? String(initialData.locations[0].longitude) : '',
  });

  useEffect(() => {
    if (!initialData) return;
    setForm({
      customerType: initialData.customerType || 'LOCAL_COMERCIAL',
      businessName: initialData.businessName || '',
      rif: initialData.rif || '',
      fiscalAddress: initialData.fiscalAddress || '',
      commercialAddress: initialData.commercialAddress || '',
      state: initialData.state || '',
      municipality: initialData.municipality || '',
      parish: initialData.parish || '',
      phone: initialData.phone || '',
      email: initialData.email || '',
      contactPerson: initialData.contactPerson || '',
      creditDays: initialData.creditDays ?? 0,
      sellerId: initialData.sellerId || '',
      latitude: initialData.locations?.[0]?.latitude != null ? String(initialData.locations[0].latitude) : '',
      longitude: initialData.locations?.[0]?.longitude != null ? String(initialData.locations[0].longitude) : '',
    });
  }, [initialData]);

  const captureGps = () => {
    setError('');
    if (!navigator.geolocation) {
      setError('Geolocalización no disponible en este dispositivo');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setForm((f) => ({
          ...f,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        })),
      () => setError('No se pudo obtener la ubicación GPS. Verifique los permisos.'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload: any = {
        customerType: form.customerType,
        businessName: form.businessName,
        rif: form.rif,
        fiscalAddress: form.fiscalAddress,
        commercialAddress: form.commercialAddress,
        state: form.state || null,
        municipality: form.municipality || null,
        parish: form.parish || null,
        phone: form.phone,
        email: form.email,
        contactPerson: form.contactPerson,
        creditDays: Number(form.creditDays),
        ...(canAssignSeller ? { sellerId: form.sellerId || null } : {}),
        ...(form.latitude && form.longitude
          ? { latitude: Number(form.latitude), longitude: Number(form.longitude) }
          : {}),
      };

      if (isEditing) {
        await apiFetch(`/customers/${initialData.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/customers', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      onSaved();
    } catch (err: any) {
      setError(err.message || 'Error al guardar cliente');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-lg rounded-2xl bg-[#2B180E] border border-[#C6A15B]/30 p-6 space-y-4 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#DDBB75]">
            {isEditing ? 'Editar Ficha de Cliente' : 'Registrar Nuevo Cliente'}
          </h2>
          <button onClick={onClose} className="text-[#A99B8D] hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && <div className="p-2.5 rounded-xl bg-[#D9534F]/20 text-xs text-[#D9534F]">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-3 text-sm">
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

          {/* Zona / Ubicación: Estado, Municipio, Parroquia */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={form.state}
              onChange={(e) =>
                setForm({ ...form, state: e.target.value, municipality: '', parish: '' })
              }
              className="px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-xs text-white"
            >
              <option value="">Estado...</option>
              {STATE_NAMES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <select
              value={form.municipality}
              disabled={!form.state}
              onChange={(e) => setForm({ ...form, municipality: e.target.value, parish: '' })}
              className="px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-xs text-white disabled:opacity-45"
            >
              <option value="">Municipio...</option>
              {getMunicipalities(form.state).map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <select
              value={form.parish}
              disabled={!form.municipality}
              onChange={(e) => setForm({ ...form, parish: e.target.value })}
              className="px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-xs text-white disabled:opacity-45"
            >
              <option value="">Parroquia...</option>
              {getParishes(form.state, form.municipality).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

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

          {canAssignSeller && (
            <select
              value={form.sellerId}
              onChange={(e) => setForm({ ...form, sellerId: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
            >
              <option value="">Sin vendedor asignado</option>
              {sellers.map((s) => (
                <option key={s.id} value={s.id}>
                  Vendedor: {s.fullName}
                </option>
              ))}
            </select>
          )}

          {/* GPS / Google Maps Coordinates */}
          <div className="p-3 rounded-xl bg-[#352115] border border-[#C6A15B]/20 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#DDBB75] font-semibold">Ubicación GPS (Google Maps)</span>
              <button
                type="button"
                onClick={captureGps}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2B180E] border border-[#C6A15B]/35 text-xs text-[#DDBB75] hover:border-[#C6A15B] cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" /> Capturar GPS
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                placeholder="Latitud (ej: 10.1620)"
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                className="px-3 py-2 rounded-lg bg-[#2B180E] border border-[#C6A15B]/20 text-xs text-white"
              />
              <input
                placeholder="Longitud (ej: -68.0077)"
                value={form.longitude}
                onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                className="px-3 py-2 rounded-lg bg-[#2B180E] border border-[#C6A15B]/20 text-xs text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-[#C6A15B] hover:bg-[#DDBB75] text-[#211108] font-semibold cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Guardando...' : isEditing ? 'Guardar Cambios' : 'Guardar Cliente'}
          </button>
        </form>
      </div>
    </div>
  );
}
