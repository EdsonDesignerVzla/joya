'use client';

import { useEffect, useState } from 'react';
import { FileDown, Search } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Pagination } from '@/components/ui';
import { apiDownload, apiFetch } from '@/lib/api';

export default function AdminAuditoriaPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [downloading, setDownloading] = useState(false);
  const PAGE_SIZE = 10;

  useEffect(() => {
    apiFetch('/audit?limit=500').then(setLogs).catch(() => {});
  }, []);

  const filtered = logs.filter((l) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (l.user?.fullName || 'Sistema').toLowerCase().includes(q) ||
      (l.action || '').toLowerCase().includes(q) ||
      (l.entity || '').toLowerCase().includes(q) ||
      (l.reason || '').toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleExportPdf = async () => {
    setDownloading(true);
    try {
      await apiDownload('/audit/pdf', `auditoria-joya-${new Date().toISOString().slice(0, 10)}.pdf`);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <AppShell allowedRoles={['ADMIN_MASTER']} title="Bitácora de Auditoría">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#A99B8D] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar por usuario, acción, entidad o motivo..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-xs text-white placeholder-[#A99B8D]"
            />
          </div>

          <button
            onClick={handleExportPdf}
            disabled={downloading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#C6A15B] hover:bg-[#DDBB75] text-[#211108] font-semibold text-xs cursor-pointer disabled:opacity-60"
          >
            <FileDown className="w-4 h-4" />
            {downloading ? 'Generando PDF...' : 'Exportar Histórico PDF (50/pág)'}
          </button>
        </div>

        <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[#A99B8D] border-b border-[#C6A15B]/15">
              <tr>
                <th className="py-2.5 pr-3">Fecha / Hora</th>
                <th className="py-2.5 px-3">Usuario</th>
                <th className="py-2.5 px-3">Acción</th>
                <th className="py-2.5 px-3">Entidad</th>
                <th className="py-2.5 pl-3">Motivo / Detalle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C6A15B]/10">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#A99B8D]">
                    No hay registros de auditoría.
                  </td>
                </tr>
              ) : (
                paged.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2.5 pr-3 text-[#A99B8D] whitespace-nowrap">
                      {new Date(l.createdAt).toLocaleString('es-VE')}
                    </td>
                    <td className="py-2.5 px-3 text-white">{l.user?.fullName || 'Sistema'}</td>
                    <td className="py-2.5 px-3 font-semibold text-[#DDBB75]">{l.action}</td>
                    <td className="py-2.5 px-3 text-[#E8E1D7]">{l.entity}</td>
                    <td className="py-2.5 pl-3 text-[#A99B8D]">{l.reason || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={safePage}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>
    </AppShell>
  );
}
