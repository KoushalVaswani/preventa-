
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'

import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

import {
  AlertTriangle,
  Building2,
  Zap,
  Cloud,
  CloudRain,
  CloudSnow,
  Wind,
  Droplets,
  Eye,
  RefreshCw,
  Clock,
  MapPin,
  ShieldAlert,
  Activity,
  Info,
  Snowflake,
  Sun,
  CloudSun,
  Gauge,
  ArrowUpRight,
  ArrowDownRight,
  ExternalLink,
  Database,
  Waves,
} from 'lucide-react'

import { useLocation } from '../contexts/LocationContext'
import { weatherAPI } from '../services/api'

// ======================================================
// TYPES
// ======================================================

interface CurrentWeather {
  temperature: number
  windSpeed: number | null
  windDirection: number | null
  humidity: number | null
  visibilityKm: number | null
  condition: string
  weatherCode: number | null
  snowfall: number | null
  source: string
  observedAt: string
}

interface HourlyForecastPoint {
  timestamp: string
  time: string
  temperature: number | null
  snowfall: number | null
  windSpeed: number | null
}

interface WeatherState {
  loading: boolean
  error: string | null
}

// ======================================================
// THEME
// ======================================================

const THEME = {
  // Premium Midnight Navy + Electric Teal
  background: '#071321',
  backgroundSecondary: '#0A1726',
  surface: '#14263A',
  surfaceLight: '#102337',
  border: '#263B50',
  text: '#EDF4FC',
  secondary: '#B7C6D7',
  muted: '#91A5BA',
  teal: '#43D6C1',
  cyan: '#64E2D0',
  blue: '#76B9F2',
  amber: '#F0C36D',
  orange: '#F29B72',
  red: '#FF858B',
  green: '#55D6A2',
}

// ======================================================
// STORM WEATHER BACKGROUND
// Entirely CSS-generated.
// Decorative only; does not represent real weather.
// ======================================================

const StormBackground: React.FC = () => null

// ======================================================
// WEATHER CONDITION HELPERS
// ======================================================

function describeWeatherCode(code: number | null): string {
  if (code === null) return 'Weather conditions'

  if (code === 0) return 'Clear Sky'
  if (code === 1) return 'Mainly Clear'
  if (code === 2) return 'Partly Cloudy'
  if (code === 3) return 'Overcast'

  if ([45, 48].includes(code)) return 'Foggy Conditions'

  if ([51, 53, 55, 56, 57].includes(code)) {
    return 'Drizzle'
  }

  if ([61, 63, 65].includes(code)) {
    return 'Rain'
  }

  if ([66, 67].includes(code)) {
    return 'Freezing Rain'
  }

  if ([71, 73, 75, 77].includes(code)) {
    return 'Snowfall'
  }

  if ([80, 81, 82].includes(code)) {
    return 'Rain Showers'
  }

  if ([85, 86].includes(code)) {
    return 'Snow Showers'
  }

  if ([95, 96, 99].includes(code)) {
    return 'Thunderstorm'
  }

  return 'Weather Conditions'
}

function weatherIcon(code: number | null) {
  if (code === null) return Cloud

  if ([0, 1].includes(code)) return Sun

  if (code === 2) return CloudSun

  if ([3, 45, 48].includes(code)) return Cloud

  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return CloudSnow
  }

  if ([95, 96, 99].includes(code)) return CloudRain

  return CloudRain
}

// ======================================================
// DATA HELPERS
// ======================================================

function firstValue(...values: unknown[]): unknown {
  return values.find(
    value => value !== null &&
      value !== undefined &&
      value !== ''
  )
}

function toNumber(value: unknown): number | null {
  if (
    value === null ||
    value === undefined ||
    value === ''
  ) {
    return null
  }

  const result = Number(value)

  return Number.isFinite(result) ? result : null
}

function formatHour(value: string): string {
  if (!value) return '—'

  // Open-Meteo commonly returns local timestamps
  // in YYYY-MM-DDTHH:mm format.
  const match = value.match(/T(\d{2}:\d{2})/)

  if (match) return match[1]

  return value.length >= 5 ? value.slice(0, 5) : value
}

