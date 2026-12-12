import type { ServiceStats } from '../api/stats'
import { ALL_SERVICES, fmtPt, fmtPtInt, punctualityPercent, serviceName } from '../lib/services'
import { ServiceBadge } from './ServiceBadge'

interface ServiceComparisonProps {
  // Includes the ALL_SERVICES row, shown last as the total.
  summaries: ServiceStats[]
  selected: string
  onSelect: (serviceType: string) => void
  periodLabel: string
}

export function ServiceComparison({ summaries, selected, onSelect, periodLabel }: ServiceComparisonProps) {
  const services = summaries
    .filter((row) => row.service_type !== ALL_SERVICES)
    .sort((a, b) => b.total_trips - a.total_trips)
  const total = summaries.find((row) => row.service_type === ALL_SERVICES)
  const rows = total ? [...services, total] : services

  return (
    <section className="panel">
      <div className="panel__head">
        <div>
          <h2 className="panel__title">Comparar serviços</h2>
          <p className="panel__subtitle">últimos {periodLabel} · clica num serviço para o ver</p>
        </div>
      </div>
      <table className="compare">
        <thead>
          <tr>
            <th>Serviço</th>
            <th>Viagens</th>
            <th>Pontualidade</th>
            <th>Atraso médio</th>
            <th>Cancelados</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const isSelected = row.service_type === selected
            return (
              <tr
                key={row.service_type}
                className={row.service_type === ALL_SERVICES ? 'compare__total' : undefined}
                data-selected={isSelected}
                onClick={() => onSelect(row.service_type)}
              >
                <td>
                  <button type="button" className="compare__service" aria-pressed={isSelected}>
                    <ServiceBadge code={row.service_type} /> {serviceName(row.service_type)}
                  </button>
                </td>
                <td>{fmtPtInt(row.total_trips)}</td>
                <td>{fmtPt(punctualityPercent(row.on_time_count, row.delayed_count))}%</td>
                <td>{fmtPt(row.avg_delay)} min</td>
                <td>{fmtPtInt(row.cancelled_count)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}
