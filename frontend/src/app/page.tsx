'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getHomeRouteForRole, useAuth } from '@/context/AuthContext';
import { JoyaLogo } from '@/components/JoyaLogo';

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (user) {
        router.replace(getHomeRouteForRole(user.roleCode));
      } else {
        router.replace('/login');
      }
    }
  }, [user, loading, router]);

  return (
    <div className="min-h-screen bg-[#211108] flex flex-col items-center justify-center gap-4">
      <JoyaLogo size="lg" showSubtitle />
      <div className="w-7 h-7 border-2 border-[#C6A15B] border-t-transparent rounded-full animate-spin mt-2" />
    </div>
  );
}
