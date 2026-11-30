'use client';

import { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { apiFetch } from '@/lib/api';

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);

  const load = async () => {
    try {
      const data = await apiFetch<NotificationItem[]>('/notifications');
      setItems(data);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, []);

  const unreadCount = items.filter((i) => !i.isRead).length;

  const markOne = async (id: string) => {
    await apiFetch(`/notifications/${id}/read`, { method: 'PATCH' });
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, isRead: true } : i)));
  };

  const markAll = async () => {
    await apiFetch('/notifications/read-all', { method: 'PATCH' });
    setItems((prev) => prev.map((i) => ({ ...i, isRead: true })));
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative p-2 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-[#E8E1D7] hover:text-[#DDBB75] hover:border-[#C6A15B]/50 transition"
        aria-label="Notificaciones"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D9534F] text-white text-[10px] font-semibold flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-h-96 overflow-y-auto rounded-2xl bg-[#2B180E] border border-[#C6A15B]/25 shadow-2xl z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#C6A15B]/15">
            <span className="text-sm font-semibold text-[#DDBB75]">Notificaciones</span>
            {unreadCount > 0 && (
              <button
                onClick={markAll}
                className="text-xs text-[#A99B8D] hover:text-[#DDBB75] flex items-center gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Marcar leídas
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#A99B8D]">Sin notificaciones</div>
          ) : (
            <div className="divide-y divide-[#C6A15B]/10">
              {items.map((n) => (
                <div
                  key={n.id}
                  onClick={() => !n.isRead && markOne(n.id)}
                  className={`p-3 cursor-pointer transition ${
                    n.isRead ? 'opacity-65' : 'bg-[#352115]/60 hover:bg-[#352115]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">{n.title}</span>
                    {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#C6A15B] shrink-0" />}
                  </div>
                  <p className="text-xs text-[#E8E1D7] mt-1">{n.message}</p>
                  <span className="text-[10px] text-[#A99B8D] mt-1 block">
                    {new Date(n.createdAt).toLocaleString('es-VE')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
