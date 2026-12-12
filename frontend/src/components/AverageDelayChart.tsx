import type { ReactNode } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { fmtPt, fmtPtInt, serviceColor } from '../lib/services'
import { averageDelay, type Bucket } from '../lib/trends'

interface ChartRow extends Bucket {
  averageDelay: number | null
}

interface AverageDelayChartProps {
  buckets: Bucket[]
  serviceType: string
  subtitle: ReactNode
}

export function AverageDelayChart({ buckets, serviceType, subtitle }: AverageDelayChartProps) {
  const rows: ChartRow[] = buckets.map((bucket) => ({ ...bucket, averageDelay: averageDelay(bucket) }))
  const color = serviceColor(serviceType)

  return (
    <section className="panel">
      <div className="panel__head">
        <div>
          <h2 className="panel__title">Atraso médio – Evolução</h2>
          <p className="panel__subtitle">{subtitle}</p>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
          <CartesianGrid vertical={false} stroke="var(--hairline)" />
          <XAxis
            dataKey="label"
            tick={{ fill: 'var(--ink-muted)', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            minTickGap={12}
          />
          <YAxis
            allowDecimals={false}
            tickFormatter={(value: number) => `${value} min`}
            tick={{ fill: 'var(--ink-muted)', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ stroke: 'var(--hairline-2)' }}
            content={({ active, payload }) => {
              const row = payload?.[0]?.payload as ChartRow | undefined
              if (!active || !row) {
                return null
              }
              return (
                <div className="trend-chart__tooltip">
                  <strong>
                    {row.tooltipLabel}
                    {row.inProgress && ' (em curso)'}
                  </strong>
                  {row.averageDelay === null ? (
                    <span>Sem dados de chegada</span>
                  ) : (
                    <>
                      <span>Atraso médio: {fmtPt(row.averageDelay)} min</span>
                      <span>Pior atraso: {fmtPtInt(row.maxDelay)} min</span>
                      <span>{fmtPtInt(row.delayCount)} viagens com hora de chegada</span>
                    </>
                  )}
                </div>
              )
            }}
          />
          <Line
            type="monotone"
            dataKey="averageDelay"
            stroke={color}
            strokeWidth={2}
            isAnimationActive={false}
            connectNulls={false}
            dot={(props) => {
              const row = props.payload as ChartRow
              if (row.averageDelay === null) {
                return <g key={row.start} />
              }
              return (
                <circle
                  key={row.start}
                  cx={props.cx}
                  cy={props.cy}
                  r={3}
                  stroke={color}
                  fill={row.inProgress ? 'var(--surface)' : color}
                />
              )
            }}
          />
        </LineChart>
      </ResponsiveContainer>
    </section>
  )
}
