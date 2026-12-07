'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Activity, AlertTriangle, Building2, Check, Database, Shield, Users, X } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ConfirmCountdownModal } from '@/components/ConfirmCountdownModal';
import { KpiCard } from '@/components/ui';
import { apiFetch, formatUsd } from '@/lib/api';

export default function AdminDashboard() {
  const [users, setUsers] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [pendingDeletes, setPendingDeletes] = useState<any[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => {
    Promise.all([
      apiFetch('/users'),
      apiFetch('/users/sessions'),
      apiFetch('/audit?limit=15'),
      apiFetch('/customers'),
    ]).then(([u, s, a, c]) => {
      setUsers(u);
      setSessions(s);
      setLogs(a);
      setPendingDeletes((c || []).filter((cust: any) => Boolean(cust.deleteRequestedAt)));
    });
  };

  useEffect(() => {
    load();
  }, []);

  const approveDelete = async () => {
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

  const rejectDelete = async (id: string) => {
    await apiFetch(`/customers/${id}/reject-delete`, { method: 'POST' });
    load();
  };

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

        {pendingDeletes.length > 0 && (
          <div className="rounded-2xl bg-[#D9534F]/10 border border-[#D9534F]/40 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#E89A3C]">
              <AlertTriangle className="w-4 h-4" />
              <span>Solicitudes de Eliminación de Clientes (Aprobación Admin — {pendingDeletes.length})</span>
            </div>
            <div className="space-y-2">
              {pendingDeletes.map((c) => {
                const cDebt = (c.accountsReceivable || []).reduce((s: number, a: any) => s + Number(a.balance), 0);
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
                        <p className="text-[11px] text-[#A99B8D] mt-0.5">{c.deleteReason}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setDeleteTarget(c)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#D9534F] text-white font-semibold hover:bg-red-600 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> Aprobar Eliminación
                      </button>
                      <button
                        onClick={() => rejectDelete(c.id)}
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
          <Link href="/admin/base-datos" className="rounded-2xl bg-[#352115] border border-[#C6A15B]/25 p-5 hover:border-[#C6A15B] transition">
            <Database className="w-5 h-5 text-[#DDBB75] mb-2" />
            <h3 className="text-sm font-semibold text-white">Visor Base de Datos</h3>
            <p className="text-xs text-[#A99B8D] mt-1">Inspección en tiempo real (solo lectura) de todas las tablas de Supabase.</p>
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

      <ConfirmCountdownModal
        open={Boolean(deleteTarget)}
        title="Aprobar Eliminación de Cliente (Admin)"
        description={
          deleteTarget
            ? `¿Aprobar la eliminación de "${deleteTarget.businessName}" (${deleteTarget.rif})?\n\nTodas sus notas de entrega, pedidos e historial comercial se conservarán intactos en el sistema.`
            : ''
        }
        confirmLabel="Aprobar Eliminación"
        variant="danger"
        loading={deleting}
        onConfirm={approveDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppShell>
  );
}
