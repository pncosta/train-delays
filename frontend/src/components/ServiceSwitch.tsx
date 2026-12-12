import { serviceColor, serviceName } from '../lib/services'
import { ServiceBadge } from './ServiceBadge'

interface ServiceSwitchProps {
  codes: string[]
  selected: string
  onSelect: (code: string) => void
}

export function ServiceSwitch({ codes, selected, onSelect }: ServiceSwitchProps) {
  return (
    <nav className="service-switch" aria-label="Filtrar por serviço">
      {codes.map((code) => {
        const isSelected = code === selected
        return (
          <button
            key={code}
            type="button"
            className="service-switch__option"
            aria-pressed={isSelected}
            style={{ '--chip-color': serviceColor(code) } as React.CSSProperties}
            onClick={() => onSelect(code)}
          >
            {serviceName(code)}
            <ServiceBadge code={code} />
          </button>
        )
      })}
    </nav>
  )
}