function formatTime(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return value || '—'

  return date.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

// ======================================================
// NORMALIZE CURRENT WEATHER
// ======================================================

function normalizeCurrentWeather(response: any): CurrentWeather {
  const root = response?.data ?? response

  const current =
    root?.current ??
    root?.current_weather ??
    root?.data?.current ??
    root

  const temperature = toNumber(
    firstValue(
      current?.temperature_2m,
      current?.temperature,
      current?.temp,
      root?.temperature
    )
  )

  if (temperature === null) {
    throw new Error(
      'The current weather response did not contain a valid temperature.'
    )
  }

  const windSpeed = toNumber(
    firstValue(
      current?.wind_speed_10m,
      current?.windSpeed,
      current?.wind_speed,
      root?.windSpeed
    )
  )

  const windDirection = toNumber(
    firstValue(
      current?.wind_direction_10m,
      current?.windDirection,
      current?.wind_direction
    )
  )

  const humidity = toNumber(
    firstValue(
      current?.relative_humidity_2m,
      current?.humidity,
      root?.humidity
    )
  )

  const rawVisibility = toNumber(
    firstValue(
      current?.visibility,
      root?.visibility
    )
  )

  const visibilityKm =
    rawVisibility === null
      ? null
      : rawVisibility > 1000
        ? rawVisibility / 1000
        : rawVisibility

  const weatherCode = toNumber(
    firstValue(
      current?.weather_code,
      current?.weathercode,
      root?.weathercode
    )
  )

  const condition = String(
    firstValue(
      current?.condition,
      root?.condition
    ) ??
    describeWeatherCode(weatherCode)
  )

  const snowfall = toNumber(
    firstValue(
      current?.snowfall,
      current?.snowfall_cm,
      root?.snowfall
    )
  )

  const observedAt = String(
    firstValue(
      current?.time,
      current?.lastUpdated,
      root?.lastUpdated
    ) ?? new Date().toISOString()
  )

  return {
    temperature,
    windSpeed,
    windDirection,
    humidity,
    visibilityKm,
    condition,
    weatherCode,
    snowfall,
    source: String(
      firstValue(root?.dataSource, root?.source) ??
      'Open-Meteo API'
    ),
    observedAt,
  }
}

// ======================================================
// NORMALIZE HOURLY FORECAST
// ======================================================

function normalizeHourlyForecast(
  response: any
): HourlyForecastPoint[] {
  const root = response?.data ?? response

  const hourly =
    root?.hourly ??
    root?.data?.hourly ??
    root?.forecast?.hourly ??
    root

  let result: HourlyForecastPoint[] = []

  // Array-based response
  if (Array.isArray(hourly)) {
    result = hourly.map((item: any) => {
      const timestamp = String(
        firstValue(
          item?.time,
          item?.datetime,
          item?.timestamp,
          item?.date
        ) ?? ''
      )

      return {
        timestamp,
        time: formatHour(timestamp),

        temperature: toNumber(
          firstValue(
            item?.temperature,
            item?.temperature_2m,
            item?.temp
          )
        ),

        snowfall: toNumber(
          firstValue(
            item?.snowfall,
            item?.snowfall_cm,
            item?.snow
          )
        ),

        windSpeed: toNumber(
          firstValue(
            item?.windSpeed,
            item?.wind_speed_10m,
            item?.wind_speed
          )
        ),
      }
    })
  }

  // Open-Meteo column-based hourly response
  else if (hourly && Array.isArray(hourly.time)) {
    result = hourly.time.map(
      (timestamp: string, index: number) => ({
        timestamp,
        time: formatHour(timestamp),

        temperature: toNumber(
          hourly.temperature_2m?.[index] ??
          hourly.temperature?.[index]
        ),

        snowfall: toNumber(
          hourly.snowfall?.[index]
        ),

        windSpeed: toNumber(
          hourly.wind_speed_10m?.[index] ??
          hourly.windSpeed?.[index] ??
          hourly.wind_speed?.[index]
        ),
      })
    )
  }

  result = result.filter(item =>
    item.timestamp &&
    (
      item.temperature !== null ||
      item.snowfall !== null ||
      item.windSpeed !== null
    )
  )

  // Preserve the API's original chronological order.
  result.sort((a, b) =>
    a.timestamp.localeCompare(b.timestamp)
  )

  return result.slice(0, 24)
}

// ======================================================
// REUSABLE GLASS PANEL
// ======================================================

const GlassPanel: React.FC<{
  children: React.ReactNode
  className?: string
}> = ({ children, className = '' }) => (
  <section
    className={`
      relative min-w-0 overflow-hidden
      rounded-2xl border p-5
      shadow-[0_12px_40px_rgba(0,0,0,0.17)]
      ${className}
    `}
    style={{
      background: THEME.surface,
      borderColor: THEME.border,
      backdropFilter: 'blur(18px)',
      WebkitBackdropFilter: 'blur(18px)',
    }}
  >
    {children}
  </section>
)

// ======================================================
// SMALL WEATHER METRIC
// ======================================================

const WeatherMetric: React.FC<{
  icon: React.ReactNode
  label: string
  value: string
  detail?: string
  color?: string
}> = ({
  icon,
  label,
  value,
  detail,
  color = THEME.teal,
}) => (
  <div
    className="rounded-xl border p-4 transition-all duration-200 hover:-translate-y-0.5"
    style={{
      background: '#102337',
      borderColor: 'rgba(67,214,193,0.12)',
    }}
  >
    <div className="flex items-center gap-2">
      <span style={{ color }}>{icon}</span>

      <span className="text-xs font-medium" style={{ color: THEME.secondary }}>
        {label}
      </span>
    </div>

    <p className="mt-3 text-xl font-bold tracking-tight text-[#EDF4FC]">
      {value}
    </p>

    {detail && (
      <p className="mt-1 text-[10px]" style={{ color: THEME.muted }}>
        {detail}
      </p>
    )}
  </div>
)

// ======================================================
// FORECAST MINI CHART
// Each variable uses its own independent scale.
// ======================================================

const ForecastMiniChart: React.FC<{
  title: string
  subtitle: string
  color: string
  dataKey: 'temperature' | 'windSpeed' | 'snowfall'
  data: HourlyForecastPoint[]
  unit: string
}> = ({
  title,
  subtitle,
  color,
  dataKey,
  data,
  unit,
}) => {
  const validCount = data.filter(
    item => item[dataKey] !== null
  ).length

  const chartData = data.map(item => ({
    time: item.time,
    value: item[dataKey],
  }))

  return (
    <div
      className="min-w-0 rounded-xl border p-4"
      style={{
        background: '#102337',
        borderColor: 'rgba(67,214,193,0.12)',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#EDF4FC]">
            {title}
          </h3>

          <p className="mt-1 text-[10px]" style={{ color: THEME.muted }}>
            {subtitle}
          </p>
        </div>

        <span
          className="mt-1 h-2.5 w-2.5 rounded-full"
          style={{
            background: color,
            boxShadow: `0 0 12px ${color}`,
          }}
        />
      </div>

      <div className="mt-3 h-[135px]">
        {validCount > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 8, right: 8, left: -28, bottom: 0 }}
            >
              <CartesianGrid
                stroke="rgba(224,241,232,0.09)"
                vertical={false}
                strokeDasharray="3 4"
              />

              <XAxis
                dataKey="time"
                tick={{
                  fill: '#91A5BA',
                  fontSize: 9,
                }}
                axisLine={false}
                tickLine={false}
                interval={Math.max(1, Math.floor(data.length / 5))}
              />

              <YAxis
                tick={{
                  fill: '#91A5BA',
                  fontSize: 9,
                }}
                axisLine={false}
                tickLine={false}
                domain={['auto', 'auto']}
                width={35}
              />

              <Tooltip
                contentStyle={{
                  background: '#14263A',
                  border: '1px solid #263B50',
                  borderRadius: 10,
                  color: '#EDF4FC',
                }}
                formatter={(value: any) => [
                  value === null || value === undefined
                    ? 'Unavailable'
                    : `${Number(value).toFixed(1)} ${unit}`,
                  title,
                ]}
              />

              <Line
                type="monotone"
                dataKey="value"
                name={title}
                stroke={color}
                strokeWidth={2.5}
                dot={false}
                activeDot={{
                  r: 5,
                  fill: color,
                  stroke: '#14263A',
                  strokeWidth: 1.5,
                }}
                connectNulls={false}
                isAnimationActive
                animationDuration={700}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center">
            <p className="text-xs" style={{ color: THEME.muted }}>
              No forecast values available
            </p>
          </div>
        )}
      </div>

      <p className="mt-2 text-[10px]" style={{ color: THEME.muted }}>
        {validCount} available hourly values
      </p>
    </div>
  )
}

