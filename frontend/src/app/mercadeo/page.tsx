'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Camera, CheckCircle2, MapPin, ShieldAlert, Store } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { KpiCard } from '@/components/ui';
import { apiFetch, UPLOADS_BASE } from '@/lib/api';

export default function MercadeoDashboard() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    apiFetch('/marketing/dashboard').then(setData).catch(() => {});
  }, []);

  return (
    <AppShell allowedRoles={['MERCADERISTA', 'ADMIN_MASTER']} title="Presencia de Marca">
      {!data ? (
        <p className="text-sm text-[#A99B8D]">Cargando presencia de marca...</p>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Establecimientos" value={data.totalCustomers} icon={<Store className="w-4 h-4" />} />
            <KpiCard label="POP Activo" value={data.activePop} tone="green" icon={<CheckCircle2 className="w-4 h-4" />} />
            <KpiCard label="POP Deteriorado" value={data.deterioratedPop} tone="orange" icon={<ShieldAlert className="w-4 h-4" />} />
            <KpiCard label="Evidencias Fotográficas" value={data.recentPhotos.length} icon={<Camera className="w-4 h-4" />} />
          </div>

          <div className="flex justify-end">
            <Link
              href="/mercadeo/clientes"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C6A15B] text-[#211108] font-semibold text-sm"
            >
              <MapPin className="w-4 h-4" /> Gestionar Establecimientos y Material POP
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5">
              <h2 className="text-sm font-semibold text-[#DDBB75] mb-3">Últimas Visitas de Mercadeo</h2>
              {data.recentVisits.length === 0 ? (
                <p className="text-xs text-[#A99B8D]">Sin visitas registradas.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.recentVisits.map((v: any) => (
                    <div key={v.id} className="p-3 rounded-xl bg-[#2B180E] text-xs">
                      <div className="flex justify-between">
                        <span className="font-semibold text-white">{v.customer.businessName}</span>
                        <span className="text-[#A99B8D]">{new Date(v.visitedAt).toLocaleDateString('es-VE')}</span>
                      </div>
                      <p className="text-[#E8E1D7] mt-1">{v.observations || 'Sin observaciones'}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5">
              <h2 className="text-sm font-semibold text-[#DDBB75] mb-3">Galería Reciente de Evidencias</h2>
              {data.recentPhotos.length === 0 ? (
                <p className="text-xs text-[#A99B8D]">Sin fotografías registradas.</p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {data.recentPhotos.slice(0, 9).map((ph: any) => (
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
        </div>
      )}
    </AppShell>
  );
}
