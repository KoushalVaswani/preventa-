
import axios from 'axios'

const OPEN_METEO_BASE_URL = 'https://api.open-meteo.com/v1'

const SOURCE = 'Open-Meteo forecast model'

const openMeteoApi = axios.create({
  baseURL: OPEN_METEO_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

openMeteoApi.interceptors.request.use(
  config => {
    console.info(
      '[PREVENTA WEATHER REQUEST]',
      config.method?.toUpperCase(),
      config.url,
      config.params
    )
    return config
  },
  error => {
    console.error('[PREVENTA REQUEST ERROR]', error)
    return Promise.reject(error)
  }
)

openMeteoApi.interceptors.response.use(
  response => {
    console.info(
      '[PREVENTA WEATHER RESPONSE]',
      {
        url: response.config.url,
        status: response.status,
        latitude: response.data?.latitude,
        longitude: response.data?.longitude,
        elevation: response.data?.elevation,
        timezone: response.data?.timezone,
      }
    )

    return response
  },
  error => {
    console.error(
      '[PREVENTA RESPONSE ERROR]',
      error.response?.data || error.message
    )

    return Promise.reject(error)
  }
)

// ======================================================
// TYPES
// ======================================================

export interface WeatherCurrent {
  temperature: number | null
  humidity: number | null
  apparentTemperature: number | null
  windSpeed: number | null
  windDirection: number | null
  windGust: number | null
  visibility: number | null
  condition: string
  weatherCode: number | null
  snowfall: number | null
  rain: number | null
  precipitation: number | null
  cloudCover: number | null
  lastUpdated: string
  observedAt: string
  dataSource: string
}

export interface HourlyWeather {
  time: string
  timestamp: string

  temperature: number | null
  snowfall: number | null
  rain: number | null
  precipitation: number | null

  windSpeed: number | null
  windDirection: number | null
  windGust: number | null

  humidity: number | null
  visibility: number | null
  cloudCover: number | null
  weatherCode: number | null

  // Identifies the timeline section.
  // Recent records are model-estimated past data.
  // Upcoming records are forecast values.
  period: 'recent' | 'upcoming'
}

export interface DailyWeather {
  day: string
  date: string
  maxTemp: number | null
  minTemp: number | null
  snowfall: number | null
  precipitation: number | null
  windSpeed: number | null
  condition: string
}

export interface WinterRiskFactors {
  temperature: number | null
  snowfall: number | null
  windSpeed: number | null
  visibility: number | null
  precipitation: number | null
  windGust: number | null
  cloudCover: number | null
}

interface RequestOptions {
  forecastDays?: number
  pastHours?: number
  forecastHours?: number
}

// ======================================================
// NUMBER HELPERS
// ======================================================

function numberOrNull(value: unknown): number | null {
  if (
    value === null ||
    value === undefined ||
    value === ''
  ) {
    return null
  }

  const parsed = Number(value)

  return Number.isFinite(parsed) ? parsed : null
}

function sumAvailable(
  values: Array<number | null>
): number | null {
  const valid = values.filter(
    (value): value is number => value !== null
  )

  if (!valid.length) return null

  return valid.reduce((sum, value) => sum + value, 0)
}

function minAvailable(
  values: Array<number | null>
): number | null {
  const valid = values.filter(
    (value): value is number => value !== null
  )

  return valid.length
    ? Math.min(...valid)
    : null
}

function maxAvailable(
  values: Array<number | null>
): number | null {
  const valid = values.filter(
    (value): value is number => value !== null
  )

  return valid.length
    ? Math.max(...valid)
    : null
}

function averageAvailable(
  values: Array<number | null>
): number | null {
  const valid = values.filter(
    (value): value is number => value !== null
  )

  if (!valid.length) return null

  return valid.reduce((sum, value) => sum + value, 0) /
    valid.length
}

// ======================================================
// DATE HELPERS
// ======================================================

function formatHour(value: string): string {
  if (!value) return '—'

  const match = value.match(/T(\d{2}:\d{2})/)

  return match?.[1] || value.slice(0, 5)
}

function formatDay(value: string): string {
  const date = new Date(`${value}T12:00:00`)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    timeZone: 'Asia/Kolkata',
  })
}

