import {
  CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'

import { formatDate, scoreFormat, type ScorePoint } from './interviews'

export default function InterviewProgressChart({ points }: { points: ScorePoint[] }) {
  const byId = new Map(points.map((point) => [point.id, point]))
  const dateLabel = (id: string, short?: boolean) => {
    const point = byId.get(id)
    return point ? formatDate(point.completedOn, short) : ''
  }

  return (
    <div className="h-57 min-w-0 sm:h-61">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart
          data={points}
          accessibilityLayer
          aria-label="İçerik puanı çizgi grafiği"
          aria-describedby="dashboard-chart-summary"
          margin={{ top: 12, right: 10, bottom: 2, left: 0 }}
        >
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
          <XAxis
            dataKey="id"
            tickFormatter={(id: string) => dateLabel(id, true)}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            tickMargin={10}
            padding={{ left: 14, right: 14 }}
            minTickGap={12}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            width={30}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            isAnimationActive={false}
            cursor={{ stroke: 'var(--secondary)', strokeDasharray: '4 4' }}
            content={({ active, label }) => {
              const point = byId.get(String(label))
              return active && point ? (
                <div className="max-w-48 rounded-control border border-border bg-card px-3 py-2 text-xs shadow-sm" role="status">
                  <p className="font-semibold">{point.title}</p>
                  <p className="mt-1 text-muted-foreground">{dateLabel(point.id)}</p>
                  <p className="mt-1 font-semibold text-primary-hover">İçerik puanı {scoreFormat.format(point.score)} / 100</p>
                </div>
              ) : null
            }}
          />
          <Line
            dataKey="score"
            type="linear"
            stroke="var(--primary)"
            strokeWidth={2.5}
            dot={{ r: 4, fill: 'var(--card)', strokeWidth: 2 }}
            activeDot={{ r: 6, fill: 'var(--primary)', stroke: 'var(--card)', strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
