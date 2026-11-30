'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Info, Sparkles } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch } from '@/lib/api';

export default function JoyaIntelligencePage() {
  const [months, setMonths] = useState(6);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    apiFetch(`/analytics/intelligence?months=${months}`).then(setData).catch(() => {});
  }, [months]);

  return (
    <AppShell allowedRoles={['DUENO', 'ADMIN_MASTER']} title="JOYA INTELLIGENCE">
      {!data ? (
        <p className="text-sm text-[#A99B8D]">Analizando datos históricos...</p>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-[#DDBB75] font-semibold">
              <Sparkles className="w-4 h-4" /> Inteligencia Comercial y Proyecciones
            </div>
            <div className="flex gap-2">
              {[3, 6, 12].map((m) => (
                <button
                  key={m}
                  onClick={() => setMonths(m)}
                  className={`px-3 py-1.5 rounded-xl text-xs ${
                    months === m ? 'bg-[#C6A15B] text-[#211108] font-semibold' : 'bg-[#352115] text-[#E8E1D7]'
                  }`}
                >
                  {m} meses
                </button>
              ))}
            </div>
          </div>

          {/* Prediction Card */}
          <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/25 p-6">
            <h2 className="text-sm font-semibold text-[#DDBB75] mb-3">Predicción de Ventas y Cobros (Próximo Mes)</h2>
            {!data.hasSufficientData ? (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-[#2B180E] border border-[#C6A15B]/20 text-xs text-[#E8E1D7]">
                <Info className="w-5 h-5 text-[#C6A15B] shrink-0" />
                <div>
                  <p className="font-semibold text-white">Información histórica insuficiente</p>
                  <p className="text-[#A99B8D] mt-1">{data.insufficientDataMessage}</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-[#2B180E]">
                  <span className="text-xs text-[#A99B8D]">Venta Estimada Próximo Mes</span>
                  <p className="text-2xl font-bold text-[#DDBB75] mt-1">
                    ${data.salesPrediction.estimatedNextMonthSales.toFixed(2)} ± {data.salesPrediction.marginOfErrorPercent}%
                  </p>
                  <span className="text-[11px] text-[#239B68]">
                    Nivel de confianza: {data.salesPrediction.confidenceLevel}%
                  </span>
                </div>
                <div className="p-4 rounded-xl bg-[#2B180E]">
                  <span className="text-xs text-[#A99B8D]">Cobranza Proyectada</span>
                  <p className="text-2xl font-bold text-[#239B68] mt-1">
                    ${data.salesPrediction.estimatedNextMonthCollections.toFixed(2)}
                  </p>
                  <span className="text-[11px] text-[#A99B8D]">
                    Basado en {data.salesPrediction.dataPointsUsed} notas ({data.salesPrediction.distinctMonths} meses)
                  </span>
                </div>
                <div className="p-4 rounded-xl bg-[#2B180E] text-xs text-[#A99B8D] flex items-center">
                  {data.salesPrediction.note}
                </div>
              </div>
            )}
          </div>

          {/* Smart Alerts */}
          <div className="rounded-2xl bg-[#352115] border border-[#C6A15B]/25 p-6 space-y-3">
            <h2 className="text-sm font-semibold text-[#DDBB75]">Alertas Inteligentes</h2>
            {data.alerts.length === 0 ? (
              <p className="text-xs text-[#239B68]">No se detectan riesgos comerciales ni alertas de inventario en este momento.</p>
            ) : (
              <div className="space-y-2.5">
                {data.alerts.map((a: any, i: number) => (
                  <div
                    key={i}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border text-xs ${
                      a.severity === 'HIGH'
                        ? 'bg-[#D9534F]/10 border-[#D9534F]/40 text-[#D9534F]'
                        : 'bg-[#E89A3C]/10 border-[#E89A3C]/40 text-[#E89A3C]'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold">{a.category}: </span>
                      <span className="text-[#E8E1D7]">{a.message}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
