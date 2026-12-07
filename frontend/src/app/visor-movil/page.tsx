'use client';

import { useState } from 'react';
import { Smartphone } from 'lucide-react';

const VIEWS = [
  { label: 'Login', href: '/login' },
  { label: 'Vendedor', href: '/vendedor' },
  { label: 'Mercaderista', href: '/mercadeo' },
  { label: 'Dueño', href: '/dueno' },
];

export default function VisorMovilPage() {
  const [src, setSrc] = useState('/login');

  return (
    <div className="min-h-screen bg-[#160b05] flex flex-col items-center justify-center p-4 gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2 bg-[#2B180E] border border-[#C6A15B]/30 px-4 py-2.5 rounded-2xl">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DDBB75] mr-2">
          <Smartphone className="w-4 h-4" /> Vista Móvil (390×820)
        </span>
        {VIEWS.map((v) => (
          <button
            key={v.href}
            onClick={() => setSrc(v.href)}
            className={`px-3 py-1 rounded-xl text-xs font-semibold transition cursor-pointer ${
              src === v.href
                ? 'bg-[#C6A15B] text-[#211108]'
                : 'bg-[#352115] text-[#E8E1D7] hover:text-white'
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="h-[780px] max-h-[85vh] w-[390px] max-w-[96vw] rounded-[42px] bg-[#160b05] p-2.5 border-2 border-[#C6A15B]/45 shadow-2xl flex flex-col">
        <div className="w-24 h-4 bg-[#160b05] rounded-b-xl mx-auto mb-1 flex items-center justify-center shrink-0">
          <div className="w-12 h-1 rounded-full bg-[#352115]" />
        </div>
        <div className="flex-1 min-h-0 w-full rounded-[30px] overflow-hidden bg-[#211108] border border-[#C6A15B]/20">
          <iframe
            key={src}
            src={src}
            title="Visor Móvil Joya Colonial"
            className="w-full h-full border-0"
          />
        </div>
      </div>
    </div>
  );
}