// Open-Meteo visibility is in metres.
// Convert to kilometres.
function toVisibilityKm(
  value: number | null
): number | null {
  return value === null ? null : value / 1000
}

// ======================================================
// WEATHER CODE
// ======================================================

function getWeatherCondition(
  code: number | null
): string {
  if (code === null) return 'Unavailable'

  const conditions: Record<number, string> = {
    0: 'Clear',
    1: 'Mainly Clear',
    2: 'Partly Cloudy',
    3: 'Overcast',

    45: 'Fog',
    48: 'Depositing Fog',

    51: 'Light Drizzle',
    53: 'Moderate Drizzle',
    55: 'Dense Drizzle',
    56: 'Freezing Drizzle',
    57: 'Dense Freezing Drizzle',

    61: 'Slight Rain',
    63: 'Moderate Rain',
    65: 'Heavy Rain',

    66: 'Freezing Rain',
    67: 'Heavy Freezing Rain',

    71: 'Slight Snow',
    73: 'Moderate Snow',
    75: 'Heavy Snow',
    77: 'Snow Grains',

    80: 'Slight Rain Showers',
    81: 'Moderate Rain Showers',
    82: 'Violent Rain Showers',

    85: 'Slight Snow Showers',
    86: 'Heavy Snow Showers',

    95: 'Thunderstorm',
    96: 'Thunderstorm with Hail',
    99: 'Thunderstorm with Heavy Hail',
  }

  return conditions[code] || 'Unknown'
}

// ======================================================
// COORDINATE VALIDATION
// ======================================================

function validateCoordinates(
  latitude: number,
  longitude: number
) {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    throw new Error('Invalid weather location coordinates.')
  }
}

// ======================================================
// FIND CURRENT HOURLY INDEX
// ======================================================

function findNearestHour(
  times: string[],
  currentTime: string
): number {
  if (!times.length) return 0

  const exactIndex = times.indexOf(currentTime)

  if (exactIndex >= 0) return exactIndex

  const target = new Date(currentTime).getTime()

  if (!Number.isFinite(target)) return 0

  let nearestIndex = 0
  let nearestDifference = Infinity

  times.forEach((time, index) => {
    const value = new Date(time).getTime()

    if (!Number.isFinite(value)) return

    const difference = Math.abs(value - target)

    if (difference < nearestDifference) {
      nearestDifference = difference
      nearestIndex = index
    }
  })

  return nearestIndex
}

// ======================================================
// FETCH WEATHER DATA
// ======================================================

async function fetchWeatherResponse(
  latitude: number,
  longitude: number,
  options: RequestOptions = {}
) {
  validateCoordinates(latitude, longitude)

  const params: Record<string, string | number> = {
    latitude,
    longitude,

    current: [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'weather_code',
      'wind_speed_10m',
      'wind_direction_10m',
      'wind_gusts_10m',
      'precipitation',
      'rain',
      'snowfall',
      'cloud_cover',
    ].join(','),

    hourly: [
      'temperature_2m',
      'relative_humidity_2m',
      'weather_code',
      'wind_speed_10m',
      'wind_direction_10m',
      'wind_gusts_10m',
      'precipitation',
      'rain',
      'snowfall',
      'visibility',
      'cloud_cover',
    ].join(','),

    daily: [
      'temperature_2m_max',
      'temperature_2m_min',
      'snowfall_sum',
      'precipitation_sum',
      'weather_code',
      'wind_speed_10m_max',
    ].join(','),

    timezone: 'Asia/Kolkata',
    wind_speed_unit: 'kmh',
    precipitation_unit: 'mm',
    temperature_unit: 'celsius',
  }

  if (options.forecastDays !== undefined) {
    params.forecast_days = options.forecastDays
  }

  if (options.pastHours !== undefined) {
    params.past_hours = options.pastHours
  }

  if (options.forecastHours !== undefined) {
    params.forecast_hours = options.forecastHours
  }

  const response = await openMeteoApi.get('/forecast', {
    params,
  })

  if (
    !response.data?.current ||
    !response.data?.hourly
  ) {
    throw new Error(
      'Weather provider returned incomplete data.'
    )
  }

  return response.data
}

// ======================================================
// HOURLY NORMALIZATION
// ======================================================

