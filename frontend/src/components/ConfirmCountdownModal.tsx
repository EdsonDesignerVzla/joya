'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, ShieldCheck, X } from 'lucide-react';

interface ConfirmCountdownModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  variant?: 'gold' | 'danger';
  seconds?: number;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmCountdownModal({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  variant = 'gold',
  seconds = 3,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmCountdownModalProps) {
  const [remaining, setRemaining] = useState(seconds);

  useEffect(() => {
    if (!open) return;
    setRemaining(seconds);
    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [open, seconds]);

  if (!open) return null;

  const isLocked = remaining > 0 || loading;

  return (
    <div className="fixed inset-0 z-[70] bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#2B180E] border border-[#C6A15B]/40 p-6 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {variant === 'danger' ? (
              <AlertTriangle className="w-5 h-5 text-[#D9534F] shrink-0" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-[#DDBB75] shrink-0" />
            )}
            <h3 className="text-base font-semibold text-[#DDBB75]">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="text-[#A99B8D] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-[#E8E1D7] leading-relaxed whitespace-pre-line">{description}</p>

        {remaining > 0 && (
          <div className="px-3 py-2 rounded-xl bg-[#211108] border border-[#C6A15B]/20 text-[11px] text-[#A99B8D] text-center">
            Por seguridad, espere <span className="text-[#DDBB75] font-bold">{remaining}s</span> para habilitar la confirmación...
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2.5 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-xs text-[#E8E1D7] hover:text-white cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={isLocked}
            onClick={onConfirm}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              variant === 'danger'
                ? 'bg-[#D9534F] hover:bg-red-600 text-white'
                : 'bg-[#C6A15B] hover:bg-[#DDBB75] text-[#211108]'
            }`}
          >
            {loading
              ? 'Procesando...'
              : remaining > 0
                ? `${confirmLabel} (${remaining}s)`
                : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
