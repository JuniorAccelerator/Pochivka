'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

interface ObjectData {
  name: string
  incidents: number
  avgRisk: number
  resolved: number
  pending: number
}

interface ObjectComparisonChartProps {
  data: ObjectData[]
}

interface CustomTooltipProps {
  active?: boolean
  payload?: Array<{
    value: number
    payload: ObjectData
  }>
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (active && payload && payload.length) {
    const data = payload[0].payload as ObjectData
    return (
      <div className="bg-slate-900/95 backdrop-blur-xl border border-purple-500/30 rounded-lg p-3 shadow-xl">
        <p className="text-white font-semibold mb-2">{data.name}</p>
        <div className="space-y-1">
          <p className="text-blue-400 text-sm">
            Инциденти: <span className="font-bold">{data.incidents}</span>
          </p>
          <p className="text-green-400 text-sm">
            Решени: <span className="font-bold">{data.resolved}</span>
          </p>
          <p className="text-yellow-400 text-sm">
            За преглед: <span className="font-bold">{data.pending}</span>
          </p>
          <p className="text-red-400 text-sm">
            Среден риск: <span className="font-bold">{data.avgRisk}%</span>
          </p>
        </div>
      </div>
    )
  }
  return null
}

export function ObjectComparisonChart({ data }: ObjectComparisonChartProps) {
  return (
    <Card className="border-purple-500/20 bg-white/5 backdrop-blur-xl">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          Сравнение между обекти
        </CardTitle>
        <CardDescription className="text-slate-400">
          Сравнение на инцидентите и статуса за различни обекти
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
            <XAxis
              dataKey="name"
              stroke="#94a3b8"
              tick={{ fill: '#94a3b8', fontSize: 11 }}
              tickLine={{ stroke: '#334155' }}
              angle={-15}
              textAnchor="end"
              height={80}
            />
            <YAxis
              stroke="#94a3b8"
              tick={{ fill: '#94a3b8', fontSize: 12 }}
              tickLine={{ stroke: '#334155' }}
              allowDecimals={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend
              wrapperStyle={{ paddingTop: '20px' }}
              iconType="circle"
              formatter={(value) => {
                const labels: Record<string, string> = {
                  incidents: 'Общо инциденти',
                  resolved: 'Решени',
                  pending: 'За преглед',
                }
                return <span className="text-slate-300">{labels[value] || value}</span>
              }}
            />
            <Bar
              dataKey="incidents"
              fill="#3b82f6"
              radius={[8, 8, 0, 0]}
              animationDuration={1000}
            />
            <Bar
              dataKey="resolved"
              fill="#10b981"
              radius={[8, 8, 0, 0]}
              animationDuration={1200}
            />
            <Bar
              dataKey="pending"
              fill="#f59e0b"
              radius={[8, 8, 0, 0]}
              animationDuration={1400}
            />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
