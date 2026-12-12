import { TIMEFRAMES, type Timeframe } from '../lib/trends'

interface PeriodSwitchProps {
  selected: Timeframe
  onSelect: (timeframe: Timeframe) => void
}

export function PeriodSwitch({ selected, onSelect }: PeriodSwitchProps) {
  return (
    <div className="range-switch" role="group" aria-label="Período">
      {TIMEFRAMES.map((option) => (
        <button
          key={option.id}
          type="button"
          className="range-switch__option"
          aria-pressed={option.id === selected.id}
          onClick={() => onSelect(option)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
