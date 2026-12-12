import type { DailyStats } from '../api/stats'
import { serviceName } from '../lib/services'
import { buildBuckets, GRANULARITY_TEXT, type Timeframe } from '../lib/trends'
import { AverageDelayChart } from './AverageDelayChart'
import { ServiceBadge } from './ServiceBadge'
import { DelayShareChart } from './DelayShareChart'

interface TrendsSectionProps {
  rows: DailyStats[]
  timeframe: Timeframe
  serviceType: string
}

export function TrendsSection({ rows, timeframe, serviceType }: TrendsSectionProps) {
  const buckets = buildBuckets(rows, serviceType, timeframe.granularity)
  const subtitle = (
    <>
      <ServiceBadge code={serviceType} /> {serviceName(serviceType)} · {GRANULARITY_TEXT[timeframe.granularity]}, últimos{' '}
      {timeframe.label}
    </>
  )

  return (
    <>
      <DelayShareChart buckets={buckets} subtitle={subtitle} />
      <AverageDelayChart buckets={buckets} serviceType={serviceType} subtitle={subtitle} />
      {buckets.some((bucket) => bucket.inProgress) && (
        <p className="trends__note">Barras mais claras e pontos vazios são períodos ainda em curso.</p>
      )}
    </>
  )
}
