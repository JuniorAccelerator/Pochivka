'use client';

import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { BarChart3, Compass, LogOut, MapPinned, Shield, User } from 'lucide-react';

interface HeaderProps {
  currentLocationName?: string;
  currentLocationAddress?: string;
  onAnalyticsClick?: () => void;
  onMapToggle?: () => void;
  onShowLocations?: () => void;
  mapButtonLabel?: string;
}

export function Header({
  currentLocationName,
  currentLocationAddress,
  onAnalyticsClick,
  onMapToggle,
  onShowLocations,
  mapButtonLabel = 'Покажи карта',
}: HeaderProps = {}) {
  const { user, signOut } = useAuth();
  const router = useRouter();

  const handleSignOut = async () => {
    await signOut();
    router.push('/login');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-blue-500/20 bg-slate-950/80 text-white backdrop-blur-2xl">
      {/* Blue accent line */}
      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-blue-500 to-transparent" />

      <div className="mx-auto flex h-20 w-full max-w-7xl flex-wrap items-center justify-between gap-4 px-6">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-blue-500/20 p-3 text-blue-400 shadow-lg shadow-blue-500/20">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-blue-400/80">City Monitoring</p>
            <p className="text-xl font-semibold bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">
              Град на бъдещето
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm">
          {currentLocationName && (
            <div className="hidden flex-col text-left md:flex">
              <span className="text-xs uppercase tracking-wide text-white/60">Текущ обект</span>
              <span className="font-semibold leading-tight">{currentLocationName}</span>
              {currentLocationAddress && (
                <span className="text-xs text-white/60">{currentLocationAddress}</span>
              )}
            </div>
          )}

          {onShowLocations && (
            <Button
              variant="outline"
              size="sm"
              onClick={onShowLocations}
              className="border-blue-500/30 bg-blue-500/10 text-blue-300 hover:bg-blue-500/20 hover:border-blue-500/50"
            >
              <Compass className="h-4 w-4" />
              Обекти
            </Button>
          )}

          {onAnalyticsClick && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onAnalyticsClick}
              className="text-blue-300 hover:bg-blue-500/10 hover:text-blue-200"
            >
              <BarChart3 className="h-4 w-4" />
              Анализ
            </Button>
          )}

          {onMapToggle && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onMapToggle}
              className="h-10 w-10 text-blue-400 hover:bg-blue-500/20 hover:text-blue-300"
            >
              <MapPinned className="h-5 w-5" />
              <span className="sr-only">{mapButtonLabel}</span>
            </Button>
          )}

          {user && (
            <div className="hidden items-center gap-3 rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1.5 sm:flex backdrop-blur-sm">
              <div className="rounded-full bg-blue-500/20 p-2">
                {user.role === 'police' ? (
                  <Shield className="h-4 w-4 text-blue-400" />
                ) : (
                  <User className="h-4 w-4 text-blue-300" />
                )}
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-blue-400/70">Профил</p>
                <p className="text-sm font-medium leading-tight text-white">{user.email}</p>
                <span className="text-xs capitalize text-blue-300/70">{user.role}</span>
              </div>
            </div>
          )}

          {user && (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleSignOut}
              className="bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-600/20"
            >
              <LogOut className="h-4 w-4" />
              Изход
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