function buildHourlyRecords(
  hourly: any,
  currentIndex: number,
  startIndex = 0,
  count = 48
): HourlyWeather[] {
  const times: string[] = hourly?.time || []

  return times
    .slice(startIndex, startIndex + count)
    .map((timestamp, offset) => {
      const index = startIndex + offset

      return {
        timestamp,

        time: formatHour(timestamp),

        temperature: numberOrNull(
          hourly.temperature_2m?.[index]
        ),

        snowfall: numberOrNull(
          hourly.snowfall?.[index]
        ),

        rain: numberOrNull(
          hourly.rain?.[index]
        ),

        precipitation: numberOrNull(
          hourly.precipitation?.[index]
        ),

        windSpeed: numberOrNull(
          hourly.wind_speed_10m?.[index]
        ),

        windDirection: numberOrNull(
          hourly.wind_direction_10m?.[index]
        ),

        windGust: numberOrNull(
          hourly.wind_gusts_10m?.[index]
        ),

        humidity: numberOrNull(
          hourly.relative_humidity_2m?.[index]
        ),

        visibility: toVisibilityKm(
          numberOrNull(hourly.visibility?.[index])
        ),

        cloudCover: numberOrNull(
          hourly.cloud_cover?.[index]
        ),

        weatherCode: numberOrNull(
          hourly.weather_code?.[index]
        ),

        period:
          index < currentIndex
            ? 'recent'
            : 'upcoming',
      }
    })
}

// ======================================================
// CURRENT WEATHER NORMALIZATION
// ======================================================

function normalizeCurrentWeather(
  response: any
): WeatherCurrent {
  const current = response.current
  const hourly = response.hourly

  const currentIndex = findNearestHour(
    hourly.time || [],
    current.time
  )

  const code = numberOrNull(current.weather_code)

  return {
    temperature: numberOrNull(
      current.temperature_2m
    ),

    humidity: numberOrNull(
      current.relative_humidity_2m
    ),

    apparentTemperature: numberOrNull(
      current.apparent_temperature
    ),

    windSpeed: numberOrNull(
      current.wind_speed_10m
    ),

    windDirection: numberOrNull(
      current.wind_direction_10m
    ),

    windGust: numberOrNull(
      current.wind_gusts_10m
    ),

    visibility: toVisibilityKm(
      numberOrNull(
        hourly.visibility?.[currentIndex]
      )
    ),

    condition: getWeatherCondition(code),

    weatherCode: code,

    snowfall: numberOrNull(
      current.snowfall
    ),

    rain: numberOrNull(
      current.rain
    ),

    precipitation: numberOrNull(
      current.precipitation
    ),

    cloudCover: numberOrNull(
      current.cloud_cover
    ),

    // This is retrieval time, not model publication time.
    lastUpdated: new Date().toISOString(),

    // Provider-valid timestamp.
    observedAt: String(current.time || ''),

    dataSource: SOURCE,
  }
}

// ======================================================
// API
// ======================================================

