import type { ReactNode } from 'react'
import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { fmtPt, fmtPtInt } from '../lib/services'
import { percentOfClassified, type Bucket } from '../lib/trends'

interface Segment {
  id: string
  label: string
  color: string
  count: (bucket: Bucket) => number
}

interface Mode {
  id: string
  label: string
  // Bottom of the stack first.
  segments: Segment[]
}

const CANCELLED: Segment = {
  id: 'cancelled',
  label: 'Cancelados',
  color: 'var(--status-cancelled)',
  count: (bucket) => bucket.cancelled,
}

const ON_TIME: Segment = { id: 'onTime', label: 'A horas', color: 'var(--status-good)', count: (bucket) => bucket.onTime }

const MODES: Mode[] = [
  {
    id: 'share',
    label: 'A horas vs. atrasadas',
    segments: [
      CANCELLED,
      { id: 'delayed', label: 'Atrasadas', color: 'var(--status-bad)', count: (bucket) => bucket.delayed },
      ON_TIME,
    ],
  },
  {
    id: 'severity',
    label: 'Por gravidade',
    segments: [
      CANCELLED,
      { id: 'lateOver30', label: '+30 min', color: 'var(--status-bad)', count: (bucket) => bucket.lateOver30 },
      { id: 'late10To30', label: '10–30 min', color: 'var(--status-late)', count: (bucket) => bucket.late10To30 },
      { id: 'lateUpTo10', label: 'até 10 min', color: 'var(--status-warn)', count: (bucket) => bucket.lateUpTo10 },
      ON_TIME,
    ],
  },
]

interface ChartRow {
  bucket: Bucket
  percentBySegment: Record<string, number>
}

interface DelayShareChartProps {
  buckets: Bucket[]
  subtitle: ReactNode
}

export function DelayShareChart({ buckets, subtitle }: DelayShareChartProps) {
  const [modeId, setModeId] = useState(MODES[0].id)
  const mode = MODES.find((option) => option.id === modeId) ?? MODES[0]

  const rows: ChartRow[] = buckets.map((bucket) => {
    const percentBySegment: Record<string, number> = {}
    for (const segment of mode.segments) {
      percentBySegment[segment.id] = percentOfClassified(segment.count(bucket), bucket)
    }
    return { bucket, percentBySegment }
  })
  const topSegmentId = mode.segments.at(-1)?.id
  const segmentsTopDown = mode.segments.slice().reverse()

  return (
    <section className="panel">
      <div className="panel__head">
        <div>
          <h2 className="panel__title">Pontualidade – Evolução</h2>
          <p className="panel__subtitle">{subtitle}</p>
        </div>
        <div className="range-switch" role="group" aria-label="Vista">
          {MODES.map((option) => (
            <button
              key={option.id}
              type="button"
              className="range-switch__option"
              aria-pressed={option.id === mode.id}
              onClick={() => setModeId(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
          <CartesianGrid vertical={false} stroke="var(--hairline)" />
          <XAxis
            dataKey="bucket.label"
            tick={{ fill: 'var(--ink-muted)', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            minTickGap={12}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            tickFormatter={(value: number) => `${value}%`}
            tick={{ fill: 'var(--ink-muted)', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: 'var(--hairline)' }}
            content={({ active, payload }) => {
              const row = payload?.[0]?.payload as ChartRow | undefined
              if (!active || !row) {
                return null
              }
              const { bucket } = row
              return (
                <div className="trend-chart__tooltip">
                  <strong>
                    {bucket.tooltipLabel}
                    {bucket.inProgress && ' (em curso)'}
                  </strong>
                  {segmentsTopDown.map((segment) => {
                    const count = segment.count(bucket)
                    return (
                      <span key={segment.id} style={{ color: segment.color }}>
                        {segment.label}: {fmtPt(percentOfClassified(count, bucket))}% ({fmtPtInt(count)})
                      </span>
                    )
                  })}
                  <span>{fmtPtInt(bucket.trips)} viagens no total</span>
                </div>
              )
            }}
          />
          {mode.segments.map((segment) => (
            // Recharts stacks bars in mount order, so a mode switch must remount them, not reuse the shared one.
            <Bar
              key={`${mode.id}-${segment.id}`}
              dataKey={`percentBySegment.${segment.id}`}
              stackId="share"
              radius={segment.id === topSegmentId ? [2, 2, 0, 0] : undefined}
              isAnimationActive={false}
            >
              {rows.map((row) => (
                <Cell key={row.bucket.start} fill={segment.color} fillOpacity={row.bucket.inProgress ? 0.4 : 1} />
              ))}
            </Bar>
          ))}
        </BarChart>
      </ResponsiveContainer>
      <ul className="chart-legend">
        {segmentsTopDown.map((segment) => (
          <li key={segment.id}>
            <span className="chart-legend__swatch" style={{ background: segment.color }} />
            {segment.label}
          </li>
        ))}
      </ul>
    </section>
  )
}
