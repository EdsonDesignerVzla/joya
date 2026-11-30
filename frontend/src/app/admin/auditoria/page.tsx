'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { apiFetch } from '@/lib/api';

export default function AdminAuditoriaPage() {
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    apiFetch('/audit?limit=150').then(setLogs).catch(() => {});
  }, []);

  return (
    <AppShell allowedRoles={['ADMIN_MASTER']} title="Bitácora de Auditoría">
      <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="text-[#A99B8D] border-b border-[#C6A15B]/15">
            <tr>
              <th className="py-2.5">Fecha / Hora</th>
              <th className="py-2.5">Usuario</th>
              <th className="py-2.5">Acción</th>
              <th className="py-2.5">Entidad</th>
              <th className="py-2.5">Motivo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#C6A15B]/10">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="py-2.5 text-[#A99B8D]">{new Date(l.createdAt).toLocaleString('es-VE')}</td>
                <td className="py-2.5 text-white">{l.user?.fullName || 'Sistema'}</td>
                <td className="py-2.5 font-semibold text-[#DDBB75]">{l.action}</td>
                <td className="py-2.5 text-[#E8E1D7]">{l.entity}</td>
                <td className="py-2.5 text-[#A99B8D]">{l.reason || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
