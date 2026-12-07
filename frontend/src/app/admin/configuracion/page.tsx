'use client';

import { useEffect, useState } from 'react';
import { Download, Save } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch } from '@/lib/api';

export default function AdminConfiguracionPage() {
  const [form, setForm] = useState<any>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    apiFetch('/settings').then(setForm);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    await apiFetch('/settings', {
      method: 'PATCH',
      body: JSON.stringify({
        companyName: form.companyName,
        brandName: form.brandName,
        rif: form.rif,
        fiscalAddress: form.fiscalAddress,
        phone: form.phone,
        email: form.email,
        taxRatePercent: Number(form.taxRatePercent),
        noteCorrelativePrefix: form.noteCorrelativePrefix,
        nextNoteCorrelative: Number(form.nextNoteCorrelative),
        allowHistoricalDebtEntry: Boolean(form.allowHistoricalDebtEntry),
      }),
    });
    setSaved(true);
  };

  const downloadBackup = async () => {
    const data = await apiFetch('/settings/backup');
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `joya-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell allowedRoles={['ADMIN_MASTER']} title="Configuración General y Respaldos">
      {!form ? (
        <p className="text-sm text-[#A99B8D]">Cargando configuración...</p>
      ) : (
        <div className="max-w-2xl space-y-6">
          <form onSubmit={handleSave} className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-6 space-y-4 text-sm">
            <h2 className="text-sm font-semibold text-[#DDBB75]">Datos Legales y Comerciales</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#A99B8D] mb-1">Razón Social</label>
                <input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[#2B180E] border border-[#C6A15B]/20 text-white" />
              </div>
              <div>
                <label className="block text-xs text-[#A99B8D] mb-1">RIF</label>
                <input placeholder="Por configurar" value={form.rif} onChange={(e) => setForm({ ...form, rif: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[#2B180E] border border-[#C6A15B]/20 text-white" />
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#A99B8D] mb-1">Dirección Fiscal</label>
              <input placeholder="Por configurar" value={form.fiscalAddress} onChange={(e) => setForm({ ...form, fiscalAddress: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[#2B180E] border border-[#C6A15B]/20 text-white" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-[#A99B8D] mb-1">IVA / Impuesto (%)</label>
                <input type="number" step="0.01" value={form.taxRatePercent} onChange={(e) => setForm({ ...form, taxRatePercent: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[#2B180E] border border-[#C6A15B]/20 text-white" />
              </div>
              <div>
                <label className="block text-xs text-[#A99B8D] mb-1">Prefijo Correlativo</label>
                <input value={form.noteCorrelativePrefix} onChange={(e) => setForm({ ...form, noteCorrelativePrefix: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[#2B180E] border border-[#C6A15B]/20 text-white" />
              </div>
              <div>
                <label className="block text-xs text-[#A99B8D] mb-1">Próximo Correlativo</label>
                <input type="number" value={form.nextNoteCorrelative} onChange={(e) => setForm({ ...form, nextNoteCorrelative: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[#2B180E] border border-[#C6A15B]/20 text-white" />
              </div>
            </div>
            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#2B180E] border border-[#C6A15B]/20 cursor-pointer">
              <input
                type="checkbox"
                checked={form.allowHistoricalDebtEntry !== false}
                onChange={(e) => setForm({ ...form, allowHistoricalDebtEntry: e.target.checked })}
                className="w-4 h-4 accent-[#C6A15B]"
              />
              <div>
                <span className="text-xs font-semibold text-[#DDBB75] block">
                  Habilitar excepción de Notas de Cobranza Histórica
                </span>
                <span className="text-[11px] text-[#A99B8D]">
                  Permite registrar deudas de clientes anteriores al sistema al crear un pedido. Desmarque esta opción para eliminar el botón.
                </span>
              </div>
            </label>
            {saved && <p className="text-xs text-[#239B68]">Configuración guardada correctamente.</p>}
            <button type="submit" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C6A15B] text-[#211108] font-semibold">
              <Save className="w-4 h-4" /> Guardar Configuración
            </button>
          </form>

          <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-6 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#DDBB75]">Respaldo de Base de Datos</h3>
              <p className="text-xs text-[#A99B8D] mt-1">Exportar snapshot integral en formato JSON.</p>
            </div>
            <button onClick={downloadBackup} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2B180E] border border-[#C6A15B]/30 text-xs text-[#DDBB75]">
              <Download className="w-4 h-4" /> Descargar Respaldo
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
