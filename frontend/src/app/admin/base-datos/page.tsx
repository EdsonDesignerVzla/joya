'use client';

import { useEffect, useState } from 'react';
import { Database, Eye, RefreshCw, Search, Table2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Pagination } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface DbTableMeta {
  name: string;
  rowCount: number;
}

interface TableData {
  tableName: string;
  columns: string[];
  rows: Record<string, any>[];
  totalRows: number;
  page: number;
  limit: number;
}

function formatCellValue(val: any): string {
  if (val === null || val === undefined) return '—';
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (typeof val === 'object') return JSON.stringify(val);
  const str = String(val);
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(str)) {
    return new Date(str).toLocaleString('es-VE');
  }
  return str;
}

export default function AdminBaseDatosPage() {
  const [tables, setTables] = useState<DbTableMeta[]>([]);
  const [tableSearch, setTableSearch] = useState('');
  const [selectedTable, setSelectedTable] = useState<string>('customers');
  const [tableData, setTableData] = useState<TableData | null>(null);
  const [page, setPage] = useState(1);
  const [loadingTables, setLoadingTables] = useState(true);
  const [loadingRows, setLoadingRows] = useState(false);
  const [liveRefresh, setLiveRefresh] = useState(false);

  const loadTables = async () => {
    try {
      const data = await apiFetch<DbTableMeta[]>('/settings/db-tables');
      setTables(data);
      if (data.length > 0 && !data.some((t) => t.name === selectedTable)) {
        setSelectedTable(data[0].name);
      }
    } finally {
      setLoadingTables(false);
    }
  };

  const loadRows = async (tableName: string, p: number) => {
    if (!tableName) return;
    setLoadingRows(true);
    try {
      const data = await apiFetch<TableData>(
        `/settings/db-tables/${encodeURIComponent(tableName)}?page=${p}&limit=25`,
      );
      setTableData(data);
    } finally {
      setLoadingRows(false);
    }
  };

  useEffect(() => {
    loadTables();
  }, []);

  useEffect(() => {
    if (selectedTable) {
      loadRows(selectedTable, page);
    }
  }, [selectedTable, page]);

  useEffect(() => {
    if (!liveRefresh) return;
    const timer = setInterval(() => {
      loadTables();
      if (selectedTable) loadRows(selectedTable, page);
    }, 5000);
    return () => clearInterval(timer);
  }, [liveRefresh, selectedTable, page]);

  const filteredTables = tables.filter((t) =>
    t.name.toLowerCase().includes(tableSearch.trim().toLowerCase()),
  );

  return (
    <AppShell allowedRoles={['ADMIN_MASTER']} title="Visor de Base de Datos (Solo Lectura)">
      <div className="space-y-4">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#352115] border border-[#C6A15B]/20 px-4 py-3">
          <div className="flex items-center gap-2 text-xs text-[#E8E1D7]">
            <Eye className="w-4 h-4 text-[#DDBB75]" />
            <span>
              Modo <strong>Solo Lectura</strong> — Tablas activas en Supabase / PostgreSQL ({tables.length} tablas)
            </span>
          </div>
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-[#E8E1D7] cursor-pointer">
              <input
                type="checkbox"
                checked={liveRefresh}
                onChange={(e) => setLiveRefresh(e.target.checked)}
                className="w-4 h-4 accent-[#C6A15B]"
              />
              <span>En vivo (5s)</span>
            </label>
            <button
              type="button"
              onClick={() => {
                loadTables();
                if (selectedTable) loadRows(selectedTable, page);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#C6A15B] hover:bg-[#DDBB75] text-[#211108] font-semibold text-xs cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Actualizar
            </button>
          </div>
        </div>

        {/* Main Split Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Tables list */}
          <div className="lg:col-span-3 rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-3 space-y-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#A99B8D] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Buscar tabla..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#2B180E] border border-[#C6A15B]/20 text-xs text-white placeholder-[#A99B8D]"
              />
            </div>

            {loadingTables ? (
              <p className="text-xs text-[#A99B8D] p-2">Cargando tablas...</p>
            ) : (
              <div className="space-y-1 max-h-[65vh] overflow-y-auto pr-1">
                {filteredTables.map((t) => {
                  const active = t.name === selectedTable;
                  return (
                    <button
                      key={t.name}
                      type="button"
                      onClick={() => {
                        setSelectedTable(t.name);
                        setPage(1);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition cursor-pointer ${
                        active
                          ? 'bg-[#C6A15B] text-[#211108] font-semibold'
                          : 'text-[#E8E1D7] hover:bg-[#2B180E]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 truncate">
                        <Table2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{t.name}</span>
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                          active
                            ? 'bg-[#211108]/20 text-[#211108]'
                            : t.rowCount > 0
                              ? 'bg-[#239B68]/20 text-[#239B68]'
                              : 'bg-[#2B180E] text-[#A99B8D]'
                        }`}
                      >
                        {t.rowCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Table Data */}
          <div className="lg:col-span-9 rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-4 space-y-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#C6A15B]/15">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-[#DDBB75]" />
                <h2 className="text-sm font-bold text-[#DDBB75]">{selectedTable}</h2>
                {tableData && (
                  <span className="text-xs text-[#A99B8D]">
                    ({tableData.totalRows} registro{tableData.totalRows === 1 ? '' : 's'} • {tableData.columns.length} columnas)
                  </span>
                )}
              </div>
              {loadingRows && <span className="text-[11px] text-[#DDBB75]">Actualizando...</span>}
            </div>

            {!tableData ? (
              <p className="text-xs text-[#A99B8D] py-8 text-center">Selecciona una tabla para visualizar sus datos.</p>
            ) : tableData.rows.length === 0 ? (
              <p className="text-xs text-[#A99B8D] py-8 text-center">
                La tabla <strong>{tableData.tableName}</strong> está vacía actualmente (0 registros).
              </p>
            ) : (
              <div className="overflow-x-auto max-h-[62vh]">
                <table className="w-full text-[11px] text-left border-collapse">
                  <thead className="sticky top-0 bg-[#2B180E] text-[#DDBB75] border-b border-[#C6A15B]/25">
                    <tr>
                      {tableData.columns.map((col) => (
                        <th key={col} className="py-2 px-2.5 font-semibold whitespace-nowrap">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#C6A15B]/10">
                    {tableData.rows.map((row, idx) => (
                      <tr key={row.id || idx} className="hover:bg-[#2B180E]/50">
                        {tableData.columns.map((col) => (
                          <td
                            key={col}
                            title={formatCellValue(row[col])}
                            className="py-2 px-2.5 text-[#E8E1D7] whitespace-nowrap max-w-[220px] truncate"
                          >
                            {formatCellValue(row[col])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tableData && (
              <Pagination
                page={tableData.page}
                totalItems={tableData.totalRows}
                pageSize={tableData.limit}
                onPageChange={setPage}
              />
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
