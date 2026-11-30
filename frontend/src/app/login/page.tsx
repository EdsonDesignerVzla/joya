'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Lock, User } from 'lucide-react';
import { JoyaLogo } from '@/components/JoyaLogo';
import { getHomeRouteForRole, useAuth } from '@/context/AuthContext';

export default function LoginPage() {
  const { user, login } = useAuth();
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      router.replace(getHomeRouteForRole(user.roleCode));
    }
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(username, password);
    } catch (err: any) {
      setError(err.message || 'Usuario o contraseña incorrectos');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#211108] flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm rounded-2xl bg-[#2B180E] border border-[#C6A15B]/25 p-8 shadow-2xl">
        <div className="flex justify-center mb-8">
          <JoyaLogo size="lg" showSubtitle />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-[#A99B8D] mb-1.5">Usuario</label>
            <div className="relative">
              <User className="w-4 h-4 text-[#C6A15B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ingrese su usuario"
                required
                autoComplete="username"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-sm text-white placeholder-[#A99B8D]/60 focus:outline-none focus:border-[#C6A15B]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#A99B8D] mb-1.5">Contraseña</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#C6A15B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoComplete="current-password"
                className="w-full pl-10 pr-11 py-3 rounded-xl bg-[#352115] border border-[#C6A15B]/20 text-sm text-white placeholder-[#A99B8D]/60 focus:outline-none focus:border-[#C6A15B]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A99B8D] hover:text-[#DDBB75]"
                aria-label="Mostrar u ocultar contraseña"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#D9534F]/15 border border-[#D9534F]/40 text-xs text-[#D9534F]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#C6A15B] hover:bg-[#DDBB75] text-[#211108] font-semibold text-sm transition disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting ? (
              <>
                <span className="w-4 h-4 border-2 border-[#211108] border-t-transparent rounded-full animate-spin" />
                <span>Iniciando...</span>
              </>
            ) : (
              'Iniciar Sesión'
            )}
          </button>
        </form>

        <div className="mt-8 pt-4 border-t border-[#C6A15B]/15 text-center">
          <p className="text-[11px] text-[#A99B8D]">Innova Group, C.A.</p>
        </div>
      </div>
    </div>
  );
}
