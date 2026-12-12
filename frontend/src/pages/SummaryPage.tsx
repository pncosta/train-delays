import { useEffect, useState } from 'react'
import { getDailyStats, getSummary, getWorstTrips, type DailyStats, type ServiceStats, type WorstTrip } from '../api/stats'
import { ALL_SERVICES, punctualityPercent } from '../lib/services'
import { Ticker } from '../components/Ticker'
import { Masthead } from '../components/Masthead'
import { StatTiles } from '../components/StatTiles'
import { ServiceComparison } from '../components/ServiceComparison'
import { WorstTrips } from '../components/WorstTrips'
import { Footer } from '../components/Footer'
import { ServiceSwitch } from '../components/ServiceSwitch'
import { TrendsSection } from '../components/TrendsSection'
import { PeriodSwitch } from '../components/PeriodSwitch'
import { summarizeByService, TIMEFRAMES, timeframeRange, type Timeframe } from '../lib/trends'

const SERVICE_PARAM = 'tipo'
const PERIOD_PARAM = 'periodo'
// Especial trains are rare one-offs, too few to be worth their own view; they still count in Todos.
const HIDDEN_FROM_SWITCH = ['E']

function readServiceFromUrl(): string {
  const serviceType = new URLSearchParams(window.location.search).get(SERVICE_PARAM)
  if (!serviceType || HIDDEN_FROM_SWITCH.includes(serviceType)) {
    return ALL_SERVICES
  }
  return serviceType
}

function readTimeframeFromUrl(): Timeframe {
  const id = new URLSearchParams(window.location.search).get(PERIOD_PARAM)
  return TIMEFRAMES.find((timeframe) => timeframe.id === id) ?? TIMEFRAMES[0]
}

// The default value is left out of the URL so the plain address stays clean.
function writeUrlParam(name: string, value: string, defaultValue: string) {
  const url = new URL(window.location.href)
  if (value === defaultValue) {
    url.searchParams.delete(name)
  } else {
    url.searchParams.set(name, value)
  }
  window.history.replaceState(null, '', url)
}

export function SummaryPage() {
  const [summary, setSummary] = useState<ServiceStats[] | null>(null)
  const [selectedService, setSelectedService] = useState(readServiceFromUrl)
  const [timeframe, setTimeframe] = useState(readTimeframeFromUrl)
  const [dailyRows, setDailyRows] = useState<DailyStats[] | null>(null)
  const [dailyError, setDailyError] = useState<string | null>(null)
  const [worstTrips, setWorstTrips] = useState<WorstTrip[] | null>(null)
  const [worstTripsError, setWorstTripsError] = useState<string | null>(null)

  const periodSummaries = dailyRows ? summarizeByService(dailyRows) : []
  const switchCodes = [
    ALL_SERVICES,
    ...periodSummaries
      .filter((row) => row.service_type !== ALL_SERVICES && !HIDDEN_FROM_SWITCH.includes(row.service_type))
      .sort((a, b) => b.total_trips - a.total_trips)
      .map((row) => row.service_type),
  ]
  // Before the daily rows load the URL value is trusted; after, an unknown service falls back to Todos.
  const activeService = !dailyRows || switchCodes.includes(selectedService) ? selectedService : ALL_SERVICES

  function selectService(serviceType: string) {
    if (serviceType === activeService) {
      return
    }
    setSelectedService(serviceType)
    setWorstTrips(null)
    setWorstTripsError(null)
    writeUrlParam(SERVICE_PARAM, serviceType, ALL_SERVICES)
  }

  function selectTimeframe(selected: Timeframe) {
    if (selected.id === timeframe.id) {
      return
    }
    setTimeframe(selected)
    setDailyRows(null)
    setDailyError(null)
    setWorstTrips(null)
    setWorstTripsError(null)
    writeUrlParam(PERIOD_PARAM, selected.id, TIMEFRAMES[0].id)
  }

  useEffect(() => {
    let cancelled = false
    const { from, to } = timeframeRange(timeframe)
    getDailyStats(from, to)
      .then((rows) => {
        if (!cancelled) {
          setDailyRows(rows)
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setDailyError(err.message)
        }
      })
    return () => {
      cancelled = true
    }
  }, [timeframe])

  useEffect(() => {
    let cancelled = false
    const { from, to } = timeframeRange(timeframe)
    const serviceFilter = activeService === ALL_SERVICES ? '' : activeService
    getWorstTrips(from, to, serviceFilter)
      .then((trips) => {
        if (!cancelled) {
          setWorstTrips(trips)
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setWorstTripsError(err.message)
        }
      })
    return () => {
      cancelled = true
    }
  }, [timeframe, activeService])

  useEffect(() => {
    getSummary()
      .then((response) => setSummary(response.breakdown))
      .catch((err: Error) => console.error('failed to load summary for the ticker', err))
  }, [])

  const comparedSummaries = periodSummaries.filter((row) => !HIDDEN_FROM_SWITCH.includes(row.service_type))
  const selectedPeriodRow = periodSummaries.find((row) => row.service_type === activeService)

  const total = summary?.find((row) => row.service_type === ALL_SERVICES)
  const services = summary?.filter((row) => row.service_type !== ALL_SERVICES) ?? []
  const punctuality = total ? punctualityPercent(total.on_time_count, total.delayed_count) : 0
  const worstService = services.reduce<ServiceStats | null>(
    (worst, row) => (!worst || row.avg_delay > worst.avg_delay ? row : worst),
    null,
  )

  return (
    <>
      {summary && (
        <Ticker
          totalTrips={total?.total_trips ?? 0}
          onTimePercent={punctuality}
          worstService={worstService ? { code: worstService.service_type, avgDelay: worstService.avg_delay } : null}
        />
      )}
      <div className="wrap">
        <Masthead />
        <div className="filters">
          <ServiceSwitch codes={switchCodes} selected={activeService} onSelect={selectService} />
          <PeriodSwitch selected={timeframe} onSelect={selectTimeframe} />
        </div>
        {dailyError && <p className="trends__placeholder">Falha ao carregar: {dailyError}</p>}
        {!dailyError && !dailyRows && <p className="trends__placeholder">A carregar…</p>}
        {dailyRows && (
          <>
            {selectedPeriodRow ? (
              <>
                <StatTiles stats={selectedPeriodRow} periodLabel={timeframe.label} />
                <TrendsSection rows={dailyRows} timeframe={timeframe} serviceType={activeService} />
              </>
            ) : (
              <p className="trends__placeholder">Sem dados para este período.</p>
            )}
            <div className="grid-2">
              <ServiceComparison
                summaries={comparedSummaries}
                selected={activeService}
                onSelect={selectService}
                periodLabel={timeframe.label}
              />
              <WorstTrips
                trips={worstTrips}
                error={worstTripsError}
                timeframe={timeframe}
                serviceType={activeService}
              />
            </div>
          </>
        )}
        <Footer />
      </div>
    </>
  )
}