export const weatherAPI = {

  // ----------------------------------------------------
  // CURRENT WEATHER
  // ----------------------------------------------------

  getCurrentWeather: async (
    latitude: number,
    longitude: number
  ) => {
    const response = await fetchWeatherResponse(
      latitude,
      longitude,
      { forecastDays: 3 }
    )

    return {
      data: normalizeCurrentWeather(response),
      fromCache: false,
    }
  },

  // ----------------------------------------------------
  // 24 HOURS PAST + 24 HOURS UPCOMING
  // ----------------------------------------------------

  getHourlyForecast: async (
    latitude: number,
    longitude: number
  ) => {
    const response = await fetchWeatherResponse(
      latitude,
      longitude,
      {
        pastHours: 24,
        forecastHours: 24,
      }
    )

    const currentIndex = findNearestHour(
      response.hourly.time || [],
      response.current.time
    )

    const hourlyRecords = buildHourlyRecords(
      response.hourly,
      currentIndex,
      0,
      48
    )

    return {
      data: {
        hourly: hourlyRecords,

        lastUpdated: new Date().toISOString(),

        providerTime: String(
          response.current.time || ''
        ),

        providerCoordinates: {
          latitude: response.latitude,
          longitude: response.longitude,
          elevation: response.elevation,
        },

        dataSource: SOURCE,
      },

      fromCache: false,
    }
  },

  // ----------------------------------------------------
  // DAILY FORECAST
  // ----------------------------------------------------

  getDailyForecast: async (
    latitude: number,
    longitude: number
  ) => {
    const response = await fetchWeatherResponse(
      latitude,
      longitude,
      { forecastDays: 7 }
    )

    const daily = response.daily

    if (!daily?.time) {
      throw new Error('Daily forecast unavailable.')
    }

    const records: DailyWeather[] = daily.time.map(
      (date: string, index: number) => ({
        day: formatDay(date),
        date,

        maxTemp: numberOrNull(
          daily.temperature_2m_max?.[index]
        ),

        minTemp: numberOrNull(
          daily.temperature_2m_min?.[index]
        ),

        snowfall: numberOrNull(
          daily.snowfall_sum?.[index]
        ),

        precipitation: numberOrNull(
          daily.precipitation_sum?.[index]
        ),

        windSpeed: numberOrNull(
          daily.wind_speed_10m_max?.[index]
        ),

        condition: getWeatherCondition(
          numberOrNull(daily.weather_code?.[index])
        ),
      })
    )

    return {
      data: {
        daily: records,
        lastUpdated: new Date().toISOString(),
        dataSource: SOURCE,
      },
      fromCache: false,
    }
  },

  // ----------------------------------------------------
  // SNOWFALL FORECAST
  // ----------------------------------------------------

  getSnowfallForecast: async (
    latitude: number,
    longitude: number
  ) => {
    const response = await openMeteoApi.get('/forecast', {
      params: {
        latitude,
        longitude,
        hourly: 'snowfall',
        timezone: 'Asia/Kolkata',
        forecast_days: 7,
      },
    })

    const snowfall = (
      response.data?.hourly?.snowfall || []
    ).map(numberOrNull) as Array<number | null>

    const next24h = sumAvailable(
      snowfall.slice(0, 24)
    )

    const next7d = sumAvailable(
      snowfall.slice(0, 168)
    )

    return {
      data: {
        forecast: {
          next24h: next24h === null
            ? 'Unavailable'
            : `${next24h.toFixed(1)} cm expected`,

          next7d: next7d === null
            ? 'Unavailable'
            : `${next7d.toFixed(1)} cm expected`,
        },

        lastUpdated: new Date().toISOString(),
        dataSource: SOURCE,
      },
      fromCache: false,
    }
  },

  // ----------------------------------------------------
  // NEXT 24 HOURS - RISK ASSESSMENT
  // ----------------------------------------------------

  getRiskWeatherData: async (
    latitude: number,
    longitude: number
  ) => {
    const response = await fetchWeatherResponse(
      latitude,
      longitude,
      {
        forecastHours: 24,
      }
    )

    const current = response.current
    const hourly = response.hourly

    const currentIndex = findNearestHour(
      hourly.time || [],
      current.time
    )

    const records = buildHourlyRecords(
      hourly,
      currentIndex,
      currentIndex,
      24
    )

    if (!records.length) {
      throw new Error(
        'No forecast records were returned for risk assessment.'
      )
    }

    const factors: WinterRiskFactors = {
      temperature: minAvailable(
        records.map(item => item.temperature)
      ),

      snowfall: sumAvailable(
        records.map(item => item.snowfall)
      ),

      windSpeed: maxAvailable(
        records.map(item => item.windSpeed)
      ),

      visibility: minAvailable(
        records.map(item => item.visibility)
      ),

      precipitation: sumAvailable(
        records.map(item => item.precipitation)
      ),

      windGust: maxAvailable(
        records.map(item => item.windGust)
      ),

      cloudCover: averageAvailable(
        records.map(item => item.cloudCover)
      ),
    }

    const retrievedAt = new Date().toISOString()

    return {
      data: {
        current: normalizeCurrentWeather(response),

        factors,

        hourly: records,

        forecastValidAt: String(
          records[0]?.timestamp ||
          current.time ||
          ''
        ),

        retrievedAt,

        forecastPeriod: 'Next 24 hours',

        dataSource: SOURCE,

        providerCoordinates: {
          latitude: response.latitude,
          longitude: response.longitude,
          elevation: response.elevation,
        },
      },

      fromCache: false,
    }
  },
}

