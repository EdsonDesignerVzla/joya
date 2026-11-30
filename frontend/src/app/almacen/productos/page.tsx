'use client';

import { useEffect, useState } from 'react';
import { FileText, ImagePlus, Plus, Printer, X } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch, UPLOADS_BASE } from '@/lib/api';

const TECH_FIELDS: Array<{ key: string; label: string }> = [
  { key: 'commercialName', label: 'Nombre Comercial' },
  { key: 'brand', label: 'Marca' },
  { key: 'rumType', label: 'Tipo de Ron' },
  { key: 'presentation', label: 'Presentación' },
  { key: 'netContent', label: 'Contenido Neto' },
  { key: 'bottlesPerBox', label: 'Botellas por Caja' },
  { key: 'alcoholGrade', label: 'Graduación Alcohólica' },
  { key: 'originCountry', label: 'País de Origen' },
  { key: 'manufacturer', label: 'Fabricante' },
  { key: 'description', label: 'Descripción' },
  { key: 'ingredients', label: 'Ingredientes / Composición' },
  { key: 'labelingInfo', label: 'Información de Etiquetado' },
  { key: 'storageConditions', label: 'Condiciones de Almacenamiento' },
  { key: 'containerFeatures', label: 'Características del Envase' },
  { key: 'barcode', label: 'Código de Barras' },
  { key: 'sku', label: 'SKU' },
  { key: 'observations', label: 'Observaciones' },
];

