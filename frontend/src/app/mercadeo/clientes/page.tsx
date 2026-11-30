'use client';

import { useEffect, useState } from 'react';
import { Camera, MapPin, Search, X } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { JoyascoreBadge, StatusBadge } from '@/components/ui';
import { apiFetch, UPLOADS_BASE } from '@/lib/api';

export default function MercadeoClientesPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<any>(null);
  const [visitObs, setVisitObs] = useState('');
  const [photoCat, setPhotoCat] = useState('FACHADA');

  const load = async (q = '') => {
    const [c, m] = await Promise.all([
      apiFetch(`/customers${q ? `?search=${encodeURIComponent(q)}` : ''}`),
      apiFetch('/marketing/materials'),
    ]);
    setCustomers(c);
    setMaterials(m);
  };

  useEffect(() => {
    load();
  }, []);

  const openDetail = async (id: string) => {
    const d = await apiFetch(`/customers/${id}`);
    setSelected(d);
  };

  const upsertPop = async (materialId: string, exists: boolean, quantity: number, status: string) => {
    await apiFetch(`/marketing/customers/${selected.id}/pop`, {
      method: 'PUT',
      body: JSON.stringify({ materialId, exists, quantity, status }),
    });
    openDetail(selected.id);
  };

  const recordVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    const doPost = async (lat?: number, lng?: number) => {
      await apiFetch(`/marketing/customers/${selected.id}/visits`, {
        method: 'POST',
        body: JSON.stringify({ latitude: lat, longitude: lng, observations: visitObs }),
      });
      setVisitObs('');
      openDetail(selected.id);
    };
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => doPost(pos.coords.latitude, pos.coords.longitude),
        () => doPost(),
      );
    } else {
      doPost();
    }
  };

  const uploadPhoto = async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('category', photoCat);
    await apiFetch(`/marketing/customers/${selected.id}/photos`, { method: 'POST', body: fd });
    openDetail(selected.id);
  };

  return (
    <AppShell allowedRoles={['MERCADERISTA', 'ADMIN_MASTER']} title="Establecimientos — Presencia de Marca">
      <div className="space-y-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#A99B8D] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              load(e.target.value);
            }}
            placeholder="Buscar establecimiento..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-sm text-white"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {customers.map((c) => (
            <div
              key={c.id}
              onClick={() => openDetail(c.id)}
              className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 hover:border-[#C6A15B] p-4 cursor-pointer space-y-2"
            >
              <div className="flex justify-between items-start gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-white">{c.businessName}</h3>
                  <p className="text-xs text-[#A99B8D]">RIF: {c.rif}</p>
                </div>
                <JoyascoreBadge score={c.reputation?.score} classification={c.reputation?.classification} />
              </div>
              <p className="text-xs text-[#E8E1D7]">{c.commercialAddress || c.fiscalAddress}</p>
              <p className="text-xs text-[#A99B8D]">{c.phone}</p>
            </div>
          ))}
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-2xl bg-[#2B180E] border border-[#C6A15B]/30 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold text-[#DDBB75]">{selected.businessName}</h2>
                <p className="text-xs text-[#A99B8D]">RIF: {selected.rif} • Tel: {selected.phone}</p>
              </div>
              <button onClick={() => setSelected(null)} className="text-[#A99B8D] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* POP Material */}
            <div>
              <h3 className="text-xs font-semibold text-[#DDBB75] mb-2">Material POP en Establecimiento</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {materials.map((m) => {
                  const curr = selected.marketingItems?.find((it: any) => it.materialId === m.id);
                  return (
                    <div key={m.id} className="p-3 rounded-xl bg-[#352115] flex items-center justify-between gap-2 text-xs">
                      <div>
                        <p className="font-semibold text-white">{m.name}</p>
                        {curr ? (
                          <div className="flex items-center gap-2 mt-1">
                            <StatusBadge status={curr.status} />
                            <span className="text-[#A99B8D]">Cant: {curr.quantity}</span>
                          </div>
                        ) : (
                          <span className="text-[#A99B8D]">Sin registro</span>
                        )}
                      </div>
                      <select
                        value={curr?.status || 'PENDIENTE_INSTALACION'}
                        onChange={(e) => upsertPop(m.id, e.target.value !== 'PENDIENTE_INSTALACION', curr?.quantity || 1, e.target.value)}
                        className="px-2 py-1.5 rounded-lg bg-[#2B180E] border border-[#C6A15B]/20 text-white"
                      >
                        <option value="ACTIVO">Activo</option>
                        <option value="DETERIORADO">Deteriorado</option>
                        <option value="PENDIENTE_INSTALACION">Pendiente</option>
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Record Visit + Photo */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#C6A15B]/15">
              <form onSubmit={recordVisit} className="space-y-2">
                <h3 className="text-xs font-semibold text-[#DDBB75]">Registrar Visita (con GPS)</h3>
                <textarea
                  rows={2}
                  required
                  placeholder="Observaciones de la visita..."
                  value={visitObs}
                  onChange={(e) => setVisitObs(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-xs text-white"
                />
                <button type="submit" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#C6A15B] text-[#211108] font-semibold text-xs">
                  <MapPin className="w-3.5 h-3.5" /> Registrar Visita
                </button>
              </form>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#DDBB75]">Subir Fotografía de Evidencia</h3>
                <select
                  value={photoCat}
                  onChange={(e) => setPhotoCat(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-xs text-white"
                >
                  <option value="FACHADA">Fachada</option>
                  <option value="INSTALACION">Instalación</option>
                  <option value="EXHIBICION">Exhibición</option>
                  <option value="ANAQUEL">Anaquel</option>
                  <option value="MATERIAL_POP">Material POP</option>
                  <option value="VISITA">Evidencia de Visita</option>
                </select>
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#352115] border border-dashed border-[#C6A15B]/40 text-xs text-[#DDBB75] cursor-pointer">
                  <Camera className="w-3.5 h-3.5" /> Seleccionar Foto
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && uploadPhoto(e.target.files[0])}
                  />
                </label>
              </div>
            </div>

            {selected.marketingPhotos?.length > 0 && (
              <div className="grid grid-cols-4 gap-2 pt-2">
                {selected.marketingPhotos.map((ph: any) => (
                  <a
                    key={ph.id}
                    href={`${UPLOADS_BASE}${ph.filePath}`}
                    target="_blank"
                    rel="noreferrer"
                    className="block aspect-square rounded-xl overflow-hidden border border-[#C6A15B]/20"
                  >
                    <img src={`${UPLOADS_BASE}${ph.filePath}`} alt={ph.category} className="w-full h-full object-cover" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
