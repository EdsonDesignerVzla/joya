'use client';

import { useEffect, useState } from 'react';
import { Edit3, KeyRound, LogOut, Plus, ShieldCheck, Smartphone, Trash2, UserX, X } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch } from '@/lib/api';

export default function AdminUsuariosPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [meta, setMeta] = useState<any>({ departments: [], roles: [], permissions: [] });
  const [showNew, setShowNew] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [editForm, setEditForm] = useState({
    username: '',
    fullName: '',
    email: '',
    phone: '',
    departmentId: '',
    roleId: '',
    allowMobileAccess: true,
  });
  const [permUser, setPermUser] = useState<any>(null);
  const [deletingUser, setDeletingUser] = useState<any>(null);
  const [deleteError, setDeleteError] = useState('');
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const [form, setForm] = useState({
    username: '',
    fullName: '',
    email: '',
    password: '',
    departmentId: '',
    roleId: '',
    allowMobileAccess: true,
  });
  const [error, setError] = useState('');

  const load = async () => {
    const [u, m] = await Promise.all([apiFetch('/users'), apiFetch('/users/meta')]);
    setUsers(u);
    setMeta(m);
    if (m.departments[0] && !form.departmentId) {
      setForm((f) => ({ ...f, departmentId: m.departments[0].id, roleId: m.roles[0]?.id || '' }));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/users', { method: 'POST', body: JSON.stringify(form) });
      setShowNew(false);
      setForm({ ...form, username: '', fullName: '', email: '', password: '' });
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const openEdit = (u: any) => {
    setError('');
    setEditingUser(u);
    setEditForm({
      username: u.username || '',
      fullName: u.fullName || '',
      email: u.email || '',
      phone: u.phone || '',
      departmentId: u.departmentId || '',
      roleId: u.roleId || '',
      allowMobileAccess: u.allowMobileAccess !== false,
    });
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch(`/users/${editingUser.id}`, {
        method: 'PATCH',
        body: JSON.stringify(editForm),
      });
      setEditingUser(null);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const confirmDelete = async () => {
    setDeleteError('');
    try {
      await apiFetch(`/users/${deletingUser.id}`, { method: 'DELETE' });
      setDeletingUser(null);
      load();
    } catch (err: any) {
      setDeleteError(err.message);
    }
  };

  const toggleActive = async (u: any) => {
    await apiFetch(`/users/${u.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    load();
  };

  const toggleMobileAccess = async (u: any) => {
    await apiFetch(`/users/${u.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ allowMobileAccess: !u.allowMobileAccess }),
    });
    load();
  };

  const revokeUserSessions = async (u: any) => {
    const sessions = await apiFetch<any[]>('/users/sessions');
    const userSessions = sessions.filter((s) => s.userId === u.id && !s.revokedAt);
    if (userSessions.length === 0) {
      alert(`El usuario ${u.username} no tiene sesiones activas en este momento.`);
      return;
    }
    for (const s of userSessions) {
      await apiFetch(`/users/sessions/${s.id}/revoke`, { method: 'PATCH' });
    }
    alert(`Se cerraron ${userSessions.length} sesión(es) activa(s) de ${u.username}.`);
  };

  const resetPassword = async (u: any) => {
    const pwd = prompt(`Nueva contraseña para ${u.username}:`);
    if (!pwd || pwd.length < 4) return;
    await apiFetch(`/users/${u.id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword: pwd }),
    });
    alert('Contraseña restablecida.');
  };

  const openPerms = (u: any) => {
    setPermUser(u);
    const map: Record<string, boolean> = {};
    const roleObj = meta.roles.find((r: any) => r.id === u.roleId);
    for (const rp of roleObj?.rolePermissions || []) {
      map[rp.permissionId] = true;
    }
    for (const up of u.userPermissions || []) {
      map[up.permissionId] = up.granted;
    }
    setOverrides(map);
  };

  const savePerms = async () => {
    const payload = Object.entries(overrides).map(([permissionId, granted]) => ({
      permissionId,
      granted,
    }));
    await apiFetch(`/users/${permUser.id}/permissions`, {
      method: 'PUT',
      body: JSON.stringify({ overrides: payload }),
    });
    setPermUser(null);
    load();
  };

  return (
    <AppShell allowedRoles={['ADMIN_MASTER']} title="Administración de Usuarios y Permisos">
      <div className="space-y-4">
        <div className="flex justify-end">
          <button
            onClick={() => setShowNew(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C6A15B] text-[#211108] font-semibold text-sm"
          >
            <Plus className="w-4 h-4" /> Crear Usuario
          </button>
        </div>

        <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[#A99B8D] border-b border-[#C6A15B]/15">
              <tr>
                <th className="py-2.5">Usuario</th>
                <th className="py-2.5">Nombre</th>
                <th className="py-2.5">Departamento</th>
                <th className="py-2.5">Rol</th>
                <th className="py-2.5">Estado</th>
                <th className="py-2.5 text-center">Celular</th>
                <th className="py-2.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C6A15B]/10">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 font-semibold text-white">{u.username}</td>
                  <td className="py-3 text-[#E8E1D7]">{u.fullName}</td>
                  <td className="py-3 text-[#A99B8D]">{u.department.name}</td>
                  <td className="py-3 text-[#DDBB75]">{u.role.name}</td>
                  <td className="py-3">
                    <span className={u.isActive ? 'text-[#239B68]' : 'text-[#D9534F]'}>
                      {u.isActive ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="py-3 text-center">
                    <button
                      onClick={() => toggleMobileAccess(u)}
                      title={u.allowMobileAccess !== false ? 'Quitar acceso desde celular' : 'Permitir acceso desde celular'}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${
                        u.allowMobileAccess !== false
                          ? 'bg-[#239B68]/15 text-[#239B68] border-[#239B68]/35'
                          : 'bg-[#D9534F]/15 text-[#D9534F] border-[#D9534F]/35'
                      }`}
                    >
                      <Smartphone className="w-3 h-3" />
                      {u.allowMobileAccess !== false ? 'Permitido' : 'Bloqueado'}
                    </button>
                  </td>
                  <td className="py-3 text-right space-x-2">
                    <button onClick={() => revokeUserSessions(u)} title="Cerrar sesión activa en otro dispositivo" className="text-[#E8E1D7] hover:text-[#DDBB75] inline-flex items-center gap-1 cursor-pointer">
                      <LogOut className="w-3.5 h-3.5" /> Sesión
                    </button>
                    <button onClick={() => openEdit(u)} className="text-[#C6A15B] hover:underline inline-flex items-center gap-1">
                      <Edit3 className="w-3.5 h-3.5" /> Editar
                    </button>
                    <button onClick={() => openPerms(u)} className="text-[#DDBB75] hover:underline inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> Permisos
                    </button>
                    <button onClick={() => resetPassword(u)} className="text-[#A99B8D] hover:text-white inline-flex items-center gap-1">
                      <KeyRound className="w-3.5 h-3.5" /> Clave
                    </button>
                    <button onClick={() => toggleActive(u)} className="text-[#E89A3C] hover:underline inline-flex items-center gap-1">
                      <UserX className="w-3.5 h-3.5" /> {u.isActive ? 'Desactivar' : 'Activar'}
                    </button>
                    <button
                      onClick={() => {
                        setDeleteError('');
                        setDeletingUser(u);
                      }}
                      className="text-[#D9534F] hover:underline inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showNew && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#2B180E] border border-[#C6A15B]/30 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#DDBB75]">Nuevo Usuario</h2>
              <button onClick={() => setShowNew(false)} className="text-[#A99B8D]"><X className="w-5 h-5" /></button>
            </div>
            {error && <div className="p-2.5 rounded-xl bg-[#D9534F]/20 text-xs text-[#D9534F]">{error}</div>}
            <form onSubmit={createUser} className="space-y-3 text-sm">
              <input required placeholder="Usuario *" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white" />
              <input required placeholder="Nombre completo *" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white" />
              <input type="email" placeholder="Correo" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white" />
              <input required type="password" placeholder="Contraseña *" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white" />
              <select value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white">
                {meta.departments.map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <select value={form.roleId} onChange={(e) => setForm({ ...form, roleId: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white">
                {meta.roles.map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              <button type="submit" className="w-full py-3 rounded-xl bg-[#C6A15B] text-[#211108] font-semibold">Crear Usuario</button>
            </form>
          </div>
        </div>
      )}

      {editingUser && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#2B180E] border border-[#C6A15B]/30 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#DDBB75]">Editar Usuario — {editingUser.username}</h2>
              <button onClick={() => setEditingUser(null)} className="text-[#A99B8D]"><X className="w-5 h-5" /></button>
            </div>
            {error && <div className="p-2.5 rounded-xl bg-[#D9534F]/20 text-xs text-[#D9534F]">{error}</div>}
            <form onSubmit={saveEdit} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs text-[#A99B8D] mb-1">Nombre completo *</label>
                <input required value={editForm.fullName} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white" />
              </div>
              <div>
                <label className="block text-xs text-[#A99B8D] mb-1">Usuario *</label>
                <input required value={editForm.username} onChange={(e) => setEditForm({ ...editForm, username: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#A99B8D] mb-1">Correo</label>
                  <input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white" />
                </div>
                <div>
                  <label className="block text-xs text-[#A99B8D] mb-1">Teléfono</label>
                  <input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#A99B8D] mb-1">Departamento</label>
                <select value={editForm.departmentId} onChange={(e) => setEditForm({ ...editForm, departmentId: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white">
                  {meta.departments.map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#A99B8D] mb-1">Rol</label>
                <select value={editForm.roleId} onChange={(e) => setEditForm({ ...editForm, roleId: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white">
                  {meta.roles.map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#352115] border border-[#C6A15B]/20 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editForm.allowMobileAccess}
                  onChange={(e) => setEditForm({ ...editForm, allowMobileAccess: e.target.checked })}
                  className="w-4 h-4 accent-[#C6A15B]"
                />
                <span className="text-xs text-[#E8E1D7]">Permitir acceso desde celular</span>
              </label>
              <button type="submit" className="w-full py-3 rounded-xl bg-[#C6A15B] text-[#211108] font-semibold">Guardar Cambios</button>
            </form>
          </div>
        </div>
      )}

      {deletingUser && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#2B180E] border border-[#D9534F]/40 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#D9534F]">Confirmar Eliminación</h2>
              <button onClick={() => setDeletingUser(null)} className="text-[#A99B8D] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-[#E8E1D7]">
              ¿Está seguro de que desea eliminar al usuario{' '}
              <strong className="text-white">{deletingUser.fullName}</strong> ({deletingUser.username})? Esta acción no se puede deshacer.
            </p>
            {deleteError && (
              <div className="p-2.5 rounded-xl bg-[#D9534F]/20 text-xs text-[#D9534F]">{deleteError}</div>
            )}
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setDeletingUser(null)}
                className="flex-1 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-sm text-[#E8E1D7]"
              >
                Cancelar
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 py-2.5 rounded-xl bg-[#D9534F] text-white font-semibold text-sm"
              >
                Sí, Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {permUser && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-[#2B180E] border border-[#C6A15B]/30 p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#DDBB75]">Permisos Individuales — {permUser.fullName}</h2>
              <button onClick={() => setPermUser(null)} className="text-[#A99B8D]"><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {meta.permissions.map((p: any) => (
                <label key={p.id} className="flex items-center gap-2 p-2.5 rounded-xl bg-[#352115] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(overrides[p.id])}
                    onChange={(e) => setOverrides({ ...overrides, [p.id]: e.target.checked })}
                    className="accent-[#C6A15B]"
                  />
                  <div>
                    <p className="text-white font-medium">{p.name}</p>
                    <p className="text-[10px] text-[#A99B8D]">{p.code}</p>
                  </div>
                </label>
              ))}
            </div>
            <button onClick={savePerms} className="w-full py-3 rounded-xl bg-[#C6A15B] text-[#211108] font-semibold text-sm">
              Guardar Permisos
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
