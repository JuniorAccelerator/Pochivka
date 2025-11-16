'use client';

import { Suspense, useState, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ShieldCheck, Mail, Lock, ArrowRight, Sparkles, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import GoogleMapBackground from '@/components/maps/GoogleMapBackground';

function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSignUp, setIsSignUp] = useState(false);

  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/dashboard';
  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) throw error;

        setError('Проверете имейла си за потвърждение на регистрацията.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        router.push(redirectTo);
        router.refresh();
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Възникна грешка. Моля опитайте отново.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  // Dummy locations for background map centered on Sofia
  const backgroundLocations = useMemo(() => [
    {
      id: '1',
      name: 'София',
      latitude: 42.6977,
      longitude: 23.3219,
      address: '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ], []);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950">
      {/* Blurred Google Maps Background */}
      <GoogleMapBackground locations={backgroundLocations} />

      {/* Dark gradient overlay for better contrast */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/50 to-slate-950/70 pointer-events-none" />

      <Card className="relative z-10 w-full max-w-md border-blue-500/20 bg-white/5 backdrop-blur-xl shadow-2xl shadow-blue-500/10 animate-in fade-in slide-in-from-bottom-4 duration-700">

        <div className="relative">
          <CardHeader className="space-y-4 pb-8">
            {/* Logo/Icon */}
            <div className="flex justify-center animate-in fade-in duration-500">
              <div className="relative group">
                <div className="relative flex h-20 w-20 items-center justify-center rounded-full border-2 border-blue-500/30 bg-slate-950/80 backdrop-blur-sm shadow-lg transition-all duration-500 group-hover:scale-110 group-hover:border-blue-500/50">
                  <ShieldCheck className="h-10 w-10 text-blue-400 transition-transform duration-500 group-hover:scale-110" />
                </div>
              </div>
            </div>

            <div className="space-y-2 text-center animate-in slide-in-from-left duration-700 delay-150">
              <CardTitle className="text-3xl font-bold bg-gradient-to-r from-white via-blue-200 to-blue-400 bg-clip-text text-transparent animate-shimmer bg-[length:200%_100%]">
                City Monitoring
              </CardTitle>
              <CardDescription className="text-base text-slate-400">
                {isSignUp ? 'Създайте нов акаунт' : 'Влезте във вашия акаунт'}
              </CardDescription>
              <p className="text-xs text-blue-400/70 flex items-center justify-center gap-1">
                <Sparkles className="h-3 w-3" />
                Град на бъдещето
              </p>
            </div>
          </CardHeader>

          <CardContent className="animate-in fade-in duration-700 delay-300">
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email field */}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-slate-300 flex items-center gap-2">
                  <Mail className="h-4 w-4 text-blue-400" />
                  Имейл адрес
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                  className="border-blue-500/30 bg-white/5 text-white placeholder:text-slate-500 focus:border-blue-500/50 focus:ring-blue-500/20 transition-all duration-300 hover:bg-white/10 hover:border-blue-500/40 disabled:opacity-50"
                />
              </div>

              {/* Password field */}
              <div className="space-y-2">
                <Label htmlFor="password" className="text-slate-300 flex items-center gap-2">
                  <Lock className="h-4 w-4 text-blue-400" />
                  Парола
                </Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  minLength={6}
                  className="border-blue-500/30 bg-white/5 text-white placeholder:text-slate-500 focus:border-blue-500/50 focus:ring-blue-500/20 transition-all duration-300 hover:bg-white/10 hover:border-blue-500/40 disabled:opacity-50"
                />
              </div>

              {/* Error message */}
              {error && (
                <div className={cn(
                  "p-4 text-sm rounded-lg border animate-in slide-in-from-top-2 fade-in duration-300",
                  error.includes('Проверете')
                    ? "bg-blue-500/10 border-blue-500/30 text-blue-300"
                    : "bg-red-500/10 border-red-500/30 text-red-300"
                )}>
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                </div>
              )}

              {/* Submit button */}
              <Button
                type="submit"
                disabled={loading}
                className="group relative w-full overflow-hidden bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white border-0 shadow-lg transition-all duration-300 hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 h-12 text-base font-semibold"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                <span className="relative flex items-center justify-center gap-2">
                  {loading ? (
                    <>
                      <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Моля изчакайте...
                    </>
                  ) : (
                    <>
                      {isSignUp ? 'Регистрация' : 'Вход'}
                      <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </span>
              </Button>

              {/* Toggle sign up/sign in */}
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-blue-500/20"></div>
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-slate-950 px-2 text-slate-500">или</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setError(null);
                }}
                disabled={loading}
                className="group w-full text-center text-sm text-blue-400 hover:text-blue-300 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed py-2 rounded-lg hover:bg-blue-500/10 border border-transparent hover:border-blue-500/20"
              >
                <span className="relative">
                  {isSignUp ? 'Имате акаунт? Влезте' : 'Нямате акаунт? Регистрирайте се'}
                  <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-blue-400 group-hover:w-full transition-all duration-300" />
                </span>
              </button>
            </form>
          </CardContent>
        </div>
      </Card>

      {/* Footer text */}
      <div className="absolute bottom-8 left-0 right-0 text-center text-xs text-slate-500 animate-in fade-in duration-1000 delay-500">
        <p>© 2025 City Monitoring System · Hack София</p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-slate-950">
        <div className="text-center animate-pulse">
          <div className="inline-block w-16 h-16 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mb-4" />
          <p className="text-slate-400 text-lg">Зареждане...</p>
        </div>
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
