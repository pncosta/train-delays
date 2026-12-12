export interface ServiceStats {
  service_type: string
  total_trips: number
  avg_delay: number
  on_time_count: number
  delayed_count: number
  cancelled_count: number
}

export interface DashboardResponse {
  breakdown: ServiceStats[]
}


export async function getSummary(): Promise<DashboardResponse> {
  const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/stats/summary`)
  if (!response.ok) {
    throw new Error(`Server error: ${response.status}`)
  }
  const data = await response.json()
  if (!data) {
    throw new Error('Server returned an empty summary')
  }
  return data
}


export interface DailyStats {
  day: string
  service_type: string
  trips: number
  cancelled: number
  on_time: number
  delayed: number
  delay_sum: number
  delay_count: number
  late_up_to_10: number
  late_10_30: number
  late_over_30: number
  max_delay: number
}

export async function getDailyStats(from: string, to: string): Promise<DailyStats[]> {
  const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/stats/daily?from=${from}&to=${to}`)
  if (!response.ok) {
    throw new Error(`Server error: ${response.status}`)
  }
  const data = await response.json()
  return data ?? []
}

export interface WorstTrip {
  day: string
  service_type: string
  trip_id: string
  train_number: number
  origin_station: string
  origin_station_name: string
  destination_station: string
  destination_station_name: string
  scheduled_arrival: string
  actual_arrival: string
  delay_minutes: number
}

// An empty serviceType means all services.
export async function getWorstTrips(from: string, to: string, serviceType: string): Promise<WorstTrip[]> {
  const params = new URLSearchParams({ from, to })
  if (serviceType) {
    params.set('service_type', serviceType)
  }
  const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/stats/worst-trips?${params}`)
  if (!response.ok) {
    throw new Error(`Server error: ${response.status}`)
  }
  const data = await response.json()
  return data ?? []
}
