'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2, FileDown, Search } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { JoyaLogo } from '@/components/JoyaLogo';
import { apiFetch, UPLOADS_BASE } from '@/lib/api';

export default function NuevaNotaPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [search, setSearch] = useState('');

  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [cart, setCart] = useState<
    Record<string, { quantityBoxes: number; quantityBottles: number; priceType: 'MAYOR' | 'DETAL' | 'EXONERADO' }>
  >({});
  const [discountInput, setDiscountInput] = useState('');
  const [paymentCondition, setPaymentCondition] = useState<'CONTADO' | 'CREDITO'>('CONTADO');
  const [creditDays, setCreditDays] = useState(0);
  const [observations, setObservations] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdNote, setCreatedNote] = useState<any>(null);

  useEffect(() => {
    Promise.all([apiFetch('/customers'), apiFetch('/products'), apiFetch('/settings')]).then(
      ([c, p, s]) => {
        setCustomers(c);
        setProducts(p);
        setSettings(s);
      },
    );
  }, []);

  const filteredCustomers = customers.filter(
    (c) =>
      c.businessName.toLowerCase().includes(search.toLowerCase()) ||
      c.rif.toLowerCase().includes(search.toLowerCase()),
  );

  const selectCustomer = (c: any) => {
    setSelectedCustomer(c);
    setCreditDays(c.creditDays || 0);
    setPaymentCondition(c.creditDays > 0 ? 'CREDITO' : 'CONTADO');
  };

  const updateCart = (productId: string, field: string, value: any) => {
    setCart((prev) => {
      const curr = prev[productId] || { quantityBoxes: 0, quantityBottles: 0, priceType: 'MAYOR' };
      return { ...prev, [productId]: { ...curr, [field]: value } };
    });
  };

  const activeItems = products
    .map((p) => {
      const c = cart[p.id];
      if (!c || (c.quantityBoxes === 0 && c.quantityBottles === 0)) return null;
      const price = p.priceLists?.[0];
      const unitPrice =
        c.priceType === 'EXONERADO'
          ? 0
          : c.priceType === 'DETAL'
            ? Number(price?.retailPrice || 0)
            : Number(price?.wholesalePrice || 0);
      const units = p.presentation === 'CAJA' ? c.quantityBoxes + c.quantityBottles / p.bottlesPerBox : c.quantityBottles;
      const subtotal = Math.round(unitPrice * units * 100) / 100;
      const eqBottles = c.quantityBoxes * p.bottlesPerBox + c.quantityBottles;
      return { product: p, ...c, unitPrice, subtotal, eqBottles };
    })
    .filter(Boolean) as any[];

  const subtotal = Math.round(activeItems.reduce((s, it) => s + it.subtotal, 0) * 100) / 100;
  const discountAmount = Math.min(subtotal, Math.max(0, Math.round(Number(discountInput || 0) * 100) / 100));
  const total = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);

  const confirmNote = async () => {
    setError('');
    setSubmitting(true);
    try {
      const order = await apiFetch('/sales-orders', {
        method: 'POST',
        body: JSON.stringify({
          customerId: selectedCustomer.id,
          paymentCondition,
          creditDays: paymentCondition === 'CONTADO' ? 0 : creditDays,
          discountAmount,
          observations,
          items: activeItems.map((it) => ({
            productId: it.product.id,
            quantityBoxes: it.quantityBoxes,
            quantityBottles: it.quantityBottles,
            priceType: it.priceType,
          })),
        }),
      });
      setCreatedNote(order);
      setStep(6);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell allowedRoles={['VENDEDOR', 'SUPERVISOR', 'ADMIN_MASTER']} title="Nuevo Pedido Comercial">
      <div className="max-w-3xl mx-auto space-y-5">
        {/* Stepper */}
        {step <= 5 && (
          <div className="flex items-center justify-between gap-1.5 overflow-x-auto bg-[#2B180E] border border-[#C6A15B]/20 rounded-2xl p-2.5 text-[11px] whitespace-nowrap">
            {['1. Cliente', '2. Productos', '3. Precios', '4. Condiciones', '5. Vista Previa'].map((lbl, i) => (
              <span
                key={lbl}
                className={`px-2 py-1 rounded-lg ${
                  step === i + 1
                    ? 'bg-[#C6A15B] text-[#211108] font-semibold'
                    : step > i + 1
                      ? 'text-[#239B68]'
                      : 'text-[#A99B8D]'
                }`}
              >
                {lbl}
              </span>
            ))}
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-[#D9534F]/15 border border-[#D9534F]/40 text-xs text-[#D9534F]">
            {error}
          </div>
        )}

        {/* Step 1: Select Customer */}
        {step === 1 && (
          <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#DDBB75]">Paso 1: Selecciona un cliente</h2>
            <div className="relative">
              <Search className="w-4 h-4 text-[#A99B8D] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar cliente por razón social o RIF..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#2B180E] border border-[#C6A15B]/20 text-sm text-white"
              />
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {filteredCustomers.map((c) => (
                <div
                  key={c.id}
                  onClick={() => selectCustomer(c)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition ${
                    selectedCustomer?.id === c.id
                      ? 'bg-[#C6A15B]/20 border-[#C6A15B]'
                      : 'bg-[#2B180E] border-[#C6A15B]/15 hover:border-[#C6A15B]/40'
                  }`}
                >
                  <p className="text-sm font-semibold text-white">{c.businessName}</p>
                  <p className="text-xs text-[#A99B8D]">
                    RIF: {c.rif} • {c.phone} • Crédito: {c.creditDays} días
                  </p>
                </div>
              ))}
            </div>
            <button
              disabled={!selectedCustomer}
              onClick={() => setStep(2)}
              className="w-full py-3 rounded-xl bg-[#C6A15B] disabled:opacity-40 text-[#211108] font-semibold text-sm flex items-center justify-center gap-2"
            >
              Continuar <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Step 2: Select Products */}
        {step === 2 && (
          <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#DDBB75]">Paso 2: Seleccionar productos</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {products.map((p) => {
                const c = cart[p.id] || { quantityBoxes: 0, quantityBottles: 0, priceType: 'MAYOR' };
                const inv = p.inventory || { boxes: 0, looseBottles: 0 };
                const img = p.images?.[0]?.filePath;
                return (
                  <div key={p.id} className="rounded-xl bg-[#2B180E] border border-[#C6A15B]/20 p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      {img ? (
                        <img
                          src={`${UPLOADS_BASE}${img}`}
                          alt={p.name}
                          className="w-14 h-14 object-cover rounded-lg border border-[#C6A15B]/20"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-lg bg-[#352115] border border-[#C6A15B]/20 flex items-center justify-center text-[10px] text-[#A99B8D]">
                          Sin foto
                        </div>
                      )}
                      <div>
                        <h3 className="text-sm font-semibold text-white">{p.name}</h3>
                        <p className="text-[11px] text-[#A99B8D]">
                          {p.presentation === 'CAJA'
                            ? `Disponible: ${inv.boxes} caja(s) (${p.bottlesPerBox} bot/caja)`
                            : `Disponible: ${inv.looseBottles} botella(s)`}
                        </p>
                      </div>
                    </div>
                    <div className="text-xs">
                      {p.presentation === 'CAJA' ? (
                        <div>
                          <label className="text-[#A99B8D] block mb-1">Cajas ({p.bottlesPerBox} bot.)</label>
                          <input
                            type="number"
                            min={0}
                            max={inv.boxes}
                            placeholder="0"
                            value={c.quantityBoxes === 0 ? '' : c.quantityBoxes}
                            onChange={(e) => updateCart(p.id, 'quantityBoxes', e.target.value === '' ? 0 : Math.max(0, Number(e.target.value)))}
                            className="w-full px-3 py-2 rounded-lg bg-[#352115] border border-[#C6A15B]/20 text-white"
                          />
                        </div>
                      ) : (
                        <div>
                          <label className="text-[#A99B8D] block mb-1">Botellas (700 ml)</label>
                          <input
                            type="number"
                            min={0}
                            max={inv.looseBottles}
                            placeholder="0"
                            value={c.quantityBottles === 0 ? '' : c.quantityBottles}
                            onChange={(e) => updateCart(p.id, 'quantityBottles', e.target.value === '' ? 0 : Math.max(0, Number(e.target.value)))}
                            className="w-full px-3 py-2 rounded-lg bg-[#352115] border border-[#C6A15B]/20 text-white"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setStep(1)}
                className="px-4 py-3 rounded-xl bg-[#2B180E] border border-[#C6A15B]/20 text-sm text-[#E8E1D7]"
              >
                <ArrowLeft className="w-4 h-4 inline mr-1" /> Atrás
              </button>
              <button
                disabled={activeItems.length === 0}
                onClick={() => setStep(3)}
                className="flex-1 py-3 rounded-xl bg-[#C6A15B] disabled:opacity-40 text-[#211108] font-semibold text-sm"
              >
                Calcular Precios <ArrowRight className="w-4 h-4 inline ml-1" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Prices */}
        {step === 3 && (
          <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#DDBB75]">Paso 3: Cálculo de precios (USD)</h2>
            <div className="space-y-3">
              {activeItems.map((it) => (
                <div key={it.product.id} className="p-3.5 rounded-xl bg-[#2B180E] flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-white">{it.product.name}</p>
                    <p className="text-xs text-[#A99B8D]">
                      {it.quantityBoxes} caja(s) + {it.quantityBottles} bot. ({it.eqBottles} bot. eq.)
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <select
                      value={it.priceType}
                      onChange={(e) => updateCart(it.product.id, 'priceType', e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#352115] border border-[#C6A15B]/20 text-xs text-white"
                    >
                      <option value="MAYOR">Mayor (${Number(it.product.priceLists?.[0]?.wholesalePrice || 0).toFixed(2)})</option>
                      <option value="DETAL">Detal (${Number(it.product.priceLists?.[0]?.retailPrice || 0).toFixed(2)})</option>
                      <option value="EXONERADO">Exonerado ($0.00)</option>
                    </select>
                    <span className="text-sm font-semibold text-[#DDBB75]">${it.subtotal.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#C6A15B]/15 text-xs">
              <label className="text-[#A99B8D]">Descuento (USD):</label>
              <input
                type="number"
                min={0}
                max={subtotal}
                step="0.01"
                placeholder="0.00"
                value={discountInput}
                onChange={(e) => setDiscountInput(e.target.value)}
                className="w-32 px-3 py-1.5 rounded-lg bg-[#2B180E] border border-[#C6A15B]/20 text-right text-white"
              />
            </div>
            <div className="border-t border-[#C6A15B]/15 pt-3 text-right space-y-1 text-sm">
              <p className="text-[#A99B8D]">Subtotal: ${subtotal.toFixed(2)}</p>
              {discountAmount > 0 && (
                <p className="text-[#E89A3C]">Descuento: -${discountAmount.toFixed(2)}</p>
              )}
              <p className="text-lg font-bold text-[#DDBB75]">Total: ${total.toFixed(2)} USD</p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setStep(2)} className="px-4 py-3 rounded-xl bg-[#2B180E] text-sm">Atrás</button>
              <button onClick={() => setStep(4)} className="flex-1 py-3 rounded-xl bg-[#C6A15B] text-[#211108] font-semibold text-sm">
                Condiciones Comerciales
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Commercial Conditions */}
        {step === 4 && (
          <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#DDBB75]">Paso 4: Condiciones comerciales</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <label className="block text-xs text-[#A99B8D] mb-1">Condición de pago</label>
                <select
                  value={paymentCondition}
                  onChange={(e) => setPaymentCondition(e.target.value as any)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#2B180E] border border-[#C6A15B]/20 text-white"
                >
                  <option value="CONTADO">Contado</option>
                  <option value="CREDITO">Crédito</option>
                </select>
              </div>
              {paymentCondition === 'CREDITO' && (
                <div>
                  <label className="block text-xs text-[#A99B8D] mb-1">Días de crédito</label>
                  <input
                    type="number"
                    min={1}
                    value={creditDays}
                    onChange={(e) => setCreditDays(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#2B180E] border border-[#C6A15B]/20 text-white"
                  />
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs text-[#A99B8D] mb-1">Observaciones</label>
              <textarea
                rows={3}
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                placeholder="Notas adicionales para la entrega..."
                className="w-full px-3 py-2.5 rounded-xl bg-[#2B180E] border border-[#C6A15B]/20 text-sm text-white"
              />
            </div>
            <div className="flex gap-3">
              <button onClick={() => setStep(3)} className="px-4 py-3 rounded-xl bg-[#2B180E] text-sm">Atrás</button>
              <button onClick={() => setStep(5)} className="flex-1 py-3 rounded-xl bg-[#C6A15B] text-[#211108] font-semibold text-sm">
                Vista Previa (Carta)
              </button>
            </div>
          </div>
        )}

        {/* Step 5: Letter Preview */}
        {step === 5 && (
          <div className="space-y-4">
            <div className="rounded-xl bg-white text-[#211108] p-6 sm:p-8 shadow-2xl space-y-5">
              <div className="flex justify-between items-start border-b-2 border-[#C6A15B] pb-4">
                <div>
                  <img
                    src="/logo-innova.png"
                    alt="Innova Group"
                    className="h-10 w-auto object-contain mb-1.5"
                  />
                  <p className="text-xs font-semibold text-neutral-800">{settings?.companyName || 'Innova Group, C.A.'}</p>
                  <p className="text-xs text-neutral-600">RIF: {settings?.rif || 'Por configurar'}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold">PEDIDO COMERCIAL</p>
                  <p className="text-xs text-neutral-600">Vista Previa</p>
                  <p className="text-xs text-neutral-600">Fecha: {new Date().toLocaleDateString('es-VE')}</p>
                </div>
              </div>

              <div className="text-xs space-y-1">
                <p><strong>Cliente:</strong> {selectedCustomer.businessName}</p>
                <p><strong>RIF:</strong> {selectedCustomer.rif} | <strong>Teléfono:</strong> {selectedCustomer.phone}</p>
                <p><strong>Dirección:</strong> {selectedCustomer.fiscalAddress}</p>
                <p><strong>Condición:</strong> {paymentCondition === 'CONTADO' ? 'Contado' : `Crédito (${creditDays} días)`}</p>
              </div>

              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#211108] text-[#DDBB75]">
                    <th className="p-2 text-left">Producto</th>
                    <th className="p-2 text-right">Cantidad</th>
                    <th className="p-2 text-right">Precio Unit.</th>
                    <th className="p-2 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {activeItems.map((it) => (
                    <tr key={it.product.id} className="border-b border-neutral-200">
                      <td className="p-2">{it.product.name}</td>
                      <td className="p-2 text-right">
                        {it.quantityBoxes > 0 ? `${it.quantityBoxes} caja(s) ` : ''}
                        {it.quantityBottles > 0 ? `${it.quantityBottles} bot.` : ''}
                      </td>
                      <td className="p-2 text-right">${it.unitPrice.toFixed(2)}</td>
                      <td className="p-2 text-right font-semibold">${it.subtotal.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="text-right text-xs space-y-1">
                <p>Subtotal: ${subtotal.toFixed(2)}</p>
                {discountAmount > 0 && <p>Descuento: -${discountAmount.toFixed(2)}</p>}
                <p className="text-base font-bold">TOTAL: ${total.toFixed(2)} USD</p>
              </div>
            </div>

            <div className="flex gap-3">
              <button onClick={() => setStep(4)} className="px-4 py-3 rounded-xl bg-[#2B180E] text-sm">Atrás</button>
              <button
                disabled={submitting}
                onClick={confirmNote}
                className="flex-1 py-3.5 rounded-xl bg-[#C6A15B] hover:bg-[#DDBB75] text-[#211108] font-semibold text-sm disabled:opacity-50"
              >
                {submitting ? 'Generando Pedido PDF...' : 'Confirmar y Enviar a Flujo Comercial'}
              </button>
            </div>
          </div>
        )}

        {/* Step 6: Confirmed */}
        {step === 6 && createdNote && (
          <div className="rounded-2xl bg-[#352115] border border-[#239B68]/40 p-8 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-[#239B68] mx-auto" />
            <h2 className="text-xl font-bold text-white">Pedido {createdNote.correlative} Generado</h2>
            <p className="text-xs text-[#A99B8D]">UUID: {createdNote.uuid}</p>
            <p className="text-sm text-[#E8E1D7]">
              Pedido enviado a <strong>Flujo Comercial</strong> para aprobación del Supervisor de Ventas.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              {createdNote.pdfPath && (
                <a
                  href={`${UPLOADS_BASE}${createdNote.pdfPath}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#C6A15B] text-[#211108] font-semibold text-sm"
                >
                  <FileDown className="w-4 h-4" /> Ver / Descargar Pedido PDF
                </a>
              )}
              <button
                onClick={() => router.push('/ventas/flujo-comercial')}
                className="px-5 py-3 rounded-xl bg-[#2B180E] border border-[#C6A15B]/30 text-sm text-white"
              >
                Ver Flujo Comercial
              </button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
