'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Activity, Building2, Shield, Users } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { KpiCard } from '@/components/ui';
import { apiFetch } from '@/lib/api';

export default function AdminDashboard() {
  const [users, setUsers] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      apiFetch('/users'),
      apiFetch('/users/sessions'),
      apiFetch('/audit?limit=15'),
    ]).then(([u, s, a]) => {
      setUsers(u);
      setSessions(s);
      setLogs(a);
    });
  }, []);

  const activeSessions = sessions.filter((s) => !s.revokedAt && new Date(s.expiresAt) > new Date()).length;

  return (
    <AppShell allowedRoles={['ADMIN_MASTER']} title="Panel de Administración Master">
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard label="Usuarios Totales" value={users.length} icon={<Users className="w-4 h-4" />} />
          <KpiCard label="Usuarios Activos" value={users.filter((u) => u.isActive).length} tone="green" icon={<Users className="w-4 h-4" />} />
          <KpiCard label="Sesiones Vigentes" value={activeSessions} icon={<Activity className="w-4 h-4" />} />
          <KpiCard label="Eventos Auditados" value={logs.length} icon={<Shield className="w-4 h-4" />} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link href="/admin/usuarios" className="rounded-2xl bg-[#352115] border border-[#C6A15B]/25 p-5 hover:border-[#C6A15B] transition">
            <Users className="w-5 h-5 text-[#DDBB75] mb-2" />
            <h3 className="text-sm font-semibold text-white">Usuarios y Permisos</h3>
            <p className="text-xs text-[#A99B8D] mt-1">Crear cuentas, asignar roles, permisos individuales y sesiones.</p>
          </Link>
          <Link href="/admin/auditoria" className="rounded-2xl bg-[#352115] border border-[#C6A15B]/25 p-5 hover:border-[#C6A15B] transition">
            <Shield className="w-5 h-5 text-[#DDBB75] mb-2" />
            <h3 className="text-sm font-semibold text-white">Bitácora de Auditoría</h3>
            <p className="text-xs text-[#A99B8D] mt-1">Historial completo de operaciones críticas y cambios de valores.</p>
          </Link>
          <Link href="/admin/configuracion" className="rounded-2xl bg-[#352115] border border-[#C6A15B]/25 p-5 hover:border-[#C6A15B] transition">
            <Building2 className="w-5 h-5 text-[#DDBB75] mb-2" />
            <h3 className="text-sm font-semibold text-white">Configuración y Respaldos</h3>
            <p className="text-xs text-[#A99B8D] mt-1">Datos legales de Innova Group, C.A., impuestos, correlativos y backups.</p>
          </Link>
        </div>

        <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5">
          <h2 className="text-sm font-semibold text-[#DDBB75] mb-3">Actividad Reciente en Auditoría</h2>
          <div className="space-y-2 text-xs">
            {logs.map((l) => (
              <div key={l.id} className="flex items-center justify-between p-2.5 rounded-xl bg-[#2B180E]">
                <div>
                  <span className="font-semibold text-[#DDBB75]">{l.action}</span>
                  <span className="text-[#A99B8D] ml-2">({l.entity})</span>
                  <span className="text-white ml-2">— {l.user?.fullName || 'Sistema'}</span>
                </div>
                <span className="text-[#A99B8D]">{new Date(l.createdAt).toLocaleString('es-VE')}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
