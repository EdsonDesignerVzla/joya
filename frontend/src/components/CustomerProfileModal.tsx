'use client';

import { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  ExternalLink,
  FileText,
  MapPin,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { JoyascoreBadge, Pagination, StatusBadge } from '@/components/ui';
import { ConfirmCountdownModal } from '@/components/ConfirmCountdownModal';
import { useAuth } from '@/context/AuthContext';
import { apiFetch, formatUsd } from '@/lib/api';

interface CustomerProfileModalProps {
  customer: any;
  onClose: () => void;
  onRefresh: () => void;
  onEdit: (customer: any) => void;
  onDeleted: () => void;
}

export function CustomerProfileModal({
  customer,
  onClose,
  onRefresh,
  onEdit,
  onDeleted,
}: CustomerProfileModalProps) {
  const { user } = useAuth();
  const isVendedor = user?.roleCode === 'VENDEDOR';
  const isAdmin = user?.roleCode === 'ADMIN_MASTER';
  const [showHistory, setShowHistory] = useState(true);
  const [notesPage, setNotesPage] = useState(1);
  const NOTES_PAGE_SIZE = 5;
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const historyRef = useRef<HTMLDivElement>(null);

  if (!customer) return null;

  const notes: any[] = customer.deliveryNotes || [];
  const activeNotes = notes.filter((n) => n.status !== 'ANULADA');
  const pendingAr = (customer.accountsReceivable || []).filter((ar: any) =>
    ['PENDIENTE', 'ABONO_PARCIAL', 'VENCIDA'].includes(ar.status),
  );
  const totalDebt = pendingAr.reduce((sum: number, ar: any) => sum + Number(ar.balance || 0), 0);

  // Build map from deliveryNoteId -> correlative for quick debt display
  const noteById = new Map<string, any>();
  for (const n of notes) noteById.set(n.id, n);

  const latestLoc = customer.locations?.[0];
  const hasGps = latestLoc && latestLoc.latitude != null && latestLoc.longitude != null;

  const mapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const mapEmbedUrl = hasGps
    ? mapsApiKey
      ? `https://www.google.com/maps/embed/v1/place?key=${mapsApiKey}&q=${latestLoc.latitude},${latestLoc.longitude}&zoom=16`
      : `https://maps.google.com/maps?q=${latestLoc.latitude},${latestLoc.longitude}&z=16&output=embed`
    : null;

  const handleUpdateGps = () => {
    setGpsError('');
    if (!navigator.geolocation) {
      setGpsError('Geolocalización no disponible en este dispositivo');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await apiFetch(`/customers/${customer.id}/locations`, {
            method: 'POST',
            body: JSON.stringify({
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
              notes: 'Actualización GPS desde perfil del cliente',
            }),
          });
          onRefresh();
        } catch (err: any) {
          setGpsError(err.message || 'Error al guardar coordenadas');
        } finally {
          setGpsLoading(false);
        }
      },
      () => {
        setGpsLoading(false);
        setGpsError('No se pudo obtener la ubicación GPS. Verifique permisos.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await apiFetch<{ ok: boolean; requested?: boolean }>(`/customers/${customer.id}`, {
        method: 'DELETE',
      });
      setConfirmDelete(false);
      setDeleting(false);
      if (res?.requested) {
        onRefresh();
      } else {
        onDeleted();
      }
    } catch (err: any) {
      setGpsError(err.message || 'No se pudo eliminar el cliente');
      setDeleting(false);
    }
  };

  const scrollToHistory = () => {
    setShowHistory(true);
    setTimeout(() => {
      historyRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-3xl rounded-2xl bg-[#2B180E] border border-[#C6A15B]/35 p-6 space-y-5 max-h-[92vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#DDBB75]">{customer.businessName}</h2>
            <p className="text-xs text-[#A99B8D] mt-0.5">
              {customer.customerType === 'PERSONA_NATURAL' ? 'Cédula' : 'RIF'}: {customer.rif} • Tel: {customer.phone}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onEdit(customer)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#352115] border border-[#C6A15B]/30 text-xs text-[#DDBB75] hover:border-[#C6A15B] cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" /> Editar
            </button>
            {customer.deleteRequestedAt ? (
              <span className="px-2.5 py-1 rounded-xl bg-[#E89A3C]/20 border border-[#E89A3C]/40 text-[11px] font-semibold text-[#E89A3C]">
                Eliminación pendiente
              </span>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#D9534F]/15 border border-[#D9534F]/30 text-xs text-[#D9534F] hover:bg-[#D9534F]/25 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />{' '}
                {totalDebt > 0 && !isAdmin
                  ? 'Solicitar Eliminación (Admin)'
                  : isVendedor
                    ? 'Solicitar Eliminación'
                    : 'Eliminar'}
              </button>
            )}
            <button onClick={onClose} className="text-[#A99B8D] hover:text-white p-1 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Badges & Quick Indicators */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Indicator 1: Notas / Historial de Pedidos */}
          <button
            type="button"
            onClick={scrollToHistory}
            className="text-left p-3.5 rounded-xl bg-[#352115] border border-[#C6A15B]/25 hover:border-[#C6A15B] transition cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[#A99B8D]">Historial de Notas</span>
              <FileText className="w-4 h-4 text-[#DDBB75]" />
            </div>
            <p className="text-lg font-bold text-white mt-1">{activeNotes.length} notas</p>
            <p className="text-[11px] text-[#DDBB75] mt-0.5">Clic para ver detalle</p>
          </button>

          {/* Indicator 2: Deuda en $ y notas adeudadas */}
          <div
            className={`p-3.5 rounded-xl border ${
              totalDebt > 0
                ? 'bg-[#D9534F]/10 border-[#D9534F]/35'
                : 'bg-[#239B68]/10 border-[#239B68]/35'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[#A99B8D]">Estado de Deuda</span>
              {totalDebt > 0 ? (
                <AlertTriangle className="w-4 h-4 text-[#E89A3C]" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#239B68]" />
              )}
            </div>
            <p className={`text-lg font-bold mt-1 ${totalDebt > 0 ? 'text-[#E89A3C]' : 'text-[#239B68]'}`}>
              {totalDebt > 0 ? `Debe ${formatUsd(totalDebt)}` : '$0.00 • Al día'}
            </p>
            <p className="text-[11px] text-[#E8E1D7] mt-0.5 truncate">
              {totalDebt > 0
                ? `${pendingAr.length} nota(s): ${pendingAr
                    .map((ar: any) => noteById.get(ar.deliveryNoteId)?.correlative || 'Nota')
                    .join(', ')}`
                : 'Sin saldos pendientes'}
            </p>
          </div>

          {/* Indicator 3: JoyaScore */}
          <div className="p-3.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 flex flex-col justify-between">
            <span className="text-[11px] text-[#A99B8D]">Reputación & Crédito</span>
            <div className="mt-1">
              <JoyascoreBadge score={customer.reputation?.score} classification={customer.reputation?.classification} />
            </div>
            <p className="text-[11px] text-[#A99B8D] mt-1">
              Crédito: <span className="text-white font-semibold">{customer.creditDays} días</span>
            </p>
          </div>
        </div>

        {/* Detailed Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#352115] p-4 rounded-xl border border-[#C6A15B]/15">
          <div>
            <span className="text-[#A99B8D]">Zona:</span>{' '}
            <span className="text-white">
              {[customer.state, customer.municipality, customer.parish].filter(Boolean).join(' • ') || 'Sin asignar'}
            </span>
          </div>
          <div>
            <span className="text-[#A99B8D]">Dirección Fiscal:</span>{' '}
            <span className="text-white">{customer.fiscalAddress}</span>
          </div>
          {customer.commercialAddress && (
            <div>
              <span className="text-[#A99B8D]">Dirección Comercial:</span>{' '}
              <span className="text-white">{customer.commercialAddress}</span>
            </div>
          )}
          <div>
            <span className="text-[#A99B8D]">Contacto:</span>{' '}
            <span className="text-white">{customer.contactPerson || '—'}</span>
          </div>
          <div>
            <span className="text-[#A99B8D]">Correo:</span>{' '}
            <span className="text-white">{customer.email || '—'}</span>
          </div>
          <div>
            <span className="text-[#A99B8D]">Vendedor Asignado:</span>{' '}
            <span className="text-[#DDBB75] font-semibold">{customer.seller?.fullName || 'Sin asignar'}</span>
          </div>
          <div>
            <span className="text-[#A99B8D]">Coordenadas GPS:</span>{' '}
            <span className="text-white">
              {hasGps ? `${Number(latestLoc.latitude).toFixed(6)}, ${Number(latestLoc.longitude).toFixed(6)}` : 'No registradas'}
            </span>
          </div>
        </div>

        {/* Google Maps Section */}
        <div className="rounded-xl bg-[#352115] border border-[#C6A15B]/20 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-[#DDBB75] flex items-center gap-1.5">
              <MapPin className="w-4 h-4" /> Ubicación en Google Maps
            </h3>
            <div className="flex items-center gap-2">
              {hasGps && (
                <a
                  href={`https://www.google.com/maps?q=${latestLoc.latitude},${latestLoc.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#211108] border border-[#C6A15B]/30 text-[11px] text-[#DDBB75] hover:border-[#C6A15B]"
                >
                  <ExternalLink className="w-3 h-3" /> Abrir en Google Maps
                </a>
              )}
              <button
                type="button"
                onClick={handleUpdateGps}
                disabled={gpsLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C6A15B] hover:bg-[#DDBB75] text-[#211108] font-semibold text-[11px] cursor-pointer disabled:opacity-60"
              >
                <MapPin className="w-3 h-3" /> {gpsLoading ? 'Capturando...' : 'Guardar GPS Actual'}
              </button>
            </div>
          </div>

          {gpsError && <p className="text-xs text-[#D9534F]">{gpsError}</p>}

          {mapEmbedUrl ? (
            <div className="rounded-xl overflow-hidden border border-[#C6A15B]/25 bg-[#211108]">
              <iframe
                title={`Mapa de ${customer.businessName}`}
                src={mapEmbedUrl}
                className="w-full h-56 border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          ) : (
            <p className="text-xs text-[#A99B8D] py-4 text-center border border-dashed border-[#C6A15B]/20 rounded-xl">
              Este cliente aún no tiene coordenadas GPS registradas. Pulsa &quot;Guardar GPS Actual&quot; para ubicarlo en Google Maps.
            </p>
          )}
        </div>

        {/* Debt Breakdown if owes */}
        {pendingAr.length > 0 && (
          <div className="rounded-xl bg-[#D9534F]/10 border border-[#D9534F]/30 p-4 space-y-2">
            <h3 className="text-xs font-semibold text-[#E89A3C]">Notas con Saldo Pendiente</h3>
            <div className="space-y-1.5">
              {pendingAr.map((ar: any) => {
                const n = noteById.get(ar.deliveryNoteId);
                return (
                  <div key={ar.id} className="flex items-center justify-between text-xs bg-[#211108]/60 px-3 py-2 rounded-lg">
                    <div>
                      <span className="font-semibold text-white">{n?.correlative || 'Nota'}</span>
                      <span className="text-[#A99B8D] ml-2">
                        Vence: {new Date(ar.dueDate).toLocaleDateString('es-VE')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[#E89A3C] font-bold">Debe: {formatUsd(ar.balance)}</span>
                      <StatusBadge status={ar.status} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Full History of Notes */}
        <div ref={historyRef} className="space-y-2">
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className="flex items-center gap-2 text-xs font-semibold text-[#DDBB75] cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" />
            Historial de Notas a nombre de este cliente ({notes.length})
          </button>

          {showHistory && (
            notes.length === 0 ? (
              <p className="text-xs text-[#A99B8D] bg-[#352115] p-4 rounded-xl">
                Sin notas de entrega ni pedidos registrados para este cliente.
              </p>
            ) : (
              <div className="space-y-2">
                {notes
                  .slice((notesPage - 1) * NOTES_PAGE_SIZE, notesPage * NOTES_PAGE_SIZE)
                  .map((n: any) => {
                  const ar = n.accountReceivable;
                  const owes = ar && ['PENDIENTE', 'ABONO_PARCIAL', 'VENCIDA'].includes(ar.status);
                  return (
                    <div
                      key={n.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#352115] border border-[#C6A15B]/15 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white">{n.correlative}</span>
                          {((n.items && n.items.length === 0) || n.correlative?.startsWith('HIST-')) && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#E89A3C]/20 text-[#E89A3C]">
                              Deuda Heredada
                            </span>
                          )}
                          <span className="text-[#A99B8D]">
                            {new Date(n.issuedAt).toLocaleDateString('es-VE')}
                          </span>
                        </div>
                        {n.observations && (
                          <p className="text-[11px] text-[#A99B8D] mt-0.5">{n.observations}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-[#DDBB75] font-semibold">Total: {formatUsd(n.total)}</span>
                        {owes && (
                          <span className="text-[#E89A3C] font-semibold">
                            Saldo: {formatUsd(ar.balance)}
                          </span>
                        )}
                        <StatusBadge status={ar?.status || n.status} />
                      </div>
                    </div>
                  );
                })}
                <Pagination
                  page={notesPage}
                  totalItems={notes.length}
                  pageSize={NOTES_PAGE_SIZE}
                  onPageChange={setNotesPage}
                />
              </div>
            )
          )}
        </div>
      </div>

      <ConfirmCountdownModal
        open={confirmDelete}
        title={
          totalDebt > 0 && !isAdmin
            ? 'Solicitar Eliminación al Admin'
            : isVendedor
              ? 'Solicitar Eliminación de Cliente'
              : 'Eliminar Cliente'
        }
        description={
          totalDebt > 0 && !isAdmin
            ? `Este cliente tiene deuda pendiente de ${formatUsd(totalDebt)}. Se enviará solicitud al Administrador Master para aprobar su eliminación. Sus notas de entrega y pedidos permanecerán en el historial.`
            : isVendedor
              ? `¿Enviar solicitud al Supervisor para eliminar a "${customer.businessName}" (${customer.rif})? Sus notas y pedidos permanecerán en el historial.`
              : `¿Seguro que deseas eliminar al cliente "${customer.businessName}" (${customer.rif})? Sus notas de entrega y pedidos se conservarán en el historial.`
        }
        confirmLabel={totalDebt > 0 && !isAdmin ? 'Enviar al Admin' : isVendedor ? 'Enviar Solicitud' : 'Eliminar Cliente'}
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
