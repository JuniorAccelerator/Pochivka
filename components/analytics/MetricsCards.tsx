import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Activity, AlertTriangle, CheckCircle, Clock, TrendingUp, Zap } from 'lucide-react'

interface MetricsCardsProps {
  metrics: {
    totalIncidents: number
    avgRiskScore: number
    resolvedCount: number
    pendingCount: number
    resolutionRate: number
    peakHour: string
    peakHourCount: number
  }
}

export function MetricsCards({ metrics }: MetricsCardsProps) {
  const cards = [
    {
      title: 'Общо инциденти',
      value: metrics.totalIncidents,
      icon: Activity,
      gradient: 'from-blue-500 to-cyan-500',
      bgGradient: 'from-blue-500/10 to-cyan-500/10',
    },
    {
      title: 'Среден риск',
      value: `${metrics.avgRiskScore}%`,
      icon: AlertTriangle,
      gradient: 'from-orange-500 to-red-500',
      bgGradient: 'from-orange-500/10 to-red-500/10',
    },
    {
      title: 'Решени',
      value: metrics.resolvedCount,
      icon: CheckCircle,
      gradient: 'from-green-500 to-emerald-500',
      bgGradient: 'from-green-500/10 to-emerald-500/10',
    },
    {
      title: 'За преглед',
      value: metrics.pendingCount,
      icon: Clock,
      gradient: 'from-purple-500 to-pink-500',
      bgGradient: 'from-purple-500/10 to-pink-500/10',
    },
    {
      title: 'Процент решаване',
      value: `${metrics.resolutionRate}%`,
      icon: TrendingUp,
      gradient: 'from-indigo-500 to-blue-500',
      bgGradient: 'from-indigo-500/10 to-blue-500/10',
    },
    {
      title: 'Пик час',
      value: metrics.peakHour,
      subtitle: `${metrics.peakHourCount} инцидента`,
      icon: Zap,
      gradient: 'from-yellow-500 to-orange-500',
      bgGradient: 'from-yellow-500/10 to-orange-500/10',
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
      {cards.map((card, index) => {
        const Icon = card.icon
        return (
          <Card
            key={index}
            className="relative overflow-hidden border-white/10 bg-white/5 backdrop-blur-xl hover:border-white/20 transition-all duration-300 hover:scale-[1.02]"
          >
            <div
              className={`absolute inset-0 bg-gradient-to-br ${card.bgGradient} opacity-50`}
            />
            <CardHeader className="relative pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-slate-300">
                  {card.title}
                </CardTitle>
                <div
                  className={`p-2 rounded-lg bg-gradient-to-br ${card.gradient} bg-opacity-20`}
                >
                  <Icon className={`w-4 h-4 text-white`} />
                </div>
              </div>
            </CardHeader>
            <CardContent className="relative">
              <div className="text-2xl font-bold text-white">{card.value}</div>
              {card.subtitle && (
                <div className="text-xs text-slate-400 mt-1">{card.subtitle}</div>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
