'use client';

import { FileSpreadsheet, FileText } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiDownload } from '@/lib/api';

const REPORTS = [
  { type: 'sales', title: 'Ventas y Notas de Entrega', desc: 'Listado completo de notas emitidas, clientes, vendedores y montos.' },
  { type: 'receivables', title: 'Cuentas por Cobrar y Vencimientos', desc: 'Saldos pendientes, abonos parciales y cartera vencida.' },
  { type: 'inventory', title: 'Inventario Actual', desc: 'Existencias de cajas completas, botellas sueltas y equivalentes.' },
  { type: 'movements', title: 'Movimientos de Inventario', desc: 'Trazabilidad de entradas, salidas, aperturas de caja y ajustes.' },
  { type: 'marketing', title: 'Presencia de Marca (POP)', desc: 'Estado de material POP instalado por establecimiento.' },
];

export default function ReportesPage() {
  return (
    <AppShell allowedRoles={['SUPERVISOR', 'ADMIN_MASTER', 'ALMACEN', 'DUENO']} title="Reportes y Exportaciones">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {REPORTS.map((r) => (
          <div key={r.type} className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 flex flex-col justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-[#DDBB75]">{r.title}</h3>
              <p className="text-xs text-[#A99B8D] mt-1">{r.desc}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => apiDownload(`/reports/${r.type}/pdf`, `joya-${r.type}.pdf`)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#2B180E] border border-[#C6A15B]/30 text-xs text-[#DDBB75] hover:border-[#C6A15B]"
              >
                <FileText className="w-3.5 h-3.5" /> PDF
              </button>
              <button
                onClick={() => apiDownload(`/reports/${r.type}/excel`, `joya-${r.type}.xlsx`)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#C6A15B] text-[#211108] font-semibold text-xs hover:bg-[#DDBB75]"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
              </button>
            </div>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
