'use client';

import { useEffect, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, FileDown, Search } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { StatusBadge, Pagination } from '@/components/ui';
import { apiFetch, formatUsd, UPLOADS_BASE } from '@/lib/api';

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

function toYmd(dateLike: string | Date) {
  const d = new Date(dateLike);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function VendedorHistorialPage() {
  const [notes, setNotes] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [tab, setTab] = useState<'notes' | 'orders' | 'payments'>('notes');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  const [selectedDate, setSelectedDate] = useState(''); // '' = all days
  const [todayStr, setTodayStr] = useState('');
  const [calOpen, setCalOpen] = useState(false);
  const [viewYear, setViewYear] = useState(2026);
  const [viewMonth, setViewMonth] = useState(10);

  useEffect(() => {
    const t = toYmd(new Date());
    setTodayStr(t);
    const [y, m] = t.split('-').map(Number);
    setViewYear(y);
    setViewMonth(m - 1);

    Promise.all([
      apiFetch('/delivery-notes'),
      apiFetch('/sales-orders?status=ALL'),
      apiFetch('/payments'),
    ]).then(([n, o, p]) => {
      setNotes(n);
      setOrders(o);
      setPayments(p);
    });
  }, []);

  const buildCalendarDays = () => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number; ymd: string } | null> = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const ymd = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, ymd });
    }
    return cells;
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const q = search.trim().toLowerCase();
  const matchSearch = (customerName: string, correlative?: string) =>
    !q || customerName.toLowerCase().includes(q) || (correlative || '').toLowerCase().includes(q);

  const filteredNotes = notes.filter(
    (n) => (!selectedDate || toYmd(n.issuedAt) === selectedDate) && matchSearch(n.customer.businessName, n.correlative),
  );
  const filteredOrders = orders.filter(
    (o) => (!selectedDate || toYmd(o.issuedAt) === selectedDate) && matchSearch(o.customer.businessName, o.correlative),
  );
  const filteredPayments = payments.filter(
    (p) =>
      (!selectedDate || toYmd(p.paymentDate) === selectedDate) &&
      matchSearch(p.customer.businessName, p.deliveryNote.correlative),
  );

  const activeList = tab === 'notes' ? filteredNotes : tab === 'orders' ? filteredOrders : filteredPayments;
  const totalPages = Math.max(1, Math.ceil(activeList.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedNotes = filteredNotes.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const pagedOrders = filteredOrders.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const pagedPayments = filteredPayments.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const formattedSelected = selectedDate
    ? `${selectedDate.slice(8, 10)}/${selectedDate.slice(5, 7)}/${selectedDate.slice(0, 4)}`
    : 'Todas las fechas';

  return (
    <AppShell allowedRoles={['VENDEDOR', 'SUPERVISOR', 'ADMIN_MASTER']} title="Historial Comercial">
      <div className="space-y-4">
        {/* Calendar Filter Bar */}
        <div className="relative flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCalOpen((o) => !o)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#352115] border border-[#C6A15B]/40 text-xs text-[#DDBB75] font-medium cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{formattedSelected}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedDate('');
              setCalOpen(false);
            }}
            className={`px-3 py-2 rounded-xl text-xs cursor-pointer ${
              selectedDate === ''
                ? 'bg-[#C6A15B] text-[#211108] font-semibold'
                : 'bg-[#352115] text-[#A99B8D]'
            }`}
          >
            Todos
          </button>
          <button
            type="button"
            onClick={() => {
              if (todayStr) setSelectedDate(todayStr);
              setCalOpen(false);
            }}
            className={`px-3 py-2 rounded-xl text-xs cursor-pointer ${
              selectedDate === todayStr && todayStr !== ''
                ? 'bg-[#C6A15B] text-[#211108] font-semibold'
                : 'bg-[#352115] text-[#A99B8D]'
            }`}
          >
            Hoy
          </button>
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-[#A99B8D] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar cliente por nombre o razón social..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-xs text-white placeholder-[#A99B8D]"
            />
          </div>

          {calOpen && (
            <div className="absolute left-0 top-11 z-50 w-72 rounded-2xl bg-[#2B180E] border border-[#C6A15B]/35 p-4 shadow-2xl">
              <div className="flex items-center justify-between mb-3">
                <button
                  type="button"
                  onClick={prevMonth}
                  className="p-1.5 rounded-lg bg-[#352115] text-[#DDBB75] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-semibold text-[#DDBB75]">
                  {MONTH_NAMES[viewMonth]} {viewYear}
                </span>
                <button
                  type="button"
                  onClick={nextMonth}
                  className="p-1.5 rounded-lg bg-[#352115] text-[#DDBB75] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-[#A99B8D] mb-1.5">
                {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-xs">
                {buildCalendarDays().map((cell, idx) => {
                  if (!cell) return <span key={`empty-${idx}`} />;
                  const isSelected = cell.ymd === selectedDate;
                  const isToday = cell.ymd === todayStr;
                  return (
                    <button
                      key={cell.ymd}
                      type="button"
                      onClick={() => {
                        setSelectedDate(cell.ymd);
                        setCalOpen(false);
                      }}
                      className={`py-1.5 rounded-lg transition cursor-pointer ${
                        isSelected
                          ? 'bg-[#C6A15B] text-[#211108] font-bold'
                          : isToday
                            ? 'border border-[#C6A15B]/60 text-[#DDBB75] hover:bg-[#352115]'
                            : 'text-[#E8E1D7] hover:bg-[#352115]'
                      }`}
                    >
                      {cell.day}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => { setTab('notes'); setPage(1); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer ${
              tab === 'notes' ? 'bg-[#C6A15B] text-[#211108] font-semibold' : 'bg-[#352115] text-[#E8E1D7]'
            }`}
          >
            Notas Emitidas ({filteredNotes.length})
          </button>
          <button
            onClick={() => { setTab('orders'); setPage(1); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer ${
              tab === 'orders' ? 'bg-[#C6A15B] text-[#211108] font-semibold' : 'bg-[#352115] text-[#E8E1D7]'
            }`}
          >
            Pedidos ({filteredOrders.length})
          </button>
          <button
            onClick={() => { setTab('payments'); setPage(1); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer ${
              tab === 'payments' ? 'bg-[#C6A15B] text-[#211108] font-semibold' : 'bg-[#352115] text-[#E8E1D7]'
            }`}
          >
            Pagos ({filteredPayments.length})
          </button>
        </div>

        {tab === 'notes' ? (
          filteredNotes.length === 0 ? (
            <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-6 text-center text-xs text-[#A99B8D]">
              No hay notas emitidas para la fecha seleccionada.
            </div>
          ) : (
            <div className="space-y-2.5">
              {pagedNotes.map((n) => (
                <div
                  key={n.id}
                  className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-white">{n.correlative}</span>
                      <StatusBadge
                        status={
                          n.status === 'ANULADA'
                            ? 'ANULADA'
                            : Number(n.total) === 0
                              ? 'PAGADA'
                              : n.accountReceivable?.status || n.status
                        }
                      />
                      {n.salesOrder && (
                        <span className="text-[11px] text-[#A99B8D]">(Pedido {n.salesOrder.correlative})</span>
                      )}
                    </div>
                    <p className="text-xs text-[#E8E1D7] mt-0.5">{n.customer.businessName}</p>
                    <p className="text-[11px] text-[#A99B8D]">
                      {new Date(n.issuedAt).toLocaleDateString('es-VE')} • {n.paymentCondition}
                    </p>
                  </div>
                  <div className="text-right space-y-1">
                    <p className="text-sm font-bold text-[#DDBB75]">${Number(n.total).toFixed(2)}</p>
                    <div className="flex items-center justify-end gap-2">
                      {n.salesOrder?.pdfPath && (
                        <a
                          href={`${UPLOADS_BASE}${n.salesOrder.pdfPath}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[#A99B8D] hover:text-[#DDBB75] hover:underline"
                        >
                          <FileDown className="w-3.5 h-3.5" /> Pedido
                        </a>
                      )}
                      {n.pdfPath && (
                        <a
                          href={`${UPLOADS_BASE}${n.pdfPath}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[#C6A15B] hover:underline"
                        >
                          <FileDown className="w-3.5 h-3.5" /> Nota PDF
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : tab === 'orders' ? (
          filteredOrders.length === 0 ? (
            <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-6 text-center text-xs text-[#A99B8D]">
              No hay pedidos para la fecha seleccionada.
            </div>
          ) : (
            <div className="space-y-2.5">
              {pagedOrders.map((o) => (
                <div
                  key={o.id}
                  className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-[#DDBB75]">{o.correlative}</span>
                      <StatusBadge status={o.status} />
                      {o.deliveryNote && (
                        <span className="text-[11px] text-[#239B68]">→ {o.deliveryNote.correlative}</span>
                      )}
                    </div>
                    <p className="text-xs text-[#E8E1D7] mt-0.5">{o.customer.businessName}</p>
                    <p className="text-[11px] text-[#A99B8D]">
                      {new Date(o.issuedAt).toLocaleDateString('es-VE')} • {o.paymentCondition}
                    </p>
                  </div>
                  <div className="text-right space-y-1">
                    <p className="text-sm font-bold text-[#DDBB75]">${Number(o.total).toFixed(2)}</p>
                    <div className="flex items-center justify-end gap-2">
                      {o.pdfPath && (
                        <a
                          href={`${UPLOADS_BASE}${o.pdfPath}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[#C6A15B] hover:underline"
                        >
                          <FileDown className="w-3.5 h-3.5" /> Pedido PDF
                        </a>
                      )}
                      {o.deliveryNote?.pdfPath && (
                        <a
                          href={`${UPLOADS_BASE}${o.deliveryNote.pdfPath}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[#239B68] hover:underline"
                        >
                          <FileDown className="w-3.5 h-3.5" /> Nota PDF
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : filteredPayments.length === 0 ? (
          <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-6 text-center text-xs text-[#A99B8D]">
            No hay pagos registrados para la fecha seleccionada.
          </div>
        ) : (
          <div className="space-y-2.5">
            {pagedPayments.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-white">{p.customer.businessName}</p>
                    <StatusBadge status={p.status} />
                    {p.paymentType === 'ABONO' && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E89A3C]/20 text-[#E89A3C] border border-[#E89A3C]/40">
                        ABONO
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#A99B8D]">
                    Nota {p.deliveryNote.correlative} • {p.paymentMethod} • Ref: {p.bankReference || 'N/A'}
                  </p>
                  {p.adjustmentNote && (
                    <p className="text-[11px] text-[#E89A3C] font-medium mt-0.5">{p.adjustmentNote}</p>
                  )}
                  <p className="text-[11px] text-[#A99B8D]">
                    {new Date(p.paymentDate).toLocaleDateString('es-VE')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-[#239B68]">+{formatUsd(p.amount)}</p>
                  {p.evidences?.[0] && (
                    <a
                      href={`${UPLOADS_BASE}${p.evidences[0].filePath}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-[#DDBB75] underline"
                    >
                      {p.paymentType === 'ABONO' ? 'Ver soporte (Abono)' : 'Ver comprobante'}
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <Pagination
          page={safePage}
          totalItems={activeList.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>
    </AppShell>
  );
}
