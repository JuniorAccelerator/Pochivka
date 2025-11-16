'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

interface HourlyData {
  hour: string
  incidents: number
  hourNum: number
}

interface HourlyTrendChartProps {
  data: HourlyData[]
}

interface CustomTooltipProps {
  active?: boolean
  payload?: Array<{
    value: number
    payload: HourlyData
  }>
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (active && payload && payload.length) {
    const data = payload[0]
    return (
      <div className="bg-slate-900/95 backdrop-blur-xl border border-blue-500/30 rounded-lg p-3 shadow-xl">
        <p className="text-slate-300 text-sm">Час: {(data.payload as HourlyData).hour}</p>
        <p className="text-blue-400 font-bold text-lg">
          {data.value} {data.value === 1 ? 'инцидент' : 'инцидента'}
        </p>
      </div>
    )
  }
  return null
}

export function HourlyTrendChart({ data }: HourlyTrendChartProps) {
  return (
    <Card className="border-blue-500/20 bg-white/5 backdrop-blur-xl">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          Почасов анализ на инцидентите
        </CardTitle>
        <CardDescription className="text-slate-400">
          Разпределение на инцидентите по часове на денонощието
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={350}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorIncidents" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
            <XAxis
              dataKey="hour"
              stroke="#94a3b8"
              tick={{ fill: '#94a3b8', fontSize: 12 }}
              tickLine={{ stroke: '#334155' }}
            />
            <YAxis
              stroke="#94a3b8"
              tick={{ fill: '#94a3b8', fontSize: 12 }}
              tickLine={{ stroke: '#334155' }}
              allowDecimals={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="incidents"
              stroke="#3b82f6"
              strokeWidth={2}
              fill="url(#colorIncidents)"
              animationDuration={1000}
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
