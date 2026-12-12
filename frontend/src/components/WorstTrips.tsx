import type { WorstTrip } from '../api/stats'
import { fmtPtInt, lateBandColor, serviceName, stationName } from '../lib/services'
import { formatShortDay, type Timeframe } from '../lib/trends'
import { ServiceBadge } from './ServiceBadge'

interface WorstTripsProps {
  trips: WorstTrip[] | null
  error: string | null
  timeframe: Timeframe
  serviceType: string
}

export function WorstTrips({ trips, error, timeframe, serviceType }: WorstTripsProps) {
  return (
    <section className="panel">
      <div className="panel__head">
        <div>
          <h2 className="panel__title">Piores viagens</h2>
          <p className="panel__subtitle">
            {serviceName(serviceType)} · últimos {timeframe.label}
          </p>
        </div>
      </div>
      {error && <p>Falha ao carregar: {error}</p>}
      {!error && !trips && <p>A carregar…</p>}
      {trips && trips.length === 0 && <p>Sem viagens atrasadas neste período.</p>}
      {trips && trips.length > 0 && (
        <div className="lb">
          {trips.map((trip, index) => {
            const rank = index + 1
            const color = lateBandColor(trip.delay_minutes)
            return (
              <div className="lb-row" key={trip.trip_id}>
                <span className="lb-row__rank">#{rank}</span>
                <span className="lb-row__name">
                  {stationName(trip.origin_station_name)} &rarr; {stationName(trip.destination_station_name)}
                  <small className="upper">
                    <ServiceBadge code={trip.service_type} /> {serviceName(trip.service_type)} · comboio{' '}
                    {trip.train_number} · {formatShortDay(trip.day)} · previsto {trip.scheduled_arrival}, chegou{' '}
                    {trip.actual_arrival}
                  </small>
                </span>
                <span className="lb-row__chip upper" style={{ color, border: `1px solid ${color}` }}>
                  +{fmtPtInt(trip.delay_minutes)} min
                </span>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