export default openMeteoApi


// ======================================================
// PREVENTA FASTAPI BACKEND - RENDER
// ======================================================

export type WeatherData = WeatherCurrent & {
  pressure?: number
  isDay?: boolean
  sunrise?: string
  sunset?: string
  windGusts?: number | null
  minTemperature?: number | null
  maxTemperature?: number | null
  maxWindSpeed?: number | null
  dominantWindDirection?: string
  dailyForecast?: DailyWeather[]
  hourlyForecast?: HourlyWeather[]
}

export type HourlyForecast = HourlyWeather
export type DailyForecast = DailyWeather

const BACKEND_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  'https://preventa-backend.onrender.com'
).replace(/\/$/, '')

const backendApi = axios.create({
  baseURL: BACKEND_BASE_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Backend error logging
backendApi.interceptors.response.use(
  response => response,
  error => {
    console.error(
      '[PREVENTA BACKEND ERROR]',
      error.response?.data || error.message
    )
    return Promise.reject(error)
  }
)

// ======================================================
// RISK API
// ======================================================

export const riskAPI = {
  getRiskAssessment: (lat: number, lon: number, radius = 10) =>
    backendApi.get('/risk/assess', {
      params: { lat, lon, radius },
    }),

  getRiskZones: () =>
    backendApi.get('/risk/zones'),

  getRiskHistory: (lat: number, lon: number) =>
    backendApi.get('/risk/history', {
      params: { lat, lon },
    }),
}

// ======================================================
// EMERGENCY CAMPS API
// ======================================================

export const campsAPI = {
  getCamps: (lat: number, lon: number, radius = 20) =>
    backendApi.get('/camps/nearby', {
      params: { lat, lon, radius },
    }),

  getCampById: (id: string) =>
    backendApi.get(`/camps/${encodeURIComponent(id)}`),

  getCampsByType: (type: string) =>
    backendApi.get(`/camps/type/${encodeURIComponent(type)}`),
}

// ======================================================
// ROAD CLEARANCE API
// ======================================================

export const roadsAPI = {
  getRoadConditions: (lat: number, lon: number, radius = 15) =>
    backendApi.get('/roads/conditions', {
      params: { lat, lon, radius },
    }),

  getRoadById: (id: string) =>
    backendApi.get(`/roads/${encodeURIComponent(id)}`),

  createClearanceTask: (
    roadId: string,
    taskId: string,
    teamId: string,
    priority: string
  ) =>
    backendApi.post(
      `/roads/${encodeURIComponent(roadId)}/tasks`,
      null,
      {
        params: {
          task_id: taskId,
          team_id: teamId,
          priority,
        },
      }
    ),

  updateTaskStatus: (taskId: string, status: string) =>
    backendApi.put(
      `/tasks/${encodeURIComponent(taskId)}/status`,
      null,
      {
        params: { status },
      }
    ),

  getClearanceTasks: () =>
    backendApi.get('/roads/tasks'),
}

// ======================================================
// EMERGENCY SERVICES API
// ======================================================

export const servicesAPI = {
  getEmergencyServices: (
    lat: number,
    lon: number,
    type?: string
  ) =>
    backendApi.get('/services', {
      params: { lat, lon, ...(type ? { type } : {}) },
    }),

  getServiceById: (id: string) =>
    backendApi.get(`/services/${encodeURIComponent(id)}`),
}

// ======================================================
// ADDITIONAL BACKEND ENDPOINTS
// ======================================================

export const backendAPI = {
  health: () => backendApi.get('/health'),

  getLocations: () =>
    backendApi.get('/india/locations'),

  getStateLocations: (state: string) =>
    backendApi.get(`/india/state/${encodeURIComponent(state)}`),

  getEmergencyContacts: () =>
    backendApi.get('/india/emergency-contacts'),

  getBoundaries: () =>
    backendApi.get('/map/boundaries'),

  getRoadNetwork: () =>
    backendApi.get('/map/roads'),

  getWeatherLayers: (lat: number, lon: number) =>
    backendApi.get('/map/weather', {
      params: { lat, lon },
    }),
}