// ======================================================
// MAIN DASHBOARD
// ======================================================

const Dashboard: React.FC = () => {
  const { location } = useLocation()

  const [weatherData, setWeatherData] =
    useState<CurrentWeather | null>(null)

  const [hourlyForecast, setHourlyForecast] =
    useState<HourlyForecastPoint[]>([])

  const [loading, setLoading] = useState(true)
  const [forecastLoading, setForecastLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const [weatherError, setWeatherError] =
    useState<string | null>(null)

  const [forecastError, setForecastError] =
    useState<string | null>(null)

  const [lastRetrieved, setLastRetrieved] =
    useState<string | null>(null)

  const [forecastRetrieved, setForecastRetrieved] =
    useState<string | null>(null)

  const [clock, setClock] = useState(new Date())

  // ----------------------------------------------------
  // CLOCK
  // ----------------------------------------------------

  useEffect(() => {
    const timer = window.setInterval(
      () => setClock(new Date()),
      1000
    )

    return () => window.clearInterval(timer)
  }, [])

  const currentTime = clock.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour12: false,
  })

  const currentDate = formatDate(clock.toISOString())

  // ----------------------------------------------------
  // FETCH WEATHER
  // ----------------------------------------------------

  const fetchWeather = useCallback(async () => {
    setWeatherError(null)
    setForecastError(null)

    setLoading(true)
    setForecastLoading(true)

    const [currentResult, hourlyResult] =
      await Promise.allSettled([
        weatherAPI.getCurrentWeather(
          location.lat,
          location.lon
        ),

        weatherAPI.getHourlyForecast(
          location.lat,
          location.lon
        ),
      ])

    // Current weather
    if (currentResult.status === 'fulfilled') {
      try {
        const current = normalizeCurrentWeather(
          currentResult.value
        )

        setWeatherData(current)
        setLastRetrieved(new Date().toISOString())

        console.info('PREVENTA current weather', {
          location: location.name,
          coordinates: [location.lat, location.lon],
          temperature: current.temperature,
          observedAt: current.observedAt,
          source: current.source,
        })
      } catch (error) {
        console.error('Current weather parsing failed:', error)

        setWeatherData(null)
        setWeatherError(
          error instanceof Error
            ? error.message
            : 'Could not read current weather.'
        )
      }
    } else {
      console.error('Current weather API failed:', currentResult.reason)

      setWeatherData(null)
      setWeatherError(
        'Unable to retrieve current weather. Please check your internet connection or weather service.'
      )
    }

    setLoading(false)

    // Hourly forecast
    if (hourlyResult.status === 'fulfilled') {
      try {
        const records = normalizeHourlyForecast(
          hourlyResult.value
        )

        if (records.length === 0) {
          throw new Error(
            'The hourly forecast returned no valid records.'
          )
        }

        setHourlyForecast(records)
        setForecastRetrieved(new Date().toISOString())

        console.info('PREVENTA hourly forecast', {
          location: location.name,
          recordCount: records.length,
          firstRecord: records[0],
          lastRecord: records[records.length - 1],
        })
      } catch (error) {
        console.error('Hourly forecast parsing failed:', error)

        setHourlyForecast([])
        setForecastError(
          error instanceof Error
            ? error.message
            : 'Could not read hourly forecast.'
        )
      }
    } else {
      console.error('Hourly forecast API failed:', hourlyResult.reason)

      setHourlyForecast([])
      setForecastError(
        'Hourly forecast is currently unavailable.'
      )
    }

    setForecastLoading(false)
  }, [location.lat, location.lon, location.name])

  // ----------------------------------------------------
  // LOCATION CHANGE
  // ----------------------------------------------------

  useEffect(() => {
    setWeatherData(null)
    setHourlyForecast([])
    setLastRetrieved(null)
    setForecastRetrieved(null)

    void fetchWeather()
  }, [fetchWeather])

  // ----------------------------------------------------
  // AUTO REFRESH
  // Retrieval interval does not imply new observations.
  // ----------------------------------------------------

  useEffect(() => {
    const timer = window.setInterval(
      () => void fetchWeather(),
      15 * 60 * 1000
    )

    return () => window.clearInterval(timer)
  }, [fetchWeather])

  // ----------------------------------------------------
  // MANUAL REFRESH
  // ----------------------------------------------------

  const handleRefresh = async () => {
    if (refreshing) return

    setRefreshing(true)

    try {
      await fetchWeather()
    } finally {
      setRefreshing(false)
    }
  }

  // ----------------------------------------------------
  // WEATHER VALUES
  // ----------------------------------------------------

  const Icon = weatherIcon(weatherData?.weatherCode ?? null)

  const validTemperatures = hourlyForecast
    .map(item => item.temperature)
    .filter((value): value is number => value !== null)

  const highTemperature = validTemperatures.length
    ? Math.max(...validTemperatures)
    : null

  const lowTemperature = validTemperatures.length
    ? Math.min(...validTemperatures)
    : null

  const snowValues = hourlyForecast
    .map(item => item.snowfall)
    .filter((value): value is number => value !== null)

  const totalSnow = snowValues.length
    ? snowValues.reduce((sum, value) => sum + value, 0)
    : null

  const windReadings = hourlyForecast
    .map(item => item.windSpeed)
    .filter((value): value is number => value !== null)

  const maximumWind = windReadings.length
    ? Math.max(...windReadings)
    : null

  // ----------------------------------------------------
  // DEMONSTRATION OPERATIONS
  // Clearly labelled as demo information.
  // ----------------------------------------------------

  const riskZones = [
    {
      name: 'Gulmarg Region',
      score: 85,
      level: 'Critical',
      color: THEME.red,
    },
    {
      name: 'Drass Valley',
      score: 82,
      level: 'Critical',
      color: THEME.orange,
    },
    {
      name: 'Rohtang Pass',
      score: 78,
      level: 'High',
      color: THEME.amber,
    },
  ]

  const operations = [
    {
      name: 'Road 101 — Section 2–3',
      status: 'Completed',
      progress: 100,
    },
    {
      name: 'Road 102 — Section 4–5',
      status: 'In Progress',
      progress: 65,
    },
    {
      name: 'Road 103 — Section 6–7',
      status: 'Assigned',
      progress: 35,
    },
  ]

  // ----------------------------------------------------
  // LOADING STATE
  // ----------------------------------------------------

  if (loading && !weatherData) {
    return (
      <div
        className="relative flex min-h-[600px] items-center justify-center overflow-hidden rounded-2xl"
        style={{ background: THEME.background }}
      >
        <StormBackground />

        <div className="relative z-10 text-center">
          <div
            className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-white/10 border-t-[#43D6C1]"
          />

          <h2 className="mt-5 text-lg font-bold text-[#EDF4FC]">
            PREVENTA
          </h2>

          <p className="mt-2 text-sm" style={{ color: THEME.secondary }}>
            Gathering weather intelligence for {location.name}...
          </p>
        </div>
      </div>
    )
  }

  // ----------------------------------------------------
  // MAIN RENDER
  // ----------------------------------------------------

  return (
    <div
      className="preventa-dashboard-dark relative isolate w-full min-w-0 overflow-hidden rounded-2xl"
      style={{
        background: THEME.background,
        color: THEME.text,
      }}
    >
      <StormBackground />

      <div className="relative z-10 space-y-6 p-4 md:p-6 xl:p-8">

        {/* ==============================================
            TOP HEADER
            ============================================== */}

        <header className="flex flex-col justify-between gap-5 border-b pb-5 xl:flex-row xl:items-center"
          style={{ borderColor: THEME.border }}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Cloud
                    size={25}
                    style={{ color: THEME.teal }}
                  />

                  <h1 className="text-2xl font-extrabold tracking-tight text-[#EDF4FC] md:text-3xl">
                    PREVENTA
                  </h1>
                </div>

                <p
                  className="mt-1 text-[10px] font-semibold uppercase tracking-[0.25em]"
                  style={{ color: THEME.muted }}
                >
                  Disaster Intelligence Platform
                </p>
              </div>

              <span
                className="rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider"
                style={{
                  color: THEME.teal,
                  borderColor: 'rgba(85,215,194,0.35)',
                  background: 'rgba(85,215,194,0.09)',
                }}
              >
                Winter Intelligence
              </span>
            </div>

            <p
              className="mt-4 text-sm leading-6"
              style={{ color: THEME.secondary }}
            >
              Real-time weather, disaster risk intelligence and
              emergency coordination for {location.name}, {location.state}.
            </p>

            <p
              className="mt-1 text-xs"
              style={{ color: THEME.muted }}
            >
              {currentDate}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex items-center gap-2 rounded-xl border px-3 py-2.5"
              style={{
                background: 'rgba(255,255,255,0.07)',
                borderColor: THEME.border,
              }}
            >
              <Clock size={15} style={{ color: THEME.teal }} />

              <span className="font-mono text-sm font-bold tabular-nums text-[#EDF4FC]">
                {currentTime}
              </span>
            </div>

            <span
              className="flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs"
              style={{
                background: 'rgba(255,255,255,0.07)',
                borderColor: THEME.border,
                color: THEME.secondary,
              }}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  weatherData
                    ? 'bg-emerald-400'
                    : 'bg-red-400'
                }`}
              />

              {weatherData ? weatherData.source : 'Weather unavailable'}
            </span>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-[#071321] transition hover:brightness-110 disabled:opacity-50"
              style={{ background: THEME.teal }}
            >
              <RefreshCw
                size={15}
                className={refreshing ? 'animate-spin' : ''}
              />

              {refreshing ? 'Refreshing' : 'Refresh'}
            </button>
          </div>
        </header>

        {/* ==============================================
            WEATHER ERROR
            ============================================== */}

        {weatherError && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border p-4"
            style={{
              background: 'rgba(150,35,45,0.17)',
              borderColor: 'rgba(241,110,112,0.35)',
            }}
          >
            <Info size={18} style={{ color: THEME.red }} />

            <div>
              <p className="text-sm font-bold text-[#EDF4FC]">
                Weather service unavailable
              </p>

              <p className="mt-1 text-xs text-red-200">
                {weatherError}
              </p>
            </div>
          </div>
        )}

        {/* ==============================================
            MAIN CINEMATIC WEATHER HERO
            ============================================== */}

        <section
          className="relative overflow-hidden rounded-2xl border p-5 md:p-8 xl:p-10"
          style={{
            minHeight: 370,
            background: `
              linear-gradient(
                105deg,
                rgba(7,19,33,0.96) 0%,
                rgba(10,31,50,0.88) 45%,
                rgba(15,45,60,0.74) 100%
              )
            `,
            borderColor: 'rgba(67,214,193,0.20)',
          }}
        >
          {/* Local decorative atmosphere */}
          <div
            className="pointer-events-none absolute right-0 top-0 h-full w-[65%]"
            style={{
              background:
                'radial-gradient(ellipse at 50% 50%, rgba(67,214,193,0.16), transparent 70%)',
            }}
          />

          <div className="relative z-10 grid min-w-0 grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">

            {/* Left weather summary */}
            <div className="lg:col-span-3">
              <p
                className="text-xs font-semibold uppercase tracking-[0.2em]"
                style={{ color: THEME.secondary }}
              >
                Current conditions
              </p>

              <div className="mt-4 flex items-center gap-3">
                <Icon size={42} style={{ color: THEME.cyan }} />

                <div>
                  <p className="text-sm font-semibold text-[#EDF4FC]">
                    {weatherData?.condition || 'Weather unavailable'}
                  </p>

                  <p className="mt-1 text-xs" style={{ color: THEME.muted }}>
                    {location.name}
                  </p>
                </div>
              </div>

              <div className="mt-8">
                <p
                  className="text-[10px] font-semibold uppercase tracking-widest"
                  style={{ color: THEME.muted }}
                >
                  Current temperature
                </p>

                <p className="mt-1 text-5xl font-light tracking-tight text-[#EDF4FC]">
                  {weatherData
                    ? `${Math.round(weatherData.temperature)}°`
                    : '—'}
                </p>

                <p
                  className="mt-2 text-xs"
                  style={{ color: THEME.secondary }}
                >
                  Precise reading:{' '}
                  {weatherData
                    ? `${weatherData.temperature.toFixed(1)}°C`
                    : 'Unavailable'}
                </p>
              </div>

              <div
                className="mt-6 flex items-center gap-5 border-t pt-4"
                style={{ borderColor: THEME.border }}
              >
                <div>
                  <p className="text-[10px]" style={{ color: THEME.muted }}>
                    24h High
                  </p>

                  <p className="mt-1 text-xl font-bold text-[#EDF4FC]">
                    {highTemperature !== null
                      ? `${highTemperature.toFixed(1)}°`
                      : '—'}
                  </p>
                </div>

                <div>
                  <p className="text-[10px]" style={{ color: THEME.muted }}>
                    24h Low
                  </p>

                  <p className="mt-1 text-xl font-bold text-[#EDF4FC]">
                    {lowTemperature !== null
                      ? `${lowTemperature.toFixed(1)}°`
                      : '—'}
                  </p>
                </div>
              </div>
            </div>

            {/* Central visual hero */}
            <div className="lg:col-span-6">
              <p
                className="text-xs font-semibold uppercase tracking-[0.3em]"
                style={{ color: THEME.teal }}
              >
                PREVENTA Weather Intelligence
              </p>

              <h2
                className="mt-5 max-w-2xl text-4xl font-light leading-[1.12] tracking-tight text-[#EDF4FC] md:text-5xl xl:text-6xl"
                style={{
                  textShadow: '0 4px 30px rgba(0,0,0,0.25)',
                }}
              >
                {weatherData?.condition === 'Thunderstorm'
                  ? 'Storm in progress'
                  : weatherData?.condition === 'Rain' ||
                    weatherData?.condition === 'Rain Showers'
                    ? 'Rain approaching'
                    : weatherData?.condition === 'Snowfall' ||
                      weatherData?.condition === 'Snow Showers'
                      ? 'Winter weather'
                      : weatherData?.condition === 'Clear Sky'
                        ? 'Clear skies'
                        : 'Atmospheric conditions'}
              </h2>

              <p
                className="mt-3 max-w-xl text-lg font-light leading-relaxed md:text-xl"
                style={{ color: THEME.secondary }}
              >
                {weatherData?.condition || 'Live weather intelligence'}
                {' '}in {location.name}.
              </p>

              <p
                className="mt-5 max-w-xl text-xs leading-6"
                style={{ color: THEME.muted }}
              >
                Real weather readings and hourly forecasts are
                retrieved from the connected weather provider.
                Background clouds and rainfall are decorative
                atmospheric effects.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <span
                  className="inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs"
                  style={{
                    color: THEME.teal,
                    borderColor: 'rgba(85,215,194,0.32)',
                    background: 'rgba(85,215,194,0.08)',
                  }}
                >
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Provider retrieved data
                </span>

                <span
                  className="text-xs"
                  style={{ color: THEME.muted }}
                >
                  {lastRetrieved
                    ? `Retrieved ${formatTime(lastRetrieved)}`
                    : 'Waiting for weather data'}
                </span>
              </div>
            </div>

            {/* Right-side weather highlight */}
            <div className="lg:col-span-3">
              <div
                className="rounded-2xl border p-5"
                style={{
                  background: 'rgba(255,255,255,0.055)',
                  borderColor: 'rgba(67,214,193,0.18)',
                  backdropFilter: 'blur(12px)',
                }}
              >
                <div className="flex items-center justify-between">
                  <p
                    className="text-xs font-semibold uppercase tracking-wider"
                    style={{ color: THEME.secondary }}
                  >
                    Wind conditions
                  </p>

                  <Wind size={19} style={{ color: THEME.cyan }} />
                </div>

                <p className="mt-5 text-4xl font-light text-[#EDF4FC]">
                  {weatherData?.windSpeed !== null &&
                  weatherData?.windSpeed !== undefined
                    ? weatherData.windSpeed.toFixed(1)
                    : '—'}
                  <span className="ml-1 text-sm" style={{ color: THEME.secondary }}>
                    km/h
                  </span>
                </p>

                <p className="mt-2 text-xs" style={{ color: THEME.muted }}>
                  Wind speed
                </p>

                <div
                  className="my-5 border-t"
                  style={{ borderColor: THEME.border }}
                />

                <div className="flex items-center justify-between">
                  <span className="text-xs" style={{ color: THEME.secondary }}>
                    Humidity
                  </span>

                  <span className="text-sm font-bold text-[#EDF4FC]">
                    {weatherData?.humidity !== null &&
                    weatherData?.humidity !== undefined
                      ? `${weatherData.humidity}%`
                      : '—'}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <span className="text-xs" style={{ color: THEME.secondary }}>
                    Snowfall forecast
                  </span>

                  <span className="text-sm font-bold text-[#EDF4FC]">
                    {totalSnow !== null
                      ? `${totalSnow.toFixed(1)} cm`
                      : '—'}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <span className="text-xs" style={{ color: THEME.secondary }}>
                    Maximum wind
                  </span>

                  <span className="text-sm font-bold text-[#EDF4FC]">
                    {maximumWind !== null
                      ? `${maximumWind.toFixed(1)} km/h`
                      : '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==============================================
            WEATHER METRICS
            ============================================== */}

        <section className="grid min-w-0 grid-cols-2 gap-3 md:grid-cols-4">

          <WeatherMetric
            icon={<Wind size={18} />}
            label="Wind Speed"
            value={
              weatherData?.windSpeed !== null &&
              weatherData?.windSpeed !== undefined
                ? `${weatherData.windSpeed.toFixed(1)} km/h`
                : '—'
            }
            detail={
              weatherData?.windDirection !== null &&
              weatherData?.windDirection !== undefined
                ? `Direction: ${weatherData.windDirection}°`
                : 'Direction unavailable'
            }
            color={THEME.cyan}
          />

          <WeatherMetric
            icon={<Droplets size={18} />}
            label="Humidity"
            value={
              weatherData?.humidity !== null &&
              weatherData?.humidity !== undefined
                ? `${weatherData.humidity}%`
                : '—'
            }
            detail="Relative humidity"
            color={THEME.teal}
          />

          <WeatherMetric
            icon={<Eye size={18} />}
            label="Visibility"
            value={
              weatherData?.visibilityKm !== null &&
              weatherData?.visibilityKm !== undefined
                ? `${weatherData.visibilityKm.toFixed(1)} km`
                : '—'
            }
            detail="Reported visibility"
            color={THEME.blue}
          />

          <WeatherMetric
            icon={<Snowflake size={18} />}
            label="Current Snowfall"
            value={
              weatherData?.snowfall !== null &&
              weatherData?.snowfall !== undefined
                ? `${weatherData.snowfall.toFixed(1)} cm`
                : '—'
            }
            detail="Current provider reading"
            color="#B5A6EA"
          />
        </section>

        {/* ==============================================
            24-HOUR HOURLY FORECAST
            ============================================== */}

        <GlassPanel>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p
                className="text-[10px] font-bold uppercase tracking-[0.22em]"
                style={{ color: THEME.teal }}
              >
                Forecast intelligence
              </p>

              <h2 className="mt-2 text-xl font-bold text-[#EDF4FC] md:text-2xl">
                24-Hour Forecast
              </h2>

              <p className="mt-2 text-xs" style={{ color: THEME.secondary }}>
                Hourly provider forecast for {location.name}, {location.state}
              </p>
            </div>

            <span
              className="rounded-lg border px-3 py-2 text-xs font-semibold"
              style={{
                color: hourlyForecast.length
                  ? THEME.green
                  : THEME.secondary,
                background: 'rgba(94,216,163,0.08)',
                borderColor: 'rgba(94,216,163,0.2)',
              }}
            >
              {forecastLoading
                ? 'Loading forecast'
                : forecastError
                  ? 'Unavailable'
                  : `${hourlyForecast.length} hourly records`}
            </span>
          </div>

          {forecastError && (
            <div className="mt-5 rounded-xl border border-red-400/30 bg-red-950/30 p-4">
              <p className="text-sm font-semibold text-red-200">
                Hourly forecast unavailable
              </p>

              <p className="mt-1 text-xs text-red-200/80">
                {forecastError}
              </p>
            </div>
          )}

          {forecastLoading ? (
            <div className="flex h-[240px] items-center justify-center">
              <div className="text-center">
                <div
                  className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-white/10"
                  style={{ borderTopColor: THEME.teal }}
                />

                <p className="mt-3 text-sm" style={{ color: THEME.secondary }}>
                  Retrieving hourly forecast...
                </p>
              </div>
            </div>
          ) : hourlyForecast.length > 0 ? (
            <div className="mt-6 overflow-x-auto pb-3">
              <div className="flex min-w-max gap-3">
                {hourlyForecast.map((item, index) => (
                  <div
                    key={`${item.timestamp}-${index}`}
                    className="flex w-[88px] shrink-0 flex-col items-center rounded-xl border p-3 transition duration-200 hover:-translate-y-1"
                    style={{
                      background: '#102337',
                      borderColor: 'rgba(67,214,193,0.12)',
                    }}
                  >
                    <span
                      className="text-[10px] font-medium"
                      style={{ color: THEME.secondary }}
                    >
                      {index === 0 ? 'NOW' : item.time}
                    </span>

                    <Cloud
                      size={22}
                      className="my-4"
                      style={{ color: THEME.cyan }}
                    />

                    <span className="text-lg font-bold text-[#EDF4FC]">
                      {item.temperature !== null
                        ? `${Math.round(item.temperature)}°`
                        : '—'}
                    </span>

                    <div
                      className="mt-3 border-t pt-2 text-center"
                      style={{ borderColor: THEME.border }}
                    >
                      <p className="text-[9px]" style={{ color: THEME.secondary }}>
                        Wind
                      </p>

                      <p className="mt-1 text-[10px] font-semibold text-[#EDF4FC]">
                        {item.windSpeed !== null
                          ? `${item.windSpeed.toFixed(1)}`
                          : '—'}
                      </p>
                    </div>

                    <p
                      className="mt-2 text-[9px]"
                      style={{ color: THEME.teal }}
                    >
                      Snow: {item.snowfall !== null
                        ? `${item.snowfall.toFixed(1)}`
                        : '—'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-5 rounded-xl bg-black/15 p-8 text-center">
              <Cloud size={30} className="mx-auto" style={{ color: THEME.muted }} />

              <p className="mt-3 text-sm font-semibold text-[#EDF4FC]">
                No hourly forecast returned
              </p>

              <p className="mt-2 text-xs" style={{ color: THEME.secondary }}>
                No sample values have been substituted.
              </p>
            </div>
          )}

          {forecastRetrieved && (
            <p className="mt-4 border-t pt-3 text-[10px]" style={{ borderColor: THEME.border, color: THEME.muted }}>
              Forecast retrieved: {formatTime(forecastRetrieved)} ·
              Provider update schedules determine when forecast values change.
            </p>
          )}
        </GlassPanel>

        {/* ==============================================
            HOURLY CHARTS
            ============================================== */}

        <section>
          <div className="mb-4">
            <p
              className="text-[10px] font-bold uppercase tracking-[0.22em]"
              style={{ color: THEME.teal }}
            >
              Atmospheric analytics
            </p>

            <h2 className="mt-2 text-xl font-bold text-[#EDF4FC]">
              Weather Statistics
            </h2>

            <p className="mt-1 text-xs" style={{ color: THEME.muted }}>
              Separate hourly plots with their own units and scales.
            </p>
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-3">
            <ForecastMiniChart
              title="Temperature"
              subtitle="Hourly air temperature"
              color={THEME.orange}
              dataKey="temperature"
              data={hourlyForecast}
              unit="°C"
            />

            <ForecastMiniChart
              title="Wind Speed"
              subtitle="Hourly wind forecast"
              color={THEME.amber}
              dataKey="windSpeed"
              data={hourlyForecast}
              unit="km/h"
            />

            <ForecastMiniChart
              title="Snowfall"
              subtitle="Hourly snowfall forecast"
              color={THEME.teal}
              dataKey="snowfall"
              data={hourlyForecast}
              unit="cm"
            />
          </div>
        </section>

        {/* ==============================================
            OPERATIONAL KPI CARDS
            ============================================== */}

        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p
                className="text-[10px] font-bold uppercase tracking-[0.22em]"
                style={{ color: THEME.teal }}
              >
                Disaster operations
              </p>

              <h2 className="mt-2 text-xl font-bold text-[#EDF4FC]">
                Operational Overview
              </h2>
            </div>

            <span
              className="rounded-md border px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide"
              style={{
                color: THEME.amber,
                background: 'rgba(232,184,92,0.08)',
                borderColor: 'rgba(232,184,92,0.2)',
              }}
            >
              Some figures are demonstration data
            </span>
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

            {[
              {
                title: 'Critical Risk Zones',
                value: '3',
                description: 'Illustrative risk records',
                color: THEME.red,
                icon: <AlertTriangle size={21} />,
              },
              {
                title: 'Blocked Roads',
                value: '12',
                description: 'Illustrative operational count',
                color: THEME.orange,
                icon: <Building2 size={21} />,
              },
              {
                title: 'Emergency Camps',
                value: '45',
                description: 'Illustrative facility count',
                color: THEME.green,
                icon: <Building2 size={21} />,
              },
              {
                title: 'Clearance Operations',
                value: '8',
                description: 'Illustrative operation count',
                color: THEME.cyan,
                icon: <Zap size={21} />,
              },
            ].map(item => (
              <div
                key={item.title}
                className="rounded-xl border p-4"
                style={{
                  background: THEME.surface,
                  borderColor: THEME.border,
                  backdropFilter: 'blur(14px)',
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <p
                    className="text-xs font-semibold"
                    style={{ color: THEME.secondary }}
                  >
                    {item.title}
                  </p>

                  <span style={{ color: item.color }}>
                    {item.icon}
                  </span>
                </div>

                <p
                  className="mt-4 text-3xl font-extrabold"
                  style={{ color: item.color }}
                >
                  {item.value}
                </p>

                <p className="mt-2 text-[10px]" style={{ color: THEME.muted }}>
                  {item.description}
                </p>

                <span
                  className="mt-3 inline-flex rounded-md px-2 py-1 text-[9px] font-bold uppercase tracking-wide"
                  style={{
                    background: 'rgba(255,255,255,0.08)',
                    color: THEME.secondary,
                  }}
                >
                  Demo data
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* ==============================================
            RISK ZONES AND CLEARANCE OPERATIONS
            ============================================== */}

        <section className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">

          {/* Risk zones */}
          <GlassPanel>
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#EDF4FC]">
                  Highest Risk Zones
                </h2>

                <p className="mt-1 text-xs" style={{ color: THEME.muted }}>
                  Illustrative disaster-risk records
                </p>
              </div>

              <ShieldAlert size={20} style={{ color: THEME.red }} />
            </div>

            <div className="space-y-3">
              {riskZones.map(zone => (
                <div
                  key={zone.name}
                  className="rounded-xl border p-4"
                  style={{
                    background: '#102337',
                    borderColor: THEME.border,
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#EDF4FC]">
                        {zone.name}
                      </p>

                      <p className="mt-1 text-xs" style={{ color: THEME.muted }}>
                        {zone.level} demonstration level
                      </p>
                    </div>

                    <p
                      className="text-2xl font-extrabold"
                      style={{ color: zone.color }}
                    >
                      {zone.score}
                    </p>
                  </div>

                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${zone.score}%`,
                        background: zone.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </GlassPanel>

          {/* Operations */}
          <GlassPanel>
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#EDF4FC]">
                  Active Clearance Operations
                </h2>

                <p className="mt-1 text-xs" style={{ color: THEME.muted }}>
                  Illustrative operational progress
                </p>
              </div>

              <Activity size={20} style={{ color: THEME.teal }} />
            </div>

            <div className="space-y-4">
              {operations.map(operation => (
                <div
                  key={operation.name}
                  className="rounded-xl border p-4"
                  style={{
                    background: '#102337',
                    borderColor: THEME.border,
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-bold text-[#EDF4FC]">
                      {operation.name}
                    </p>

                    <span
                      className="shrink-0 rounded-md px-2 py-1 text-[9px] font-bold"
                      style={{
                        background: 'rgba(85,215,194,0.10)',
                        color: THEME.teal,
                      }}
                    >
                      {operation.status}
                    </span>
                  </div>

                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${operation.progress}%`,
                        background: `linear-gradient(90deg, ${THEME.teal}, ${THEME.cyan})`,
                      }}
                    />
                  </div>

                  <p className="mt-2 text-right text-xs" style={{ color: THEME.secondary }}>
                    {operation.progress}% illustrative progress
                  </p>
                </div>
              ))}
            </div>
          </GlassPanel>
        </section>

        {/* ==============================================
            DATA SOURCES
            ============================================== */}

        <GlassPanel>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Database size={17} style={{ color: THEME.teal }} />

                <h2 className="text-sm font-bold text-[#EDF4FC]">
                  Weather Data Provenance
                </h2>
              </div>

              <p className="mt-2 text-xs" style={{ color: THEME.muted }}>
                Current weather and hourly forecast are sourced separately.
                Risk and operational figures above remain demonstration records.
              </p>
            </div>

            <a
              href="https://open-meteo.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition hover:bg-white/10"
              style={{
                color: THEME.teal,
                borderColor: 'rgba(85,215,194,0.25)',
              }}
            >
              Open-Meteo
              <ExternalLink size={13} />
            </a>
          </div>

          <div
            className="mt-5 grid grid-cols-1 gap-3 border-t pt-4 md:grid-cols-2"
            style={{ borderColor: THEME.border }}
          >
            <div>
              <p className="text-xs" style={{ color: THEME.muted }}>
                Current observation
              </p>

              <p className="mt-1 text-sm font-semibold text-[#EDF4FC]">
                {weatherData?.observedAt
                  ? formatTime(weatherData.observedAt)
                  : 'Unavailable'}
              </p>
            </div>

            <div>
              <p className="text-xs" style={{ color: THEME.muted }}>
                Forecast retrieval
              </p>

              <p className="mt-1 text-sm font-semibold text-[#EDF4FC]">
                {forecastRetrieved
                  ? formatTime(forecastRetrieved)
                  : 'Unavailable'}
              </p>
            </div>
          </div>
        </GlassPanel>

        {/* ==============================================
            FOOTER
            ============================================== */}

        <footer
          className="flex flex-wrap items-center justify-between gap-3 border-t pt-5"
          style={{ borderColor: THEME.border }}
        >
          <div>
            <p className="text-xs font-bold tracking-wide text-[#EDF4FC]">
              PREVENTA
            </p>

            <p className="mt-1 text-[10px]" style={{ color: THEME.muted }}>
              Disaster Intelligence & Emergency Response
            </p>
          </div>

          <p className="text-[10px]" style={{ color: THEME.muted }}>
            Atmospheric background is decorative · Weather values are provider data
          </p>
        </footer>
      </div>
    </div>
  )
}

export default Dashboard
