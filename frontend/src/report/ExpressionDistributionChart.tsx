import { Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'

import { scoreFormat } from '@/dashboard/interviews'

import type { ExpressionSlice } from './types'

export default function ExpressionDistributionChart({ distribution }: { distribution: readonly ExpressionSlice[] }) {
  return (
    <div className="mx-auto h-49 w-full min-w-0 max-w-60">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <PieChart accessibilityLayer aria-label="Örnek ifade sınıfı dağılımı" aria-describedby="expression-distribution-legend">
          <Pie
            data={[...distribution]}
            dataKey="percent"
            nameKey="label"
            innerRadius="63%"
            outerRadius="88%"
            stroke="var(--card)"
            strokeWidth={2}
            isAnimationActive={false}
          />
          <Tooltip
            isAnimationActive={false}
            formatter={(value) => `%${scoreFormat.format(Number(value))}`}
            contentStyle={{ background: 'var(--card)', borderColor: 'var(--border)', borderRadius: 'var(--control-radius)' }}
            itemStyle={{ color: 'var(--foreground)', fontSize: 13 }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}
