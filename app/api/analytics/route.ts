import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { subHours, subDays } from 'date-fns'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const timeRange = searchParams.get('timeRange') || '7d'
    const objectId = searchParams.get('objectId')

    const supabase = await createClient()

    // Check authentication
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Calculate date range
    let startDate: Date
    switch (timeRange) {
      case '24h':
        startDate = subHours(new Date(), 24)
        break
      case '7d':
        startDate = subDays(new Date(), 7)
        break
      case '30d':
        startDate = subDays(new Date(), 30)
        break
      default:
        startDate = subDays(new Date(), 7)
    }

    // Base query for problems
    let problemsQuery = supabase
      .from('problems')
      .select('id, object_id, name, description, datetime, status, problem_percent, objects(name, address)')
      .gte('datetime', startDate.toISOString())

    if (objectId) {
      problemsQuery = problemsQuery.eq('object_id', objectId)
    }

    const { data: problems, error: problemsError } = await problemsQuery

    if (problemsError) {
      console.error('Error fetching problems:', problemsError)
      return NextResponse.json({ error: 'Failed to fetch problems' }, { status: 500 })
    }

    // 1. Hourly Trend Analysis
    const hourlyData: Record<number, number> = {}
    for (let i = 0; i < 24; i++) {
      hourlyData[i] = 0
    }

    problems?.forEach((problem) => {
      const hour = new Date(problem.datetime).getHours()
      hourlyData[hour] = (hourlyData[hour] || 0) + 1
    })

    const hourlyTrend = Object.entries(hourlyData).map(([hour, count]) => ({
      hour: `${hour.padStart(2, '0')}:00`,
      incidents: count,
      hourNum: parseInt(hour),
    }))

    // 2. Status Distribution
    const statusCounts: Record<string, number> = {
      pending: 0,
      reviewed: 0,
      resolved: 0,
      dismissed: 0,
    }

    problems?.forEach((problem) => {
      if (problem.status in statusCounts) {
        statusCounts[problem.status]++
      }
    })

    const statusDistribution = [
      { status: 'За преглед', value: statusCounts.pending, color: '#3b82f6' },
      { status: 'Прегледано', value: statusCounts.reviewed, color: '#8b5cf6' },
      { status: 'Решено', value: statusCounts.resolved, color: '#10b981' },
      { status: 'Отхвърлено', value: statusCounts.dismissed, color: '#6b7280' },
    ]

    // 3. Object Comparison
    const objectStats: Record<
      string,
      {
        name: string
        totalIncidents: number
        avgRisk: number
        resolved: number
        pending: number
      }
    > = {}

    problems?.forEach((problem) => {
      const objId = problem.object_id
      // @ts-expect-error - Supabase types issue with joins
      const objName = problem.objects?.name || 'Unknown'

      if (!objectStats[objId]) {
        objectStats[objId] = {
          name: objName,
          totalIncidents: 0,
          avgRisk: 0,
          resolved: 0,
          pending: 0,
        }
      }

      objectStats[objId].totalIncidents++
      objectStats[objId].avgRisk += problem.problem_percent || 0

      if (problem.status === 'resolved') {
        objectStats[objId].resolved++
      } else if (problem.status === 'pending') {
        objectStats[objId].pending++
      }
    })

    // Calculate average risk and format for chart
    const objectComparison = Object.values(objectStats).map((obj) => ({
      name: obj.name,
      incidents: obj.totalIncidents,
      avgRisk: obj.totalIncidents > 0 ? Math.round(obj.avgRisk / obj.totalIncidents) : 0,
      resolved: obj.resolved,
      pending: obj.pending,
    }))

    // 4. Quick Metrics
    const totalIncidents = problems?.length || 0
    const avgRiskScore =
      totalIncidents > 0
        ? Math.round(
            problems.reduce((sum, p) => sum + (p.problem_percent || 0), 0) / totalIncidents
          )
        : 0
    const resolvedCount = statusCounts.resolved
    const pendingCount = statusCounts.pending
    const resolutionRate =
      totalIncidents > 0 ? Math.round((resolvedCount / totalIncidents) * 100) : 0

    // Find peak hour
    const peakHourData = hourlyTrend.reduce((max, curr) =>
      curr.incidents > max.incidents ? curr : max
    )

    return NextResponse.json({
      metrics: {
        totalIncidents,
        avgRiskScore,
        resolvedCount,
        pendingCount,
        resolutionRate,
        peakHour: peakHourData.hour,
        peakHourCount: peakHourData.incidents,
      },
      hourlyTrend,
      statusDistribution,
      objectComparison,
      timeRange,
      generatedAt: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Analytics API error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
