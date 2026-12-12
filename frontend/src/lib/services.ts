// `service_type` is an unvalidated free-text column fed straight from CP's API, not
// a guaranteed enum — this covers the codes we've observed so far, with a fallback
// (see serviceName/serviceColor below) for anything new.
// `/summary` reports the all-services row under this code; the site-wide switch reuses it for "Todos".
export const ALL_SERVICES = 'TOTAL_SYSTEM'

export const SERVICE_META: Record<string, { name: string; color: string }> = {
  [ALL_SERVICES]: { name: 'Todos', color: 'var(--svc-all)' },
  AP: { name: 'Alfa Pendular', color: 'var(--svc-ap)' },
  E: { name: 'Especial', color: 'var(--svc-e)' },
  IC: { name: 'Intercidades', color: 'var(--svc-ic)' },
  IN: { name: 'Internacional', color: 'var(--svc-in)' },
  IR: { name: 'Inter-Regional', color: 'var(--svc-ir)' },
  R: { name: 'Regional', color: 'var(--svc-r)' },
  U: { name: 'Urbano', color: 'var(--svc-u)' },
}

export function serviceName(code: string): string {
  return SERVICE_META[code]?.name ?? code
}

export function serviceBadgeText(code: string): string {
  return code === ALL_SERVICES ? 'T' : code
}

export function serviceColor(code: string): string {
  return SERVICE_META[code]?.color ?? 'var(--ink-faint)'
}

export function fmtPt(value: number, decimals = 0): string {
  return value.toFixed(decimals).replace('.', ',')
}

export function fmtPtInt(value: number): string {
  return value.toLocaleString('pt-PT')
}

// Trips without a scheduled arrival and cancelled ones are left out.
export function punctualityPercent(onTime: number, delayed: number): number {
  const measured = onTime + delayed
  return measured > 0 ? (onTime / measured) * 100 : 0
}

const MISSING_STATION_NAME = '<em falta>'

export function stationName(name: string): string {
  return name || MISSING_STATION_NAME
}

// Same bands and colors as the "Por gravidade" chart.
export function lateBandColor(delayMinutes: number): string {
  if (delayMinutes > 30) {
    return 'var(--status-bad)'
  }
  if (delayMinutes > 10) {
    return 'var(--status-late)'
  }
  return 'var(--status-warn)'
}
