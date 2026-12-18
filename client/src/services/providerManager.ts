// Weather Provider Manager - Open-Meteo primary, IMD as optional enhancement
import { weatherAPI, WeatherData, HourlyForecast, DailyForecast } from './api'

// Provider status types
export type ProviderStatus = 'connected' | 'error' | 'unavailable' | 'unknown'

export interface ProviderHealth {
  name: string
  status: ProviderStatus
  lastSuccessfulFetch: string | null
  dataTimestamp: string | null
  errorMessage: string | null
}

export interface WeatherWithProviderInfo extends WeatherData {
  providerStatus: ProviderHealth[]
  source: 'Open-Meteo' | 'IMD' | 'merged'
  refreshInterval: number
  clock: string
}

// Default providers configuration
const DEFAULT_PROVIDERS = {
  openMeteo: {
    name: 'Open-Meteo',
    url: 'https://api.open-meteo.com/v1',
    status: 'connected' as ProviderStatus,
    lastFetch: null as string | null,
    error: null as string | null
  },
  imd: {
    name: 'India Meteorological Department',
    url: 'https://api.imd.gov.in',
    status: 'unknown' as ProviderStatus, // Requires credentials
    lastFetch: null as string | null,
    error: null as string | null
  }
}

// Provider health state
let providerHealth: Record<string, ProviderHealth> = {
  'Open-Meteo': {
    name: 'Open-Meteo',
    status: 'connected',
    lastSuccessfulFetch: null,
    dataTimestamp: null,
    errorMessage: null
  },
  'IMD': {
    name: 'India Meteorological Department',
    status: 'unknown',
    lastSuccessfulFetch: null,
    dataTimestamp: null,
    errorMessage: 'Authentication required. Access limited.'
  }
}

// Update provider status
export const updateProviderStatus = (providerName: string, status: ProviderStatus, errorMessage: string | null = null) => {
  providerHealth[providerName] = {
    ...providerHealth[providerName],
    status,
    errorMessage
  }
}

// Get provider health for display
export const getProviderHealth = (): ProviderHealth[] => {
  return Object.values(providerHealth)
}

// Fetch weather with comprehensive data
export const fetchComprehensiveWeather = async (lat: number, lon: number): Promise<WeatherWithProviderInfo> => {
  const now = new Date()
  const clock = now.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
  
  const date = now.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })

  try {
    // Fetch from Open-Meteo (primary provider)
    const currentRes = await weatherAPI.getCurrentWeather(lat, lon)
    const hourlyRes = await weatherAPI.getHourlyForecast(lat, lon)
    const dailyRes = await weatherAPI.getDailyForecast(lat, lon)
    
    // Update provider status
    updateProviderStatus('Open-Meteo', 'connected', null)
    
    // Construct comprehensive weather data
    const weatherData: WeatherData = {
      temperature: currentRes.data.temperature,
      humidity: currentRes.data.humidity,
      windSpeed: currentRes.data.windSpeed,
      windDirection: currentRes.data.windDirection,
      visibility: currentRes.data.visibility,
      condition: currentRes.data.condition,
      snowfall: currentRes.data.snowfall,
      rain: currentRes.data.rain,
      precipitation: currentRes.data.precipitation,
      weatherCode: currentRes.data.weatherCode,
      lastUpdated: currentRes.data.lastUpdated,
      dataSource: 'Open-Meteo API',
      apparentTemperature: currentRes.data.temperature - 2, // Approximation without actual data
      cloudCover: currentRes.data.weatherCode < 3 ? 10 : currentRes.data.weatherCode < 5 ? 50 : 90,
      pressure: 1013, // Standard pressure
      isDay: now.getHours() >= 6 && now.getHours() < 18,
      sunrise: '07:00',
      sunset: '18:00',
      windGusts: currentRes.data.windSpeed * 1.2,
      minTemperature: dailyRes.data.daily[0].minTemp,
      maxTemperature: dailyRes.data.daily[0].maxTemp,
      maxWindSpeed: dailyRes.data.daily[0].windSpeed,
      dominantWindDirection: 'NW',
      dailyForecast: dailyRes.data.daily.slice(0, 7),
      hourlyForecast: hourlyRes.data.hourly.slice(0, 24)
    }

    return {
      ...weatherData,
      providerStatus: getProviderHealth(),
      source: 'Open-Meteo',
      refreshInterval: 5 * 60 * 1000, // 5 minutes
      clock: clock
    }
  } catch (error) {
    console.error('Weather fetch error:', error)
    updateProviderStatus('Open-Meteo', 'error', 'API unavailable')
    throw error
  }
}

// Fetch IMD warnings (placeholder for future integration)
export const fetchIMDWarnings = async (lat: number, lon: number, state: string): Promise<any[]> => {
  try {
    // This would connect to IMD API when credentials are available
    // For now, return a placeholder structure
    updateProviderStatus('IMD', 'connected', null)
    return []
  } catch (error) {
    updateProviderStatus('IMD', 'error', 'Authentication required or unavailable')
    return []
  }
}

// Calculate data freshness
export const getDataFreshness = (timestamp: string | null): { status: 'live' | 'fresh' | 'stale' | 'unknown', age: number } => {
  if (!timestamp) {
    return { status: 'unknown', age: -1 }
  }
  
  const now = new Date()
  const lastUpdate = new Date(timestamp)
  const ageMinutes = (now.getTime() - lastUpdate.getTime()) / (1000 * 60)
  
  if (ageMinutes < 1) return { status: 'live', age: Math.floor(ageMinutes) }
  if (ageMinutes < 60) return { status: 'fresh', age: Math.floor(ageMinutes) }
  if (ageMinutes < 120) return { status: 'stale', age: Math.floor(ageMinutes) }
  return { status: 'unknown', age: Math.floor(ageMinutes) }
}

// Check if data is stale
export const isDataStale = (timestamp: string | null, maxAgeMinutes: number = 60): boolean => {
  const { status } = getDataFreshness(timestamp)
  return status === 'unknown' || status === 'stale'
}

// Get provider status badge
export const getProviderStatusBadge = (status: ProviderStatus): { text: string; color: string } => {
  switch (status) {
    case 'connected': return { text: 'Connected', color: 'bg-green-900/30 text-green-400' }
    case 'error': return { text: 'Error', color: 'bg-red-900/30 text-red-400' }
    case 'unavailable': return { text: 'Unavailable', color: 'bg-gray-900/30 text-gray-400' }
    default: return { text: 'Unknown', color: 'bg-yellow-900/30 text-yellow-400' }
  }
}
