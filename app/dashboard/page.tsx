'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/components/providers/AuthProvider';
import { createClient } from '@/lib/supabase/client';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { DbObject, Problem } from '@/types';
import {
  AlertCircle,
  Building2,
  Check,
  ChevronRight,
  MapPin,
  ShieldCheck,
  Sparkles,
  Navigation,
  Eye,
  Video,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import GoogleMapInteractive from '@/components/maps/GoogleMapInteractive';
import { AnalyticsView } from '@/components/analytics/AnalyticsView';

type DashboardView = 'grid' | 'location' | 'map' | 'analytics';

const keywordWeights = [
  { keyword: 'fire', weight: 25 },
  { keyword: 'smoke', weight: 18 },
  { keyword: 'weapon', weight: 28 },
  { keyword: 'crowd', weight: 12 },
  { keyword: 'fight', weight: 15 },
  { keyword: 'danger', weight: 20 },
  { keyword: 'explosion', weight: 24 },
  { keyword: 'alarm', weight: 10 },
];

const hashString = (value: string) => {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
};

const calculateProblemProbability = (problem?: Problem | null) => {
  if (!problem) return 0;

  const description = problem.description?.toLowerCase() ?? '';
  let probability = 18;

  keywordWeights.forEach(({ keyword, weight }) => {
    if (description.includes(keyword) || problem.name.toLowerCase().includes(keyword)) {
      probability += weight;
    }
  });

  probability += Math.min(20, description.length / 20);
  probability += hashString(problem.id) % 12;

  return Math.max(10, Math.min(96, Math.round(probability)));
};

const formatTimestamp = (value?: string) => {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleString('bg-BG');
  } catch {
    return value;
  }
};

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [objects, setObjects] = useState<DbObject[]>([]);
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [view, setView] = useState<DashboardView>('grid');
  const [problems, setProblems] = useState<Problem[]>([]);
  const [currentProblemIndex, setCurrentProblemIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [allVideos, setAllVideos] = useState<Problem[]>([]);
  const [showVideosDialog, setShowVideosDialog] = useState(false);

  const supabase = useMemo(() => createClient(), []);

  const selectedObject = useMemo(
    () => objects.find((obj) => obj.id === selectedObjectId) ?? null,
    [objects, selectedObjectId],
  );

  const fetchObjects = useCallback(async () => {
    try {
      if (!user) return;

      setLoading(true);

      const { data, error } = await supabase.from('objects').select('*').order('name');
      if (error) throw error;

      const fetchedObjects = data || [];
      setObjects(fetchedObjects);
      setSelectedObjectId((current) => {
        if (current && fetchedObjects.some((obj) => obj.id === current)) {
          return current;
        }
        return null;
      });

      if (!fetchedObjects.length) {
        setView('grid');
      }
    } catch (error) {
      console.error('Error fetching objects:', error);
      setObjects([]);
      setSelectedObjectId(null);
      setView('grid');
    } finally {
      setLoading(false);
    }
  }, [user, supabase]);

  const fetchProblems = useCallback(async () => {
    try {
      if (!selectedObject) {
        setProblems([]);
        setCurrentProblemIndex(0);
        return;
      }
      setLoading(true);
      const { data, error } = await supabase
        .from('problems')
        .select('*')
        .eq('object_id', selectedObject.id)
        .eq('status', 'pending')
        .order('datetime', { ascending: false });

      if (error) throw error;
      setProblems(data || []);
      setCurrentProblemIndex(0);
    } catch (error) {
      console.error('Error fetching problems:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedObject, supabase]);

  const fetchAllVideos = useCallback(async () => {
    try {
      if (!selectedObject) {
        setAllVideos([]);
        return;
      }
      const { data, error } = await supabase
        .from('problems')
        .select('*')
        .eq('object_id', selectedObject.id)
        .order('datetime', { ascending: false });

      if (error) throw error;
      setAllVideos(data || []);
    } catch (error) {
      console.error('Error fetching all videos:', error);
      setAllVideos([]);
    }
  }, [selectedObject, supabase]);

  // Fetch objects when user changes
  useEffect(() => {
    if (user) {
      fetchObjects();
    } else {
      setObjects([]);
      setSelectedObjectId(null);
      setProblems([]);
      setCurrentProblemIndex(0);
      setView('grid');
    }
  }, [user, fetchObjects]);

  // Fetch problems when selected object changes
  useEffect(() => {
    if (selectedObject) {
      fetchProblems();
    } else {
      setProblems([]);
      setCurrentProblemIndex(0);
    }
  }, [selectedObject, fetchProblems]);

  const handleAction = async (action: 'ok' | 'problem') => {
    const currentProblem = problems[currentProblemIndex];
    if (!currentProblem) return;

    setActionLoading(true);

    try {
      const newStatus = action === 'ok' ? 'dismissed' : 'resolved';

      const { error } = await supabase
        .from('problems')
        .update({
          status: newStatus,
          updated_at: new Date().toISOString(),
        })
        .eq('id', currentProblem.id);

      if (error) throw error;

      // Ако видеото е маркирано като проблем, изпрати данните към webhook
      // НЕ чакаме webhook-а да завърши - пускаме го в background
      if (action === 'problem') {
        fetch('/api/webhooks/report-problem', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            problem: currentProblem,
            object: selectedObject,
          }),
        }).catch((webhookError) => {
          console.error('Error sending problem webhook:', webhookError);
          // Продължаваме дори ако webhook-а не успее
        });
      }

      // Веднага преминаваме към следващия проблем без да чакаме webhook-а
      if (currentProblemIndex < problems.length - 1) {
        setCurrentProblemIndex((index) => index + 1);
      } else {
        await fetchProblems();
      }
    } catch (error) {
      console.error('Error updating problem:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenVideosDialog = async () => {
    await fetchAllVideos();
    setShowVideosDialog(true);
  };

  const handleSelectVideo = (video: Problem) => {
    // Find the video in the problems list (if it's pending) or add it to current view
    const problemIndex = problems.findIndex(p => p.id === video.id);
    if (problemIndex !== -1) {
      setCurrentProblemIndex(problemIndex);
    }
    setShowVideosDialog(false);
  };

  const currentProblem = problems[currentProblemIndex];
  const probability =
    currentProblem?.problem_percent ?? calculateProblemProbability(currentProblem);

  const pendingCount = problems.length;
  const remaining = Math.max(0, pendingCount - currentProblemIndex - 1);

  if (authLoading || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <div className="text-center">
          <div className="inline-block w-12 h-12 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mb-4" />
          <p className="text-slate-400">Зареждане...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950">
        <Header />
        <main className="mx-auto max-w-4xl px-4 py-10 text-white">
          <Card className="border-white/10 bg-white/5 text-white">
            <CardContent className="space-y-3 py-12 text-center">
              <AlertCircle className="mx-auto h-12 w-12 text-orange-400" />
              <h3 className="text-2xl font-semibold">Не успяхме да заредим профила ви</h3>
              <p className="text-sm text-white/70">
                Моля презаредете страницата или опитайте да влезете отново.
              </p>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-950 text-white">
      {/* Google Maps Background - shows in all views except location detail */}
      {view !== 'location' && (
        <div className={cn(
          "absolute inset-0 transition-all duration-700 ease-in-out",
          view === 'map' ? "blur-0 z-20 pointer-events-auto" : "blur-[4px] scale-110 z-0 pointer-events-none"
        )}>
          <GoogleMapInteractive
            locations={objects}
            selectedLocationId={selectedObjectId || undefined}
            onLocationSelect={(objectId) => {
              setSelectedObjectId(objectId);
              setView('location');
            }}
            onClose={view === 'map' ? () => setView('grid') : undefined}
            isInteractive={view === 'map'}
          />
        </div>
      )}

      {/* Dark gradient overlay - fades out when map view is active */}
      {view !== 'location' && (
        <div className={cn(
          "pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/60 via-slate-950/40 to-slate-950/80 transition-opacity duration-700",
          view === 'map' ? "opacity-0 z-0" : "opacity-100 z-5"
        )} />
      )}

      {/* Regular background for location view */}
      {view === 'location' && (
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-blue-950/20 to-slate-950" />
        </div>
      )}

      <div className={cn(
        "relative flex min-h-screen flex-col",
        view === 'map' ? "z-0" : "z-10"
      )}>
        {view !== 'map' && (
          <Header
            currentLocationName={selectedObject?.name}
            currentLocationAddress={selectedObject?.address}
            onMapToggle={objects.length && view === 'grid' ? () => setView('map') : undefined}
            onShowLocations={view === 'location' || view === 'analytics' ? () => setView('grid') : undefined}
            onAnalyticsClick={view === 'grid' || view === 'location' ? () => setView('analytics') : undefined}
          />
        )}

        <main className={cn(
          "mx-auto flex w-full max-w-7xl flex-1 flex-col gap-10 px-6 py-10 transition-all duration-500",
          view === 'map' ? "opacity-0 pointer-events-none scale-95" : "opacity-100 pointer-events-auto scale-100"
        )}>
          {view === 'grid' && (
            <LocationGrid
              objects={objects}
              onViewDetails={(objectId) => {
                setSelectedObjectId(objectId);
                setView('location');
              }}
              onViewOnMap={(objectId) => {
                setSelectedObjectId(objectId);
                setView('map');
              }}
            />
          )}

          {view === 'location' && selectedObject && (
            <LocationDetail
              object={selectedObject}
              currentProblem={currentProblem ?? null}
              currentProblemIndex={currentProblemIndex}
              pendingCount={pendingCount}
              remaining={remaining}
              probability={probability}
              onAction={handleAction}
              actionLoading={actionLoading}
              onBackToLocations={() => setView('grid')}
              onOpenVideos={handleOpenVideosDialog}
            />
          )}

          {view === 'analytics' && (
            <AnalyticsView objects={objects} />
          )}
        </main>
      </div>

      {/* Videos Dialog */}
      {selectedObject && (
        <VideosDialog
          open={showVideosDialog}
          onOpenChange={setShowVideosDialog}
          videos={allVideos}
          onSelectVideo={handleSelectVideo}
          objectName={selectedObject.name}
        />
      )}
    </div>
  );
}

interface LocationGridProps {
  objects: DbObject[];
  onViewDetails: (id: string) => void;
  onViewOnMap: (id: string) => void;
}

function LocationGrid({ objects, onViewDetails, onViewOnMap }: LocationGridProps) {
  if (!objects.length) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] animate-in fade-in duration-500">
        <Card className="border-blue-500/20 bg-white/5 backdrop-blur-xl text-center text-white max-w-md transform hover:scale-105 transition-transform duration-300">
          <CardContent className="space-y-4 py-12">
            <div className="w-16 h-16 mx-auto rounded-full bg-blue-500/20 flex items-center justify-center animate-pulse">
              <ShieldCheck className="h-8 w-8 text-blue-400" />
            </div>
            <h3 className="text-2xl font-semibold">Няма прикачени обекти</h3>
            <p className="text-sm text-slate-400">
              Администраторът все още не ви е дал достъп до определена локация.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <section className="relative rounded-3xl border border-blue-500/20 bg-white/5 p-8 shadow-2xl backdrop-blur-xl animate-in slide-in-from-bottom-4 fade-in duration-700">
      <div className="mb-10 space-y-3">
        <div className="flex items-center gap-3 animate-in slide-in-from-left duration-500">
          <div className="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center animate-pulse">
            <MapPin className="h-6 w-6 text-blue-400" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-blue-400/80">Вашите обекти</p>
            <h2 className="text-3xl font-semibold bg-gradient-to-r from-white via-blue-200 to-blue-400 bg-clip-text text-transparent animate-shimmer bg-[length:200%_100%]">
              Изберете локация
            </h2>
          </div>
        </div>
        <p className="text-sm text-slate-400 ml-15 animate-in slide-in-from-left duration-700 delay-150">
          Избройте маркираните локации са достъпни за преглед и анализ. Използвайте бутоните за преглед на детайли или позиция на картата.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {objects.map((object, index) => {
          return (
            <div
              key={object.id}
              className="group relative flex h-full flex-col gap-4 rounded-2xl border border-blue-500/20 bg-gradient-to-br from-white/5 to-white/[0.02] p-6 transition-all duration-500 hover:-translate-y-2 hover:border-blue-500/60 hover:shadow-[0_20px_60px_rgba(59,130,246,0.3)] hover:scale-[1.02] animate-in fade-in slide-in-from-bottom-4 cursor-pointer"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              {/* Animated gradient border on hover */}
              <div className="absolute -inset-[1px] rounded-2xl bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 opacity-0 group-hover:opacity-20 blur transition-all duration-500 group-hover:blur-md animate-gradient-xy" />

              {/* Card content */}
              <div className="relative z-10 flex flex-col gap-4 h-full">
                {/* Coordinates badge */}
                <div className="flex items-center justify-between">
                  <span className={cn(
                    "inline-flex items-center gap-2 text-xs uppercase tracking-wider px-3 py-1.5 rounded-full border",
                    "bg-white/5 border-white/10 text-blue-400 group-hover:bg-blue-500/20 group-hover:border-blue-400/50 transition-all duration-300"
                  )}>
                    <Building2 className="h-4 w-4 group-hover:scale-110 transition-transform" />
                    Обект
                  </span>
                  {object.latitude && object.longitude && (
                    <span className="inline-flex items-center gap-1 text-xs text-blue-400 group-hover:text-blue-300 transition-colors">
                      <MapPin className="h-3 w-3 group-hover:animate-bounce" />
                    </span>
                  )}
                </div>

                {/* Object info */}
                <div className="flex-1">
                  <h3 className="text-2xl font-semibold leading-tight mb-2 text-white group-hover:text-blue-100 transition-all duration-300 group-hover:tracking-wide">
                    {object.name}
                  </h3>
                  {object.address && (
                    <p className="text-sm text-slate-400 flex items-start gap-2 group-hover:text-slate-300 transition-colors">
                      <MapPin className="h-4 w-4 flex-shrink-0 mt-0.5 group-hover:text-blue-400 transition-colors" />
                      <span>{object.address}</span>
                    </p>
                  )}
                </div>

                {/* Action buttons */}
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <Button
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewDetails(object.id);
                    }}
                    className="relative overflow-hidden bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white border-0 shadow-lg shadow-blue-600/30 transition-all duration-300 hover:shadow-blue-500/60 hover:shadow-2xl hover:scale-105 group/btn"
                    size="sm"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover/btn:translate-x-[100%] transition-transform duration-700" />
                    <Eye className="h-4 w-4 mr-1 group-hover/btn:scale-110 transition-transform" />
                    <span className="relative">Детайли</span>
                  </Button>
                  <Button
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewOnMap(object.id);
                    }}
                    variant="outline"
                    className="relative overflow-hidden border-blue-500/30 bg-blue-500/10 text-blue-300 hover:bg-blue-500/20 hover:border-blue-400/60 transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-blue-500/20 group/btn"
                    size="sm"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-400/20 to-transparent translate-x-[-100%] group-hover/btn:translate-x-[100%] transition-transform duration-700" />
                    <Navigation className="h-4 w-4 mr-1 group-hover/btn:scale-110 transition-transform" />
                    <span className="relative">Карта</span>
                  </Button>
                </div>
              </div>

              {/* Multi-layer hover glow effects */}
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-blue-500/0 via-purple-500/0 to-blue-500/0 group-hover:from-blue-500/10 group-hover:via-purple-500/5 group-hover:to-blue-500/10 transition-all duration-500 pointer-events-none" />
              <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-1/2 bg-blue-500/20 blur-3xl" />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

interface LocationDetailProps {
  object: DbObject;
  currentProblem: Problem | null;
  currentProblemIndex: number;
  pendingCount: number;
  remaining: number;
  probability: number;
  onAction: (action: 'ok' | 'problem') => void;
  actionLoading: boolean;
  onBackToLocations: () => void;
  onOpenVideos: () => void;
}

function LocationDetail({
  object,
  currentProblem,
  currentProblemIndex,
  pendingCount,
  remaining,
  probability,
  onAction,
  actionLoading,
  onBackToLocations,
  onOpenVideos,
}: LocationDetailProps) {
  return (
    <section className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-[1500ms]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 animate-in slide-in-from-left duration-[1200ms]">
          <div className="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center" style={{ animation: 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}>
            <Building2 className="h-6 w-6 text-blue-400" />
          </div>
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-blue-400/70">Активен обект</p>
            <h2 className="text-3xl font-semibold bg-gradient-to-r from-white via-blue-200 to-blue-400 bg-clip-text text-transparent animate-shimmer bg-[length:200%_100%]">
              {object.name}
            </h2>
            {object.address && <p className="text-sm text-slate-400">{object.address}</p>}
          </div>
        </div>
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={onOpenVideos}
            className="group relative overflow-hidden border-purple-500/30 bg-purple-500/10 text-purple-300 hover:bg-purple-500/20 hover:border-purple-400/60 hover:scale-105 hover:shadow-lg hover:shadow-purple-500/20 transition-all duration-300"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-purple-400/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
            <Video className="h-4 w-4 mr-2 group-hover:scale-110 transition-transform" />
            <span className="relative">Видеа</span>
          </Button>
          <Button
            variant="outline"
            onClick={onBackToLocations}
            className="group relative overflow-hidden border-blue-500/30 bg-blue-500/10 text-blue-300 hover:bg-blue-500/20 hover:border-blue-400/60 hover:scale-105 hover:shadow-lg hover:shadow-blue-500/20 transition-all duration-300"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-400/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
            <ChevronRight className="h-4 w-4 mr-2 rotate-180 group-hover:-translate-x-1 transition-transform" />
            <span className="relative">Всички обекти</span>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
        <div className="space-y-6 animate-in slide-in-from-left duration-[1400ms]">
          <div className="group relative overflow-hidden rounded-3xl border border-blue-500/20 bg-black/40 shadow-2xl shadow-blue-500/10 hover:border-blue-500/40 hover:shadow-blue-500/20 transition-all duration-500">
            {currentProblem ? (
              <>
                {currentProblem.video_url ? (
                  <video
                    src={currentProblem.video_url}
                    controls
                    className="h-[420px] w-full object-cover"
                    autoPlay
                    loop
                  >
                    Вашият браузър не поддържа видео плейър.
                  </video>
                ) : (
                  <div className="flex h-[420px] flex-col items-center justify-center gap-3 bg-slate-900/50 text-white/70">
                    <div className="w-16 h-16 rounded-full bg-blue-500/20 flex items-center justify-center">
                      <AlertCircle className="h-8 w-8 text-blue-400" />
                    </div>
                    <p className="text-lg font-semibold">Няма налично видео</p>
                    <p className="text-sm text-slate-400">Проблемът е регистриран без видео запис</p>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-x-6 top-6 flex items-center justify-between rounded-2xl border border-blue-500/20 bg-black/60 backdrop-blur-sm px-4 py-2 text-sm text-white">
                  <span className="inline-flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-blue-400" />
                    {currentProblem.name}
                  </span>
                  <span className="text-blue-300">
                    {currentProblemIndex + 1} / {pendingCount || 1}
                  </span>
                </div>
              </>
            ) : (
              <div className="flex h-[420px] flex-col items-center justify-center gap-3 text-white/70">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center">
                  <Check className="h-8 w-8 text-emerald-400" />
                </div>
                <p className="text-lg font-semibold">Няма проблеми за преглед</p>
                <p className="text-sm text-slate-400">Всички проблеми за този обект са обработени.</p>
              </div>
            )}
          </div>

          {currentProblem && (
            <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <Card className="group border-blue-500/20 bg-white/5 backdrop-blur-xl text-white hover:border-blue-500/40 hover:shadow-lg hover:shadow-blue-500/20 transition-all duration-300 hover:-translate-y-1">
                <CardHeader>
                  <CardTitle className="text-xl flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-blue-400 group-hover:scale-110 transition-transform" />
                    Описание на проблема
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    Детайли за инцидента
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-base leading-relaxed text-slate-200">
                    {currentProblem.description || 'Няма налично описание'}
                  </p>
                  <div className="mt-4 text-xs text-slate-400">
                    <p>Дата/час: {formatTimestamp(currentProblem.datetime)}</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="group border-blue-500/20 bg-white/5 backdrop-blur-xl text-white hover:border-blue-500/40 hover:shadow-lg hover:shadow-blue-500/20 transition-all duration-300 hover:-translate-y-1">
                <CardHeader>
                  <CardTitle className="text-xl">Вероятност</CardTitle>
                  <CardDescription className="text-slate-400">
                    Оценка на риска според AI
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ProbabilityIndicator probability={probability} />
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        <aside className="space-y-4 animate-in slide-in-from-bottom-4 duration-[1400ms] delay-150">
          <Card className="group border-blue-500/20 bg-white/5 backdrop-blur-xl text-white hover:border-blue-500/40 hover:shadow-lg hover:shadow-blue-500/20 transition-all duration-300 hover:-translate-y-1">
            <CardHeader>
              <CardTitle className="text-lg">Кратки метрики</CardTitle>
              <CardDescription className="text-slate-400">
                Състояние на опашката от записи
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 text-sm text-slate-200">
                <div className="flex items-center justify-between p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 hover:bg-blue-500/15 hover:border-blue-500/30 transition-all duration-300 hover:scale-[1.02] cursor-pointer">
                  <dt className="text-slate-400">За преглед</dt>
                  <dd className="text-2xl font-semibold text-blue-300 animate-pulse">{pendingCount}</dd>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-all duration-300 hover:scale-[1.02] cursor-pointer">
                  <dt className="text-slate-400">Текущ проблем</dt>
                  <dd className="text-lg font-semibold">{Math.min(pendingCount, currentProblemIndex + 1)}</dd>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-all duration-300 hover:scale-[1.02] cursor-pointer">
                  <dt className="text-slate-400">Оставащи</dt>
                  <dd className="text-lg font-semibold">{remaining}</dd>
                </div>
                <div className="flex flex-col p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-all duration-300 hover:scale-[1.02] cursor-pointer">
                  <dt className="text-slate-400 mb-1">Последно обновяване</dt>
                  <dd className="text-sm text-blue-300">{formatTimestamp(currentProblem?.datetime)}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card className="group border-blue-500/20 bg-white/5 backdrop-blur-xl text-white hover:border-blue-500/40 hover:shadow-lg hover:shadow-blue-500/20 transition-all duration-300 hover:-translate-y-1">
            <CardHeader>
              <CardTitle className="text-lg">Решение</CardTitle>
              <CardDescription className="text-slate-400">Прегледайте видеото и потвърдете действието</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                onClick={() => onAction('ok')}
                variant="outline"
                disabled={actionLoading || !currentProblem}
                className="group relative w-full justify-between border-emerald-500/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 hover:border-emerald-500/50 overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:shadow-emerald-500/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-emerald-400/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                <span className="inline-flex items-center gap-2 relative">
                  <Check className="h-4 w-4 group-hover:scale-110 transition-transform" />
                  Всичко е наред
                </span>
                <span className="text-xs opacity-70 relative">Dismiss</span>
              </Button>
              <Button
                onClick={() => onAction('problem')}
                variant="destructive"
                disabled={actionLoading || !currentProblem}
                className="group relative w-full justify-between bg-gradient-to-r from-rose-500 to-rose-600 text-white hover:from-rose-600 hover:to-rose-700 shadow-lg shadow-rose-500/30 overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl hover:shadow-rose-500/50 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                <span className="inline-flex items-center gap-2 relative">
                  <AlertCircle className="h-4 w-4 group-hover:scale-110 group-hover:rotate-12 transition-all" />
                  Има проблем
                </span>
                <span className="text-xs opacity-70 relative">Resolve</span>
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>
    </section>
  );
}

function ProbabilityIndicator({ probability }: { probability: number }) {
  const getColorClass = (prob: number) => {
    if (prob >= 70) return 'from-red-500/40 to-rose-500/40 border-red-500/40 text-red-300 shadow-red-500/30';
    if (prob >= 40) return 'from-amber-500/40 to-orange-500/40 border-amber-500/40 text-amber-300 shadow-amber-500/30';
    return 'from-emerald-500/40 to-green-500/40 border-emerald-500/40 text-emerald-300 shadow-emerald-500/30';
  };

  return (
    <div className="flex flex-col items-center gap-4 animate-in fade-in duration-[1200ms]">
      <div className="relative group">
        <div className={cn(
          "absolute inset-0 rounded-full bg-gradient-to-br blur-3xl",
          getColorClass(probability).split(' ').slice(0, 2).join(' ')
        )} style={{ animation: 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite' }} />
        <div className={cn(
          "relative flex h-32 w-32 items-center justify-center rounded-full border-4 bg-slate-950/50 backdrop-blur-sm text-4xl font-bold shadow-lg transition-all duration-500 group-hover:scale-110 group-hover:shadow-2xl",
          getColorClass(probability)
        )}>
          <span className="animate-in fade-in duration-[1200ms]">{probability}%</span>
        </div>
        {/* Rotating ring animation */}
        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-blue-400/50 animate-spin" style={{ animationDuration: '6s' }} />
      </div>
      <p className="text-center text-xs text-slate-400 animate-in slide-in-from-bottom-4 duration-[1200ms] delay-150">
        Изчислено спрямо AI сигналите
      </p>
    </div>
  );
}

interface VideosDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  videos: Problem[];
  onSelectVideo: (video: Problem) => void;
  objectName: string;
}

function VideosDialog({ open, onOpenChange, videos, onSelectVideo, objectName }: VideosDialogProps) {
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <span className="px-2 py-1 text-xs rounded-full bg-yellow-500/20 text-yellow-300 border border-yellow-500/30">Чака преглед</span>;
      case 'resolved':
        return <span className="px-2 py-1 text-xs rounded-full bg-red-500/20 text-red-300 border border-red-500/30">Има проблем</span>;
      case 'dismissed':
        return <span className="px-2 py-1 text-xs rounded-full bg-green-500/20 text-green-300 border border-green-500/30">Без проблем</span>;
      default:
        return <span className="px-2 py-1 text-xs rounded-full bg-gray-500/20 text-gray-300 border border-gray-500/30">{status}</span>;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[85vh] overflow-y-auto bg-slate-900 border-blue-500/30 text-white">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-3">
            <Video className="h-6 w-6 text-purple-400" />
            Всички видеа за {objectName}
          </DialogTitle>
          <DialogDescription className="text-slate-400">
            Изберете видео за преглед. Показани са общо {videos.length} записа.
          </DialogDescription>
        </DialogHeader>

        {videos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400">
            <Video className="h-16 w-16 mb-4 opacity-50" />
            <p className="text-lg">Няма налични видеа за този обект</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mt-4">
            {videos.map((video) => {
              const probability = video.problem_percent ?? calculateProblemProbability(video);
              return (
                <Card
                  key={video.id}
                  className="group cursor-pointer border-blue-500/20 bg-slate-800/50 hover:bg-slate-800 hover:border-purple-500/40 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:shadow-purple-500/20"
                  onClick={() => onSelectVideo(video)}
                >
                  <CardContent className="p-5">
                    {/* Video info */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <div className="flex-shrink-0 w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center group-hover:bg-purple-500/30 transition-colors">
                            <Video className="h-5 w-5 text-purple-400" />
                          </div>
                        </div>
                        <div className="flex-shrink-0 px-3 py-1.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 text-sm font-semibold">
                          {probability}%
                        </div>
                      </div>

                      {video.description && (
                        <p className="text-sm text-slate-300 line-clamp-2 pl-12">{video.description}</p>
                      )}

                      <div className="flex items-center justify-end pl-12 pt-1">
                        {getStatusBadge(video.status)}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
