import { useState } from 'react'
import { fmtPt, fmtPtInt, punctualityPercent } from '../lib/services'

const SIZE = 72
const STROKE = 10
const RADIUS = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

interface OnTimeDonutProps {
  onTime: number
  delayed: number
}

export function OnTimeDonut({ onTime, delayed }: OnTimeDonutProps) {
  const onTimePercent = punctualityPercent(onTime, delayed)
  const onTimeLength = (onTimePercent / 100) * CIRCUMFERENCE
  const summary = `${fmtPt(onTimePercent)}% pontuais (${fmtPtInt(onTime)}), ${fmtPt(100 - onTimePercent)}% atrasadas (${fmtPtInt(delayed)})`
  const [showTooltip, setShowTooltip] = useState(false)

  return (
    <div
      className="donut"
      role="img"
      aria-label={summary}
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke="var(--status-bad)" strokeWidth={STROKE} />
        {/* Rotated so the green arc starts at 12 o'clock. */}
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="var(--status-good)"
          strokeWidth={STROKE}
          strokeDasharray={`${onTimeLength} ${CIRCUMFERENCE - onTimeLength}`}
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
        />
      </svg>
      <span className="donut__label">{fmtPt(onTimePercent)}%</span>
      {showTooltip && (
        <div className="trend-chart__tooltip donut__tooltip">
          <span className="donut__on-time">
            Pontuais: {fmtPt(onTimePercent)}% ({fmtPtInt(onTime)})
          </span>
          <span className="donut__delayed">
            Atrasadas: {fmtPt(100 - onTimePercent)}% ({fmtPtInt(delayed)})
          </span>
        </div>
      )}
    </div>
  )
}