export default function AlmacenProductosPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [sheetProduct, setSheetProduct] = useState<any>(null);
  const [sheetForm, setSheetForm] = useState<Record<string, string>>({});
  const [showNew, setShowNew] = useState(false);
  const [newProd, setNewProd] = useState({
    sku: '',
    name: '',
    rumType: 'Ron Añejo',
    presentation: 'BOTELLA',
    netContentMl: 700,
    bottlesPerBox: 1,
    wholesalePrice: 0,
    retailPrice: 0,
  });

  const load = () => apiFetch('/products?includeInactive=true').then(setProducts);

  useEffect(() => {
    load();
  }, []);

  const uploadPhoto = async (productId: string, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('isPrimary', 'true');
    await apiFetch(`/products/${productId}/images`, { method: 'POST', body: fd });
    load();
  };

  const openSheet = (p: any) => {
    setSheetProduct(p);
    const data: Record<string, string> = {};
    for (const f of TECH_FIELDS) {
      data[f.key] = p.technicalSheet?.[f.key] || '';
    }
    setSheetForm(data);
  };

  const saveSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch(`/products/${sheetProduct.id}/technical-sheet`, {
      method: 'PUT',
      body: JSON.stringify(sheetForm),
    });
    setSheetProduct(null);
    load();
  };

  const uploadSheetPdf = async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    await apiFetch(`/products/${sheetProduct.id}/technical-sheet/pdf`, { method: 'POST', body: fd });
    const updated = await apiFetch(`/products/${sheetProduct.id}`);
    setSheetProduct(updated);
    load();
  };

  const createProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/products', { method: 'POST', body: JSON.stringify(newProd) });
    setShowNew(false);
    load();
  };

  return (
    <AppShell allowedRoles={['ALMACEN', 'ADMIN_MASTER']} title="Catálogo Maestro de Productos">
      <div className="space-y-4">
        <div className="flex justify-end">
          <button
            onClick={() => setShowNew(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C6A15B] text-[#211108] font-semibold text-sm"
          >
            <Plus className="w-4 h-4" /> Nuevo Producto
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {products.map((p) => {
            const img = p.images?.[0]?.filePath;
            return (
              <div key={p.id} className="rounded-2xl bg-[#352115] border border-[#C6A15B]/20 p-5 flex gap-4">
                <div className="w-24 h-28 rounded-xl bg-[#2B180E] border border-[#C6A15B]/20 overflow-hidden shrink-0 flex items-center justify-center">
                  {img ? (
                    <img src={`${UPLOADS_BASE}${img}`} alt={p.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[11px] text-[#A99B8D] text-center px-2">Sin fotografía</span>
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <div>
                    <h3 className="text-base font-semibold text-white">{p.name}</h3>
                    <p className="text-xs text-[#A99B8D]">
                      SKU: {p.sku} • {p.netContentMl} ml • {p.bottlesPerBox} bot/unidad
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2B180E] border border-[#C6A15B]/30 text-xs text-[#DDBB75] cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" /> Subir Foto
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && uploadPhoto(p.id, e.target.files[0])}
                      />
                    </label>
                    <button
                      onClick={() => openSheet(p)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#C6A15B]/20 border border-[#C6A15B]/40 text-xs text-[#DDBB75]"
                    >
                      <FileText className="w-3.5 h-3.5" /> Ficha Técnica
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal Ficha Técnica */}
      {sheetProduct && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-[#2B180E] border border-[#C6A15B]/30 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#DDBB75]">Ficha Técnica — {sheetProduct.name}</h2>
                <p className="text-[11px] text-[#A99B8D]">Los campos vacíos se muestran como &quot;Pendiente de completar&quot;</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="p-2 rounded-xl bg-[#352115] text-[#DDBB75]"
                  title="Imprimir"
                >
                  <Printer className="w-4 h-4" />
                </button>
                <button onClick={() => setSheetProduct(null)} className="text-[#A99B8D] hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <form onSubmit={saveSheet} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {TECH_FIELDS.map((f) => (
                <div key={f.key} className={f.key === 'description' || f.key === 'observations' ? 'sm:col-span-2' : ''}>
                  <label className="block text-[#A99B8D] mb-1">{f.label}</label>
                  <input
                    value={sheetForm[f.key] || ''}
                    placeholder="Pendiente de completar"
                    onChange={(e) => setSheetForm({ ...sheetForm, [f.key]: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white placeholder-[#A99B8D]/60"
                  />
                </div>
              ))}

              <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#C6A15B]/15">
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#352115] border border-dashed border-[#C6A15B]/40 text-[#DDBB75] cursor-pointer">
                  <span>{sheetProduct.technicalSheet?.pdfPath ? 'Reemplazar PDF adjunto' : 'Adjuntar PDF técnico'}</span>
                  <input
                    type="file"
                    accept=".pdf"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && uploadSheetPdf(e.target.files[0])}
                  />
                </label>
                {sheetProduct.technicalSheet?.pdfPath && (
                  <a
                    href={`${UPLOADS_BASE}${sheetProduct.technicalSheet.pdfPath}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#239B68] underline"
                  >
                    Ver PDF actual
                  </a>
                )}
              </div>

              <button
                type="submit"
                className="sm:col-span-2 py-3 rounded-xl bg-[#C6A15B] text-[#211108] font-semibold text-sm"
              >
                Guardar Ficha Técnica
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Nuevo Producto */}
      {showNew && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#2B180E] border border-[#C6A15B]/30 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#DDBB75]">Nuevo Producto</h2>
              <button onClick={() => setShowNew(false)} className="text-[#A99B8D]"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={createProduct} className="space-y-3 text-sm">
              <input
                required
                placeholder="SKU *"
                value={newProd.sku}
                onChange={(e) => setNewProd({ ...newProd, sku: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
              />
              <input
                required
                placeholder="Nombre comercial *"
                value={newProd.name}
                onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newProd.presentation}
                  onChange={(e) => setNewProd({ ...newProd, presentation: e.target.value })}
                  className="px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                >
                  <option value="BOTELLA">Botella</option>
                  <option value="CAJA">Caja</option>
                </select>
                <input
                  type="number"
                  min={1}
                  placeholder="Botellas/Caja"
                  value={newProd.bottlesPerBox}
                  onChange={(e) => setNewProd({ ...newProd, bottlesPerBox: Number(e.target.value) })}
                  className="px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  step="0.01"
                  placeholder="Precio Mayor USD"
                  value={newProd.wholesalePrice}
                  onChange={(e) => setNewProd({ ...newProd, wholesalePrice: Number(e.target.value) })}
                  className="px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Precio Detal USD"
                  value={newProd.retailPrice}
                  onChange={(e) => setNewProd({ ...newProd, retailPrice: Number(e.target.value) })}
                  className="px-3 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-white"
                />
              </div>
              <button type="submit" className="w-full py-3 rounded-xl bg-[#C6A15B] text-[#211108] font-semibold">
                Crear Producto
              </button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
