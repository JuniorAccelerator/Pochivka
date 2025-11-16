'use client'

import { useEffect, useState, useCallback } from 'react'
import { MetricsCards } from './MetricsCards'
import { HourlyTrendChart } from './HourlyTrendChart'
import { ObjectComparisonChart } from './ObjectComparisonChart'
import { StatusPieChart } from './StatusPieChart'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { RefreshCw, TrendingUp } from 'lucide-react'

interface AnalyticsData {
  metrics: {
    totalIncidents: number
    avgRiskScore: number
    resolvedCount: number
    pendingCount: number
    resolutionRate: number
    peakHour: string
    peakHourCount: number
  }
  hourlyTrend: Array<{
    hour: string
    incidents: number
    hourNum: number
  }>
  statusDistribution: Array<{
    status: string
    value: number
    color: string
  }>
  objectComparison: Array<{
    name: string
    incidents: number
    avgRisk: number
    resolved: number
    pending: number
  }>
  timeRange: string
  generatedAt: string
}

interface AnalyticsViewProps {
  objects?: Array<{ id: string; name: string }>
}

export function AnalyticsView({ objects = [] }: AnalyticsViewProps) {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState('7d')
  const [selectedObject, setSelectedObject] = useState<string>('all')
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date())

  const fetchAnalytics = useCallback(async () => {
    try {
      const params = new URLSearchParams({ timeRange })
      if (selectedObject !== 'all') {
        params.append('objectId', selectedObject)
      }

      const response = await fetch(`/api/analytics?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch analytics')

      const analyticsData = await response.json()
      setData(analyticsData)
      setLastUpdate(new Date())
    } catch (error) {
      console.error('Error fetching analytics:', error)
    } finally {
      setLoading(false)
    }
  }, [timeRange, selectedObject])

  // Initial fetch
  useEffect(() => {
    fetchAnalytics()
  }, [fetchAnalytics])

  // Auto-refresh every 60 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchAnalytics()
    }, 60000) // 60 seconds

    return () => clearInterval(interval)
  }, [fetchAnalytics])

  const handleManualRefresh = () => {
    setLoading(true)
    fetchAnalytics()
  }

  const formatLastUpdate = () => {
    const seconds = Math.floor((new Date().getTime() - lastUpdate.getTime()) / 1000)
    if (seconds < 60) return `преди ${seconds} сек`
    const minutes = Math.floor(seconds / 60)
    return `преди ${minutes} мин`
  }

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <RefreshCw className="h-12 w-12 text-blue-400 animate-spin mx-auto mb-4" />
          <p className="text-white text-lg">Зареждане на анализи...</p>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <TrendingUp className="h-12 w-12 text-slate-400 mx-auto mb-4" />
          <p className="text-white text-lg">Няма налични данни</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      {/* Header Controls */}
      <Card className="border-blue-500/20 bg-white/5 backdrop-blur-xl">
        <CardContent className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-6 w-6 text-blue-400" />
              <h1 className="text-2xl font-bold text-white">Анализ на инцидентите</h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Time Range Selector */}
              <Select value={timeRange} onValueChange={setTimeRange}>
                <SelectTrigger className="w-[160px] bg-slate-900/50 border-blue-500/30 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-blue-500/30 text-white">
                  <SelectItem value="24h">Последни 24 часа</SelectItem>
                  <SelectItem value="7d">Последни 7 дни</SelectItem>
                  <SelectItem value="30d">Последни 30 дни</SelectItem>
                </SelectContent>
              </Select>

              {/* Object Filter */}
              {objects.length > 0 && (
                <Select value={selectedObject} onValueChange={setSelectedObject}>
                  <SelectTrigger className="w-[180px] bg-slate-900/50 border-blue-500/30 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-blue-500/30 text-white">
                    <SelectItem value="all">Всички обекти</SelectItem>
                    {objects.map((obj) => (
                      <SelectItem key={obj.id} value={obj.id}>
                        {obj.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              {/* Refresh Button */}
              <Button
                variant="outline"
                size="sm"
                onClick={handleManualRefresh}
                disabled={loading}
                className="border-blue-500/30 bg-blue-500/10 text-blue-300 hover:bg-blue-500/20"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Обнови
              </Button>

              {/* Last Update Info */}
              <div className="text-sm text-slate-400">
                Обновено: {formatLastUpdate()}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Metrics Cards */}
      <MetricsCards metrics={data.metrics} />

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <HourlyTrendChart data={data.hourlyTrend} />
        <StatusPieChart data={data.statusDistribution} />
      </div>

      {/* Object Comparison - Full Width */}
      <ObjectComparisonChart data={data.objectComparison} />
    </div>
  )
}
