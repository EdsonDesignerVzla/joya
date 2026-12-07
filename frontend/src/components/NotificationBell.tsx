'use client';

import { useEffect, useRef, useState } from 'react';
import { Bell, BellRing, CheckCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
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
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [permStatus, setPermStatus] = useState<string>('default');
  const seenIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);
  const swRegRef = useRef<ServiceWorkerRegistration | null>(null);

  const isMobilePushRole = user?.roleCode === 'VENDEDOR' || user?.roleCode === 'MERCADERISTA';

  const triggerDeviceNotification = async (n: NotificationItem) => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    try {
      const reg = swRegRef.current || (await navigator.serviceWorker?.getRegistration?.());
      if (reg && reg.showNotification) {
        await reg.showNotification(`Joya Colonial — ${n.title}`, {
          body: n.message,
          icon: '/icon.svg',
          badge: '/icon.svg',
          tag: n.id,
          data: { url: '/' },
        });
      } else {
        new Notification(`Joya Colonial — ${n.title}`, {
          body: n.message,
          icon: '/icon.svg',
          tag: n.id,
        });
      }
    } catch {
      // ignore notification errors on unsupported browsers
    }
  };

  const requestMobilePermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const res = await Notification.requestPermission();
      setPermStatus(res);
    } catch {
      // ignore
    }
  };

  const load = async () => {
    try {
      const data = await apiFetch<NotificationItem[]>('/notifications');
      setItems(data);

      if (!initializedRef.current) {
        for (const item of data) seenIdsRef.current.add(item.id);
        initializedRef.current = true;
      } else {
        for (const item of data) {
          if (!seenIdsRef.current.has(item.id)) {
            seenIdsRef.current.add(item.id);
            if (!item.isRead && isMobilePushRole) {
              triggerDeviceNotification(item);
            }
          }
        }
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      if ('Notification' in window) {
        setPermStatus(Notification.permission);
        if (isMobilePushRole && Notification.permission === 'default') {
          Notification.requestPermission().then(setPermStatus).catch(() => {});
        }
      }
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker
          .register('/sw.js')
          .then((reg) => {
            swRegRef.current = reg;
          })
          .catch(() => {});
      }
    }

    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [user?.roleCode]);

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
        className="relative p-2 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-[#E8E1D7] hover:text-[#DDBB75] hover:border-[#C6A15B]/50 transition cursor-pointer"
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
            <div className="flex items-center gap-2">
              {isMobilePushRole && permStatus === 'default' && (
                <button
                  onClick={requestMobilePermission}
                  className="text-[11px] text-[#DDBB75] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <BellRing className="w-3 h-3" /> Activar celular
                </button>
              )}
              {unreadCount > 0 && (
                <button
                  onClick={markAll}
                  className="text-xs text-[#A99B8D] hover:text-[#DDBB75] flex items-center gap-1 cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" /> Marcar leídas
                </button>
              )}
            </div>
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
