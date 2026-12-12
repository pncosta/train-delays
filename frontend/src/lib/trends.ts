import type { DailyStats, ServiceStats } from '../api/stats'
import { ALL_SERVICES } from './services'

export type Granularity = 'day' | 'week' | 'month'

export interface Timeframe {
  id: string
  label: string
  days: number
  granularity: Granularity
}

export const TIMEFRAMES: Timeframe[] = [
  { id: '7d', label: '7 dias', days: 7, granularity: 'day' },
  { id: '30d', label: '30 dias', days: 30, granularity: 'day' },
  { id: '3m', label: '3 meses', days: 91, granularity: 'week' },
  { id: '12m', label: '12 meses', days: 365, granularity: 'month' },
]

export const GRANULARITY_TEXT: Record<Granularity, string> = {
  day: 'por dia',
  week: 'por semana',
  month: 'por mês',
}

const MONTH_NAMES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

export interface Bucket {
  start: string
  label: string
  tooltipLabel: string
  inProgress: boolean
  trips: number
  cancelled: number
  onTime: number
  delayed: number
  lateUpTo10: number
  late10To30: number
  lateOver30: number
  delaySum: number
  delayCount: number
  maxDelay: number
}

export function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function parseDay(day: string): Date {
  return new Date(`${day}T00:00:00Z`)
}

function bucketStart(date: Date, granularity: Granularity): Date {
  const start = new Date(date)
  switch (granularity) {
    case 'day':
      return start
    case 'week': {
      const daysSinceMonday = (start.getUTCDay() + 6) % 7
      start.setUTCDate(start.getUTCDate() - daysSinceMonday)
      return start
    }
    case 'month':
      start.setUTCDate(1)
      return start
  }
}

function bucketEnd(start: Date, granularity: Granularity): Date {
  const end = new Date(start)
  switch (granularity) {
    case 'day':
      return end
    case 'week':
      end.setUTCDate(end.getUTCDate() + 6)
      return end
    case 'month':
      // Day 0 of next month is the last day of this one.
      end.setUTCMonth(end.getUTCMonth() + 1, 0)
      return end
  }
}

function shortDay(date: Date): string {
  const day = String(date.getUTCDate()).padStart(2, '0')
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  return `${day}/${month}`
}

export function formatShortDay(day: string): string {
  return shortDay(parseDay(day))
}

function bucketLabels(start: Date, granularity: Granularity): { label: string; tooltipLabel: string } {
  if (granularity === 'week') {
    return { label: shortDay(start), tooltipLabel: `semana de ${shortDay(start)}` }
  }
  if (granularity === 'month') {
    const monthName = MONTH_NAMES[start.getUTCMonth()]
    return { label: monthName, tooltipLabel: `${monthName} ${start.getUTCFullYear()}` }
  }
  return { label: shortDay(start), tooltipLabel: shortDay(start) }
}

function lastCompleteDay(): Date {
  // The rollup writes a day after 04:00 Lisbon (03:00-04:00 UTC), so before ~05:00 UTC the UTC yesterday is not in yet.
  const fiveHoursAgo = new Date(Date.now() - 5 * 60 * 60 * 1000)
  const date = parseDay(isoDay(fiveHoursAgo))
  date.setUTCDate(date.getUTCDate() - 1)
  return date
}

// The range ends on the last complete day; it starts on a bucket boundary
// so the first bar is a whole week or month.
export function timeframeRange(timeframe: Timeframe): { from: string; to: string } {
  const lastDay = lastCompleteDay()
  const firstDay = new Date(lastDay)
  firstDay.setUTCDate(firstDay.getUTCDate() - (timeframe.days - 1))
  return { from: isoDay(bucketStart(firstDay, timeframe.granularity)), to: isoDay(lastDay) }
}

export function buildBuckets(rows: DailyStats[], serviceType: string, granularity: Granularity): Bucket[] {
  const lastDay = lastCompleteDay()
  const bucketsByStart = new Map<string, Bucket>()
  for (const row of rows) {
    if (serviceType !== ALL_SERVICES && row.service_type !== serviceType) {
      continue
    }
    const start = bucketStart(parseDay(row.day), granularity)
    const startKey = isoDay(start)
    let bucket = bucketsByStart.get(startKey)
    if (!bucket) {
      bucket = {
        start: startKey,
        ...bucketLabels(start, granularity),
        inProgress: bucketEnd(start, granularity) > lastDay,
        trips: 0,
        cancelled: 0,
        onTime: 0,
        delayed: 0,
        lateUpTo10: 0,
        late10To30: 0,
        lateOver30: 0,
        delaySum: 0,
        delayCount: 0,
        maxDelay: 0,
      }
      bucketsByStart.set(startKey, bucket)
    }
    bucket.trips += row.trips
    bucket.cancelled += row.cancelled
    bucket.onTime += row.on_time
    bucket.delayed += row.delayed
    bucket.lateUpTo10 += row.late_up_to_10
    bucket.late10To30 += row.late_10_30
    bucket.lateOver30 += row.late_over_30
    bucket.delaySum += row.delay_sum
    bucket.delayCount += row.delay_count
    bucket.maxDelay = Math.max(bucket.maxDelay, row.max_delay)
  }

  return [...bucketsByStart.values()].sort((a, b) => a.start.localeCompare(b.start))
}

// Trips with no scheduled arrival are neither cancelled, on time nor delayed, so shares leave them out.
export function percentOfClassified(count: number, bucket: Bucket): number {
  const classified = bucket.cancelled + bucket.onTime + bucket.delayed
  return classified > 0 ? (count / classified) * 100 : 0
}

export function averageDelay(bucket: Bucket): number | null {
  if (bucket.delayCount === 0) {
    return null
  }
  return bucket.delaySum / bucket.delayCount
}

interface ServiceTotals {
  trips: number
  onTime: number
  delayed: number
  cancelled: number
  delaySum: number
  delayCount: number
}

function addRow(totals: ServiceTotals, row: DailyStats) {
  totals.trips += row.trips
  totals.onTime += row.on_time
  totals.delayed += row.delayed
  totals.cancelled += row.cancelled
  totals.delaySum += row.delay_sum
  totals.delayCount += row.delay_count
}

function totalsFor(totalsByService: Map<string, ServiceTotals>, serviceType: string): ServiceTotals {
  let totals = totalsByService.get(serviceType)
  if (!totals) {
    totals = { trips: 0, onTime: 0, delayed: 0, cancelled: 0, delaySum: 0, delayCount: 0 }
    totalsByService.set(serviceType, totals)
  }
  return totals
}

// Same shape as `/summary`'s breakdown, so the tiles and the per-service bars work for any period.
export function summarizeByService(rows: DailyStats[]): ServiceStats[] {
  const totalsByService = new Map<string, ServiceTotals>()
  for (const row of rows) {
    addRow(totalsFor(totalsByService, row.service_type), row)
    addRow(totalsFor(totalsByService, ALL_SERVICES), row)
  }

  const summaries: ServiceStats[] = []
  for (const [serviceType, totals] of totalsByService) {
    summaries.push({
      service_type: serviceType,
      total_trips: totals.trips,
      avg_delay: totals.delayCount > 0 ? totals.delaySum / totals.delayCount : 0,
      on_time_count: totals.onTime,
      delayed_count: totals.delayed,
      cancelled_count: totals.cancelled,
    })
  }
  return summaries
}
