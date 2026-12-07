'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Boxes,
  Building2,
  ClipboardCheck,
  ClipboardList,
  Database,
  DollarSign,
  FileText,
  Home,
  LogOut,
  MapPin,
  Package,
  Shield,
  Sparkles,
  Tag,
  Users,
  Wallet,
} from 'lucide-react';
import { useAuth, getHomeRouteForRole } from '@/context/AuthContext';
import { JoyaLogo } from './JoyaLogo';
import { NotificationBell } from './NotificationBell';

export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

function getNavItems(roleCode: string): NavItem[] {
  switch (roleCode) {
    case 'VENDEDOR':
      return [
        { label: 'Inicio', href: '/vendedor', icon: Home },
        { label: 'Clientes', href: '/vendedor/clientes', icon: Users },
        { label: 'Nuevo Pedido', href: '/vendedor/nueva-nota', icon: FileText },
        { label: 'Flujo Comercial', href: '/ventas/flujo-comercial', icon: ClipboardCheck },
        { label: 'Cobranza', href: '/vendedor/cobranza', icon: Wallet },
        { label: 'Historial', href: '/vendedor/historial', icon: ClipboardList },
      ];
    case 'SUPERVISOR':
      return [
        { label: 'Dashboard', href: '/supervisor', icon: Home },
        { label: 'Flujo Comercial', href: '/ventas/flujo-comercial', icon: ClipboardCheck },
        { label: 'Clientes', href: '/supervisor/clientes', icon: Users },
        { label: 'Notas de Entrega', href: '/supervisor/ventas', icon: FileText },
        { label: 'Historial', href: '/supervisor/historial', icon: ClipboardList },
        { label: 'Cobranzas y CxC', href: '/supervisor/cobranza', icon: Wallet },
        { label: 'Inventario', href: '/supervisor/inventario', icon: Boxes },
        { label: 'Lista de Precios', href: '/supervisor/precios', icon: Tag },
        { label: 'Reportes', href: '/supervisor/reportes', icon: BarChart3 },
      ];
    case 'ADMIN_MASTER':
      return [
        { label: 'Dashboard', href: '/admin', icon: Home },
        { label: 'Usuarios y Roles', href: '/admin/usuarios', icon: Users },
        { label: 'Auditoría', href: '/admin/auditoria', icon: Shield },
        { label: 'Base de Datos', href: '/admin/base-datos', icon: Database },
        { label: 'Configuración', href: '/admin/configuracion', icon: Building2 },
      ];
    case 'ALMACEN':
      return [
        { label: 'Dashboard', href: '/almacen', icon: Home },
        { label: 'Catálogo', href: '/almacen/productos', icon: Package },
        { label: 'Inventario', href: '/almacen/inventario', icon: Boxes },
        { label: 'Movimientos', href: '/almacen/movimientos', icon: ClipboardList },
      ];
    case 'MERCADERISTA':
      return [
        { label: 'Presencia de Marca', href: '/mercadeo', icon: Home },
        { label: 'Establecimientos', href: '/mercadeo/clientes', icon: MapPin },
      ];
    case 'DUENO':
      return [
        { label: 'Resumen Ejecutivo', href: '/dueno', icon: Home },
        { label: 'Joya Intelligence', href: '/dueno/inteligencia', icon: Sparkles },
        { label: 'Reportes', href: '/dueno/reportes', icon: BarChart3 },
      ];
    default:
      return [];
  }
}

export function AppShell({
  children,
  allowedRoles,
  title,
}: {
  children: React.ReactNode;
  allowedRoles?: string[];
  title?: string;
}) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace('/login');
      } else if (allowedRoles && !allowedRoles.includes(user.roleCode)) {
        router.replace(getHomeRouteForRole(user.roleCode));
      }
    }
  }, [loading, user, allowedRoles, router]);

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-[#211108] flex flex-col items-center justify-center gap-4">
        <JoyaLogo size="lg" />
        <div className="w-8 h-8 border-2 border-[#C6A15B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.roleCode)) {
    return null;
  }

  const navItems = getNavItems(user.roleCode);
  const isMobileFirst = user.roleCode === 'VENDEDOR' || user.roleCode === 'DUENO';

  return (
    <div className="min-h-screen bg-[#211108] text-white flex flex-col md:flex-row overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-[#2B180E] border-r border-[#C6A15B]/15">
        <div className="p-6 border-b border-[#C6A15B]/15 flex justify-center">
          <JoyaLogo size="sm" />
        </div>

        <div className="px-4 py-4 border-b border-[#C6A15B]/10">
          <p className="text-sm font-semibold text-white truncate">{user.fullName}</p>
          <p className="text-xs text-[#C6A15B]">{user.roleName}</p>
          <p className="text-[11px] text-[#A99B8D] truncate">{user.departmentName}</p>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || (item.href !== `/${user.roleCode.toLowerCase()}` && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition ${
                  active
                    ? 'bg-[#C6A15B]/20 text-[#DDBB75] border border-[#C6A15B]/35 font-medium'
                    : 'text-[#E8E1D7] hover:bg-[#352115] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#C6A15B]/15">
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-[#A99B8D] hover:text-[#D9534F] hover:bg-[#352115] transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-[#211108]/95 backdrop-blur border-b border-[#C6A15B]/15 px-4 md:px-8 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="md:hidden">
              <JoyaLogo size="sm" />
            </div>
            {title && <h1 className="hidden md:block text-lg font-semibold text-white">{title}</h1>}
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-medium text-[#E8E1D7]">{user.fullName}</p>
              <p className="text-[11px] text-[#A99B8D]">{user.roleName}</p>
            </div>
            <NotificationBell />
            <button
              onClick={logout}
              className="md:hidden p-2 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-[#A99B8D] hover:text-[#D9534F]"
              title="Cerrar Sesión"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Mobile User Identity Bar */}
        <div className="md:hidden px-4 py-2 bg-[#2B180E]/80 border-b border-[#C6A15B]/10 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-white">Hola, {user.fullName}</p>
            <p className="text-[11px] text-[#C6A15B]">{user.roleName}</p>
          </div>
          {title && <span className="text-[11px] text-[#A99B8D]">{title}</span>}
        </div>

        <main className={`flex-1 p-3.5 sm:p-4 md:p-8 max-w-full overflow-x-hidden ${isMobileFirst ? 'pb-24 md:pb-8' : 'pb-20 md:pb-8'}`}>
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#2B180E]/95 backdrop-blur border-t border-[#C6A15B]/20 flex justify-around py-2 px-1">
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 px-2 py-1 rounded-xl text-[10px] transition ${
                active ? 'text-[#DDBB75] font-semibold' : 'text-[#A99B8D]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-[64px]">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
