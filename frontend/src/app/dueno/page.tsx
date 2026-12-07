'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  MapPin,
  Package,
  Search,
  Sparkles,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { AppShell } from '@/components/AppShell';
import { InventoryPiePanel, SalesByProductPiePanel } from '@/components/ProductPiePanels';
import { KpiCard, StatusBadge } from '@/components/ui';
import { apiFetch } from '@/lib/api';

const MIN_DATE = '2026-11-27';
const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

function getLocalToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function toLocalYmd(dateLike: string | Date) {
  const d = new Date(dateLike);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

type ModalState =
  | { type: 'daily' }
  | { type: 'billed' }
  | { type: 'collected' }
  | { type: 'receivable' }
  | { type: 'customers' }
  | { type: 'seller'; item: any }
  | { type: 'merchandiser'; item: any }
  | null;

export default function DuenoDashboard() {
  const [months, setMonths] = useState(6);
  const [selectedDate, setSelectedDate] = useState('');
  const [todayStr, setTodayStr] = useState('');
  const [calOpen, setCalOpen] = useState(false);
  const [viewYear, setViewYear] = useState(2026);
  const [viewMonth, setViewMonth] = useState(10);
  const [data, setData] = useState<any>(null);
  const [modal, setModal] = useState<ModalState>(null);
  const [modalDate, setModalDate] = useState('');
  const [modalSeller, setModalSeller] = useState('ALL');
  const [modalSearch, setModalSearch] = useState('');

  const openModal = (next: ModalState, initialDate = '') => {
    setModalDate(initialDate);
    setModalSeller('ALL');
    setModalSearch('');
    setModal(next);
  };

  useEffect(() => {
    const t = getLocalToday();
    setTodayStr(t);
    setSelectedDate((prev) => prev || t);
    const [y, m] = t.split('-').map(Number);
    setViewYear(y);
    setViewMonth(m - 1);
  }, []);

  useEffect(() => {
    if (!selectedDate) return;
    apiFetch(`/analytics/owner?months=${months}&date=${selectedDate}`)
      .then(setData)
      .catch(() => {});
  }, [months, selectedDate]);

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
    if (viewYear === 2026 && viewMonth <= 10) return;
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

  const formattedSelected = selectedDate
    ? `${selectedDate.slice(8, 10)}/${selectedDate.slice(5, 7)}/${selectedDate.slice(0, 4)}`
    : '';

  return (
    <AppShell allowedRoles={['DUENO', 'ADMIN_MASTER']} title="Resumen Ejecutivo">
      {!data ? (
        <p className="text-sm text-[#A99B8D]">Cargando resumen ejecutivo...</p>
      ) : (
        <div className="space-y-6">
          {/* Calendar + Period Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#A99B8D]">Diario:</span>
              <button
                type="button"
                onClick={() => setCalOpen((o) => !o)}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#352115] border border-[#C6A15B]/40 hover:border-[#DDBB75] text-xs text-[#DDBB75] font-medium cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>{formattedSelected}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedDate(MIN_DATE);
                  setViewYear(2026);
                  setViewMonth(10);
                  setCalOpen(false);
                }}
                className={`px-2.5 py-1.5 rounded-xl text-xs cursor-pointer ${
                  selectedDate === MIN_DATE
                    ? 'bg-[#C6A15B]/25 text-[#DDBB75] border border-[#C6A15B]/40'
                    : 'bg-[#352115] text-[#A99B8D]'
                }`}
              >
                27 nov
              </button>
              <button
                type="button"
                onClick={() => {
                  if (todayStr) {
                    setSelectedDate(todayStr);
                    const [y, m] = todayStr.split('-').map(Number);
                    setViewYear(y);
                    setViewMonth(m - 1);
                  }
                  setCalOpen(false);
                }}
                className={`px-2.5 py-1.5 rounded-xl text-xs cursor-pointer ${
                  selectedDate === todayStr
                    ? 'bg-[#C6A15B]/25 text-[#DDBB75] border border-[#C6A15B]/40'
                    : 'bg-[#352115] text-[#A99B8D]'
                }`}
              >
                Hoy
              </button>

              {calOpen && (
                <div className="absolute left-0 top-10 z-50 w-72 rounded-2xl bg-[#2B180E] border border-[#C6A15B]/35 p-4 shadow-2xl">
                  <div className="flex items-center justify-between mb-3">
                    <button
                      type="button"
                      onClick={prevMonth}
                      disabled={viewYear === 2026 && viewMonth <= 10}
                      className="p-1.5 rounded-lg bg-[#352115] text-[#DDBB75] disabled:opacity-30 cursor-pointer"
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
                      const disabled = cell.ymd < MIN_DATE;
                      const isSelected = cell.ymd === selectedDate;
                      const isToday = cell.ymd === todayStr;
                      return (
                        <button
                          key={cell.ymd}
                          type="button"
                          disabled={disabled}
                          onClick={() => {
                            setSelectedDate(cell.ymd);
                            setCalOpen(false);
                          }}
                          className={`py-1.5 rounded-lg transition ${
                            disabled
                              ? 'text-[#A99B8D]/25 cursor-not-allowed'
                              : isSelected
                                ? 'bg-[#C6A15B] text-[#211108] font-bold cursor-pointer'
                                : isToday
                                  ? 'border border-[#C6A15B]/60 text-[#DDBB75] hover:bg-[#352115] cursor-pointer'
                                  : 'text-[#E8E1D7] hover:bg-[#352115] cursor-pointer'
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

            <div className="flex gap-2">
              {[3, 6, 12].map((m) => (
                <button
                  key={m}
                  onClick={() => setMonths(m)}
                  className={`px-3 py-1.5 rounded-xl text-xs cursor-pointer ${
                    months === m ? 'bg-[#C6A15B] text-[#211108] font-semibold' : 'bg-[#352115] text-[#E8E1D7]'
                  }`}
                >
                  Últimos {m} meses
                </button>
              ))}
            </div>
          </div>

          {/* Clickable KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 md:gap-4">
            <KpiCard
              label={`Diario (${selectedDate})`}
              value={`$${Number(data.salesSelectedDay || 0).toFixed(2)}`}
              sub={`Cobrado: $${Number(data.collectedSelectedDay || 0).toFixed(2)} • Ver detalle`}
              icon={<Calendar className="w-4 h-4" />}
              onClick={() => openModal({ type: 'daily' }, selectedDate)}
            />
            <KpiCard
              label="Total Facturado"
              value={`$${Number(data.totalBilled).toFixed(2)}`}
              sub={`Mes: $${Number(data.salesMonthly).toFixed(2)} • Ver detalle`}
              icon={<DollarSign className="w-4 h-4" />}
              onClick={() => openModal({ type: 'billed' })}
            />
            <KpiCard
              label="Total Cobrado"
              value={`$${Number(data.totalCollected).toFixed(2)}`}
              sub="Ver notas y métodos"
              tone="green"
              icon={<Wallet className="w-4 h-4" />}
              onClick={() => openModal({ type: 'collected' })}
            />
            <KpiCard
              label="Por Cobrar"
              value={`$${Number(data.totalReceivable).toFixed(2)}`}
              sub={`${data.overdueNotesCount} vencida(s) • Ver detalle`}
              tone={data.overdueNotesCount > 0 ? 'red' : 'orange'}
              icon={<Wallet className="w-4 h-4" />}
              onClick={() => openModal({ type: 'receivable' })}
            />
            <KpiCard
              label="Clientes Activos"
              value={data.activeCustomers}
              sub={`${data.totalBottlesSold} bot. vendidas • Ver`}
              tone="neutral"
              icon={<Users className="w-4 h-4" />}
              onClick={() => openModal({ type: 'customers' })}
            />
          </div>

          {/* Side-by-side: Vendedor Cards & Mercaderista Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Vendedor */}
            <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#DDBB75]">
                <UserCheck className="w-4 h-4" /> Fuerza de Ventas (Clientes)
              </div>
              {!data.sellerCards || data.sellerCards.length === 0 ? (
                <p className="text-xs text-[#A99B8D]">Sin vendedores con clientes registrados.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.sellerCards.map((s: any) => (
                    <div
                      key={s.sellerName}
                      onClick={() => openModal({ type: 'seller', item: s })}
                      className="rounded-xl bg-[#2B180E] border border-[#C6A15B]/20 hover:border-[#C6A15B]/60 p-4 flex items-center justify-between cursor-pointer transition"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">{s.sellerName}</p>
                        <p className="text-[11px] text-[#A99B8D]">
                          Facturado: ${Number(s.totalBilled || 0).toFixed(2)} • Pulsa para ver clientes
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-2xl font-bold text-[#DDBB75]">{s.totalCustomers}</span>
                        <span className="text-[10px] text-[#A99B8D] block">Clientes</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Mercaderista */}
            <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#DDBB75]">
                <MapPin className="w-4 h-4" /> Mercadeo (Puntos Activados POP)
              </div>
              {!data.merchandiserCards || data.merchandiserCards.length === 0 ? (
                <p className="text-xs text-[#A99B8D]">Sin mercaderistas registrados.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.merchandiserCards.map((m: any) => (
                    <div
                      key={m.id}
                      onClick={() => openModal({ type: 'merchandiser', item: m })}
                      className="rounded-xl bg-[#2B180E] border border-[#C6A15B]/20 hover:border-[#C6A15B]/60 p-4 flex items-center justify-between cursor-pointer transition"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">{m.merchandiserName}</p>
                        <p className="text-[11px] text-[#A99B8D]">
                          {m.popItemsCount} POP activos • {m.visitsCount} visita(s) • Pulsa para ver puntos
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-2xl font-bold text-[#239B68]">{m.activatedPoints}</span>
                        <span className="text-[10px] text-[#A99B8D] block">Activados</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Trend + Inventory */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5">
              <h2 className="text-sm font-semibold text-[#DDBB75] mb-4">Tendencia: Facturación vs Cobranza</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.monthlyTrend}>
                    <XAxis dataKey="month" stroke="#A99B8D" fontSize={11} />
                    <YAxis stroke="#A99B8D" fontSize={11} />
                    <Tooltip contentStyle={{ backgroundColor: '#2B180E', borderColor: '#C6A15B', borderRadius: '12px' }} />
                    <Legend />
                    <Line type="monotone" dataKey="billed" name="Facturado ($)" stroke="#DDBB75" strokeWidth={2} />
                    <Line type="monotone" dataKey="collected" name="Cobrado ($)" stroke="#239B68" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 flex flex-col justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[#DDBB75] mb-3 flex items-center gap-2">
                  <Package className="w-4 h-4" /> Indicadores de Almacén (Inventario)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {data.inventorySummary.map((inv: any) => (
                    <div
                      key={inv.id}
                      className="p-4 rounded-2xl bg-[#2B180E] border border-[#C6A15B]/20 flex flex-col justify-between gap-2"
                    >
                      <span className="text-xs font-medium text-[#E8E1D7] leading-snug">
                        {inv.product.name}
                      </span>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-2xl sm:text-3xl font-bold text-[#DDBB75]">
                          {inv.product.presentation === 'CAJA' ? inv.boxes : inv.looseBottles}
                        </span>
                        <span className="text-xs text-[#A99B8D] font-medium">
                          {inv.product.presentation === 'CAJA' ? 'cajas disp.' : 'botellas disp.'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <Link
                href="/dueno/inteligencia"
                className="mt-4 flex items-center justify-center gap-2 py-3 rounded-xl bg-[#C6A15B] text-[#211108] font-semibold text-xs"
              >
                <Sparkles className="w-4 h-4" /> Abrir JOYA INTELLIGENCE
              </Link>
            </div>
          </div>

          {/* Gráficos de Torta Activos: Ventas por Producto e Inventario */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <SalesByProductPiePanel salesByProduct={data.salesByProduct || []} />
            <InventoryPiePanel inventoryItems={data.inventorySummary || []} />
          </div>
        </div>
      )}

      {/* Breakdown Modal for every KPI & Card */}
      {modal && data && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-[#2B180E] border border-[#C6A15B]/30 p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#DDBB75]">
                {modal.type === 'daily' && `Resumen Diario — ${modalDate || selectedDate}`}
                {modal.type === 'billed' && 'Desglose de Facturación (Notas)'}
                {modal.type === 'collected' && 'Notas Cobradas'}
                {modal.type === 'receivable' && 'Cuentas por Cobrar Pendientes'}
                {modal.type === 'customers' && 'Listado de Clientes Activos'}
                {modal.type === 'seller' && `Clientes de ${modal.item.sellerName}`}
                {modal.type === 'merchandiser' && `Puntos Activados — ${modal.item.merchandiserName}`}
              </h2>
              <button onClick={() => setModal(null)} className="text-[#A99B8D] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Date Filter Bar */}
            <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-[#C6A15B]/15 text-xs">
              <span className="text-[#A99B8D]">Filtrar por fecha:</span>
              <button
                type="button"
                onClick={() => setModalDate('')}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                  modalDate === '' ? 'bg-[#C6A15B] text-[#211108] font-semibold' : 'bg-[#352115] text-[#E8E1D7]'
                }`}
              >
                Todos
              </button>
              <button
                type="button"
                onClick={() => todayStr && setModalDate(todayStr)}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                  modalDate === todayStr && todayStr !== ''
                    ? 'bg-[#C6A15B] text-[#211108] font-semibold'
                    : 'bg-[#352115] text-[#E8E1D7]'
                }`}
              >
                Hoy
              </button>
              <input
                type="date"
                min="2026-11-27"
                value={modalDate}
                onChange={(e) => setModalDate(e.target.value)}
                className="px-2.5 py-1 rounded-lg bg-[#352115] border border-[#C6A15B]/25 text-[#DDBB75] [color-scheme:dark]"
              />
              <div className="relative flex-1 min-w-[160px]">
                <Search className="w-3.5 h-3.5 text-[#A99B8D] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={modalSearch}
                  onChange={(e) => setModalSearch(e.target.value)}
                  placeholder="Buscar cliente..."
                  className="w-full pl-8 pr-3 py-1 rounded-lg bg-[#352115] border border-[#C6A15B]/25 text-white placeholder-[#A99B8D]"
                />
              </div>
            </div>

            {(modal.type === 'daily' || modal.type === 'collected') && (() => {
              const rawItems = data.collectedDetails || [];
              const q = modalSearch.trim().toLowerCase();
              const items = rawItems.filter((p: any) => {
                const matchDate = !modalDate || toLocalYmd(p.paymentDate) === modalDate;
                const matchQ = !q || p.customerName.toLowerCase().includes(q) || p.correlative.toLowerCase().includes(q);
                return matchDate && matchQ;
              });
              const methodMap = new Map<string, number>();
              for (const p of items) {
                methodMap.set(p.paymentMethod, (methodMap.get(p.paymentMethod) || 0) + Number(p.amount));
              }
              const methods = Array.from(methodMap.entries()).map(([method, total]) => ({ method, total }));
              const filteredTotal = items.reduce((s: number, p: any) => s + Number(p.amount), 0);

              return items.length === 0 ? (
                <p className="text-xs text-[#A99B8D] py-4 text-center">No hay cobros registrados para esta fecha.</p>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    <div className="px-3 py-2 rounded-xl bg-[#211108] border border-[#C6A15B]/30 text-xs">
                      <span className="text-[#A99B8D]">Total filtrado: </span>
                      <strong className="text-[#DDBB75]">${filteredTotal.toFixed(2)}</strong>
                    </div>
                    {methods.map((m) => (
                      <div key={m.method} className="px-3 py-2 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-xs">
                        <span className="text-[#A99B8D]">{m.method}: </span>
                        <strong className="text-[#239B68]">${Number(m.total).toFixed(2)}</strong>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-2">
                    {items.map((p: any) => (
                      <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-[#352115] text-xs">
                        <div>
                          <span className="font-semibold text-white">{p.correlative}</span>
                          <span className="text-[#E8E1D7] ml-2">{p.customerName}</span>
                          <p className="text-[11px] text-[#A99B8D] mt-0.5">
                            {new Date(p.paymentDate).toLocaleDateString('es-VE')}
                            {p.bankReference ? ` • Ref: ${p.bankReference}` : ''}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-[#239B68]">${Number(p.amount).toFixed(2)}</p>
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-[#2B180E] text-[#DDBB75] text-[10px] border border-[#C6A15B]/25">
                            {p.paymentMethod}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              );
            })()}

            {modal.type === 'billed' && (() => {
              const raw = data.billedDetails || [];
              const q = modalSearch.trim().toLowerCase();
              const list = raw.filter((n: any) => {
                const matchDate = !modalDate || toLocalYmd(n.issuedAt) === modalDate;
                const matchQ = !q || n.customerName.toLowerCase().includes(q) || n.correlative.toLowerCase().includes(q);
                return matchDate && matchQ;
              });
              const sum = list.reduce((s: number, n: any) => s + Number(n.total), 0);
              return (
                <div className="space-y-2">
                  <div className="text-xs text-[#A99B8D]">
                    Total ({list.length} notas): <strong className="text-[#DDBB75]">${sum.toFixed(2)}</strong>
                  </div>
                  {list.length === 0 ? (
                    <p className="text-xs text-[#A99B8D] text-center py-4">Sin notas facturadas para esta fecha.</p>
                  ) : (
                    list.map((n: any) => (
                      <div key={n.id} className="flex items-center justify-between p-3 rounded-xl bg-[#352115] text-xs">
                        <div>
                          <span className="font-semibold text-white">{n.correlative}</span>
                          <span className="text-[#E8E1D7] ml-2">{n.customerName}</span>
                          <p className="text-[11px] text-[#A99B8D]">
                            {n.sellerName} • {new Date(n.issuedAt).toLocaleDateString('es-VE')} • {n.paymentCondition}
                          </p>
                        </div>
                        <span className="font-bold text-[#DDBB75]">${Number(n.total).toFixed(2)}</span>
                      </div>
                    ))
                  )}
                </div>
              );
            })()}

            {modal.type === 'receivable' && (() => {
              const raw = data.receivableDetails || [];
              const q = modalSearch.trim().toLowerCase();
              const list = raw.filter((r: any) => {
                const matchDate = !modalDate || toLocalYmd(r.dueDate) === modalDate;
                const matchQ = !q || r.customerName.toLowerCase().includes(q) || r.correlative.toLowerCase().includes(q);
                return matchDate && matchQ;
              });
              const sum = list.reduce((s: number, r: any) => s + Number(r.balance), 0);
              return (
                <div className="space-y-2">
                  <div className="text-xs text-[#A99B8D]">
                    Saldo ({list.length} cuentas): <strong className="text-[#E89A3C]">${sum.toFixed(2)}</strong>
                  </div>
                  {list.length === 0 ? (
                    <p className="text-xs text-[#239B68] text-center py-4">Sin cuentas por cobrar para esta fecha.</p>
                  ) : (
                    list.map((r: any) => (
                      <div key={r.id} className="flex items-center justify-between p-3 rounded-xl bg-[#352115] text-xs">
                        <div>
                          <span className="font-semibold text-white">{r.correlative}</span>
                          <span className="text-[#E8E1D7] ml-2">{r.customerName}</span>
                          <p className="text-[11px] text-[#A99B8D]">
                            Vence: {new Date(r.dueDate).toLocaleDateString('es-VE')}
                          </p>
                        </div>
                        <div className="text-right space-y-1">
                          <p className="font-bold text-[#E89A3C]">${Number(r.balance).toFixed(2)}</p>
                          <StatusBadge status={r.status} />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })()}

            {modal.type === 'customers' && (() => {
              const raw = data.activeCustomersDetails || [];
              const sellerNames = Array.from(new Set(raw.map((c: any) => c.sellerName))) as string[];
              const q = modalSearch.trim().toLowerCase();
              const list = raw.filter((c: any) => {
                const matchDate = !modalDate || (c.createdAt && toLocalYmd(c.createdAt) === modalDate);
                const matchSeller = modalSeller === 'ALL' || c.sellerName === modalSeller;
                const matchQ = !q || c.businessName.toLowerCase().includes(q) || c.rif.toLowerCase().includes(q);
                return matchDate && matchSeller && matchQ;
              });
              const totalBottles = list.reduce((s: number, c: any) => s + Number(c.bottlesSold || 0), 0);
              return (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-[#A99B8D]">
                      Total ({list.length} clientes):{' '}
                      <strong className="text-[#DDBB75]">{totalBottles} botellas vendidas</strong>
                    </div>
                    <select
                      value={modalSeller}
                      onChange={(e) => setModalSeller(e.target.value)}
                      className="px-2.5 py-1 rounded-lg bg-[#352115] border border-[#C6A15B]/25 text-xs text-[#DDBB75]"
                    >
                      <option value="ALL">Todos los vendedores ({raw.length})</option>
                      {sellerNames.map((sn) => (
                        <option key={sn} value={sn}>
                          {sn} ({raw.filter((c: any) => c.sellerName === sn).length})
                        </option>
                      ))}
                    </select>
                  </div>
                  {list.length === 0 ? (
                    <p className="text-xs text-[#A99B8D] text-center py-4">Sin clientes registrados en esa fecha.</p>
                  ) : (
                    list.map((c: any) => (
                      <div key={c.id} className="flex items-center justify-between p-3 rounded-xl bg-[#352115] text-xs">
                        <div>
                          <p className="font-semibold text-white">{c.businessName}</p>
                          <p className="text-[11px] text-[#A99B8D]">
                            {c.rif} • Vendedor: {c.sellerName}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-[#DDBB75]">{c.bottlesSold || 0} botellas</p>
                          <span className={c.activated ? 'text-[#239B68] text-[11px]' : 'text-[#A99B8D] text-[11px]'}>
                            {c.activated ? 'Activado POP/Mkt' : 'Sin activar'}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })()}

            {modal.type === 'seller' && (() => {
              const raw = modal.item.customers || [];
              const q = modalSearch.trim().toLowerCase();
              const list = raw.filter((c: any) => {
                const matchDate = !modalDate || (c.createdAt && toLocalYmd(c.createdAt) === modalDate);
                const matchQ = !q || c.businessName.toLowerCase().includes(q) || c.rif.toLowerCase().includes(q);
                return matchDate && matchQ;
              });
              const totalBottles = list.reduce((s: number, c: any) => s + Number(c.bottlesSold || 0), 0);
              return (
                <div className="space-y-2">
                  <div className="text-xs text-[#A99B8D]">
                    Total ({list.length} clientes):{' '}
                    <strong className="text-[#DDBB75]">{totalBottles} botellas vendidas</strong>
                  </div>
                  {list.length === 0 ? (
                    <p className="text-xs text-[#A99B8D] text-center py-4">Sin clientes registrados en esa fecha.</p>
                  ) : (
                    list.map((c: any) => (
                      <div key={c.id} className="flex items-center justify-between p-3 rounded-xl bg-[#352115] text-xs">
                        <div>
                          <p className="font-semibold text-white">{c.businessName}</p>
                          <p className="text-[11px] text-[#A99B8D]">{c.rif}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-[#DDBB75]">{c.bottlesSold || 0} botellas</p>
                          <span className={c.activated ? 'text-[#239B68] text-[11px]' : 'text-[#E89A3C] text-[11px]'}>
                            {c.activated ? 'POP Activo' : 'Pendiente POP'}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })()}

            {modal.type === 'merchandiser' && (() => {
              const raw = modal.item.points || [];
              const q = modalSearch.trim().toLowerCase();
              const list = raw.filter((pt: any) => {
                const matchDate = !modalDate || (pt.lastVisitAt && toLocalYmd(pt.lastVisitAt) === modalDate);
                const matchQ = !q || pt.businessName.toLowerCase().includes(q) || pt.rif.toLowerCase().includes(q);
                return matchDate && matchQ;
              });
              return (
                <div className="space-y-2">
                  {list.length === 0 ? (
                    <p className="text-xs text-[#A99B8D] text-center py-4">
                      Sin puntos activados en esa fecha.
                    </p>
                  ) : (
                    list.map((pt: any) => (
                      <div key={pt.id} className="flex items-center justify-between p-3 rounded-xl bg-[#352115] text-xs">
                        <div>
                          <p className="font-semibold text-white">{pt.businessName}</p>
                          <p className="text-[11px] text-[#A99B8D]">{pt.rif}</p>
                        </div>
                        <div className="text-right text-[11px]">
                          <span className="text-[#239B68] font-semibold block">{pt.popCount} POP activos</span>
                          <span className="text-[#A99B8D]">{pt.visitsCount} visita(s)</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </AppShell>
  );
}
