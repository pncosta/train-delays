import type { ServiceStats } from '../api/stats'
import { ALL_SERVICES, fmtPt, fmtPtInt, serviceName } from '../lib/services'
import { OnTimeDonut } from './OnTimeDonut'

interface StatTilesProps {
  stats: ServiceStats
  periodLabel: string
}

export function StatTiles({ stats, periodLabel }: StatTilesProps) {
  const scope = stats.service_type === ALL_SERVICES ? 'todos os serviços' : serviceName(stats.service_type)

  return (
    <section className="stats">
      <div className="stat">
        <span className="stat__label upper">viagens · {periodLabel}</span>
        <span className="stat__value">{fmtPtInt(stats.total_trips)}</span>
        <span className="stat__sub">{scope}</span>
      </div>
      <div className="stat">
        <span className="stat__label upper">pontualidade</span>
        <OnTimeDonut onTime={stats.on_time_count} delayed={stats.delayed_count} />
        <span className="stat__sub">até 3 min de atraso (urbanos) ou 5 min (restantes)</span>
      </div>
      <div className="stat">
        <span className="stat__label upper">atraso médio</span>
        <span className="stat__value accent">
          {fmtPt(stats.avg_delay)} <small style={{ fontSize: 16 }}>min</small>
        </span>
        <span className="stat__sub">por viagem, {scope}</span>
      </div>
      <div className="stat">
        <span className="stat__label upper">cancelados</span>
        <span className="stat__value">{fmtPtInt(stats.cancelled_count)}</span>
        <span className="stat__sub">{scope}</span>
      </div>
    </section>
  )
}
