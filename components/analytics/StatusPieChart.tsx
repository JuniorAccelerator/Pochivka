'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts'

interface StatusData {
  status: string
  value: number
  color: string
}

interface StatusPieChartProps {
  data: StatusData[]
}

interface CustomTooltipProps {
  active?: boolean
  payload?: Array<{
    value: number
    payload: StatusData & { total: number }
  }>
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (active && payload && payload.length) {
    const data = payload[0].payload
    const total = payload[0].payload.total || 0
    const percentage = total > 0 ? Math.round((data.value / total) * 100) : 0

    return (
      <div className="bg-slate-900/95 backdrop-blur-xl border border-green-500/30 rounded-lg p-3 shadow-xl">
        <p className="text-white font-semibold mb-1">{data.status}</p>
        <p className="text-slate-300 text-sm">
          Брой: <span className="font-bold">{data.value}</span>
        </p>
        <p className="text-slate-300 text-sm">
          Процент: <span className="font-bold">{percentage}%</span>
        </p>
      </div>
    )
  }
  return null
}

export function StatusPieChart({ data }: StatusPieChartProps) {
  // Calculate total for percentage display
  const total = data.reduce((sum, item) => sum + item.value, 0)
  const dataWithTotal = data.map((item) => ({ ...item, total }))

  const renderCustomLabel = ({
    cx,
    cy,
    midAngle,
    innerRadius,
    outerRadius,
    percent,
  }: {
    cx?: number
    cy?: number
    midAngle?: number
    innerRadius?: number
    outerRadius?: number
    percent?: number
  }) => {
    if (!percent || percent === 0 || !cx || !cy || !midAngle || !innerRadius || !outerRadius) return null

    const RADIAN = Math.PI / 180
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5
    const x = cx + radius * Math.cos(-midAngle * RADIAN)
    const y = cy + radius * Math.sin(-midAngle * RADIAN)

    return (
      <text
        x={x}
        y={y}
        fill="white"
        textAnchor={x > cx ? 'start' : 'end'}
        dominantBaseline="central"
        className="text-sm font-bold"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    )
  }

  return (
    <Card className="border-green-500/20 bg-white/5 backdrop-blur-xl">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          Разпределение по статус
        </CardTitle>
        <CardDescription className="text-slate-400">
          Процентно разпределение на инцидентите по текущ статус
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={350}>
          <PieChart>
            <Pie
              data={dataWithTotal}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={renderCustomLabel}
              outerRadius={120}
              innerRadius={70}
              fill="#8884d8"
              dataKey="value"
              animationDuration={1000}
            >
              {dataWithTotal.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend
              verticalAlign="bottom"
              height={36}
              formatter={(value, entry) => {
                const payload = entry.payload as StatusData & { total: number }
                return <span className="text-slate-300">{payload.status}</span>
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="mt-4 text-center text-slate-400 text-sm">
          Общо инциденти: <span className="text-white font-bold">{total}</span>
        </div>
      </CardContent>
    </Card>
  )
}
