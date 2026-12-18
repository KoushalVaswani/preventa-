
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
} from 'recharts'

import {
  Cloud,
  CloudRain,
  CloudSnow,
  CloudSun,
  Sun,
  Wind,
  Droplets,
  Eye,
  Snowflake,
  Clock,
  MapPin,
  RefreshCw,
  AlertTriangle,
  Database,
  Thermometer,
} from 'lucide-react'

import { useLocation } from '../contexts/LocationContext'

import {
  weatherAPI,
} from '../services/api'

import type {
  WeatherCurrent,
  HourlyWeather,
} from '../services/api'

// ======================================================
// TYPES
// ======================================================

interface ProviderLocation {
  latitude: number
  longitude: number
  elevation: number | null
}

interface ChartPoint {
  time: string
  timestamp: string
  recentValue: number | null
  forecastValue: number | null
}

type WeatherMetric =
  | 'temperature'
  | 'windSpeed'
  | 'snowfall'

// ======================================================
// DATE HELPERS
// ======================================================

function formatChartTime(timestamp: string): string {
  const match = timestamp.match(
    /(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2})/
  )

  if (!match) return timestamp

  const [, , month, day, time] = match

  return `${day}/${month} ${time}`
}

function formatTime(value: string): string {
  if (!value) return 'Unavailable'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

function formatDateTime(value: string): string {
  if (!value) return 'Unavailable'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

function formatValue(
  number: number | null,
  unit: string,
  decimals = 1
): string {
  if (
    number === null ||
    number === undefined ||
    !Number.isFinite(number)
  ) {
    return 'Unavailable'
  }

  return `${number.toFixed(decimals)} ${unit}`
}

// ======================================================
// WEATHER CONDITION ICON
// ======================================================

function weatherIcon(code: number | null) {
  if (code === null) return Cloud

  if ([0, 1].includes(code)) {
    return Sun
  }

  if (code === 2) {
    return CloudSun
  }

  if ([3, 45, 48].includes(code)) {
    return Cloud
  }

  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return CloudSnow
  }

  if ([95, 96, 99].includes(code)) {
    return CloudRain
  }

  return CloudRain
}

// ======================================================
// SUMMATION HELPER
// ======================================================

function sumAvailable(
  values: Array<number | null>
): number | null {
  const valid = values.filter(
    (value): value is number => value !== null
  )

  if (!valid.length) return null

  return valid.reduce((sum, value) => sum + value, 0)
}

// ======================================================
// CHART
// ======================================================

interface WeatherChartProps {
  title: string
  subtitle: string
  dataKey: WeatherMetric
  color: string
  unit: string
  data: HourlyWeather[]
}

const WeatherChart: React.FC<WeatherChartProps> = ({
  title,
  subtitle,
  dataKey,
  color,
  unit,
  data,
}) => {
  // Find the first record belonging to the upcoming forecast.
  const currentIndex = Math.max(
    0,
    data.findIndex(item => item.period === 'upcoming')
  )

  // Keep the current-time value in both series so the
  // recent and upcoming lines meet at the same point.
  const chartData: ChartPoint[] = data.map(
    (item, index) => {
      const currentValue = item[dataKey]

      return {
        time: formatChartTime(item.timestamp),

        timestamp: item.timestamp,

        recentValue:
          index <= currentIndex
            ? currentValue
            : null,

        forecastValue:
          index >= currentIndex
            ? currentValue
            : null,
      }
    }
  )

  const hasRecentData = chartData.some(
    item => item.recentValue !== null
  )

  const hasForecastData = chartData.some(
    item => item.forecastValue !== null
  )

  const currentTimeLabel =
    chartData[currentIndex]?.time

  return (
    <article className="min-w-0 rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm transition-all duration-200 hover:shadow-md">

      {/* CHART HEADING */}

      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#19343B]">
            {title}
          </h3>

          <p className="mt-1 text-xs text-[#82969A]">
            {subtitle}
          </p>
        </div>

        <span
          className="mt-1 h-3 w-3 shrink-0 rounded-full"
          style={{ background: color }}
        />
      </div>

      {/* RECENT / FORECAST LEGEND */}

      <div className="mt-4 flex flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <span
            className="h-[3px] w-5 rounded-full"
            style={{ background: color }}
          />

          <span className="text-[10px] text-[#647B89]">
            Recent model data
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className="w-5 border-t-2 border-dashed"
            style={{ borderColor: color }}
          />

          <span className="text-[10px] text-[#647B89]">
            Upcoming forecast
          </span>
        </div>
      </div>

      {/* CHART BODY */}

      <div className="mt-4 h-[225px] w-full">
        {hasRecentData || hasForecastData ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{
                top: 10,
                right: 10,
                left: -17,
                bottom: 25,
              }}
            >
              <CartesianGrid
                stroke="#E3EBF0"
                vertical={false}
                strokeDasharray="3 4"
              />

              <XAxis
                dataKey="time"
                interval={5}
                minTickGap={12}
                angle={-25}
                textAnchor="end"
                height={50}
                tick={{
                  fill: '#82969A',
                  fontSize: 9,
                }}
                axisLine={{
                  stroke: '#E3EBF0',
                }}
                tickLine={false}
              />

              <YAxis
                tick={{
                  fill: '#82969A',
                  fontSize: 10,
                }}
                axisLine={false}
                tickLine={false}
                width={38}
                domain={['auto', 'auto']}
              />

              <Tooltip
                contentStyle={{
                  background: '#FFFFFF',
                  border: '1px solid #D8E4EC',
                  borderRadius: 10,
                  boxShadow: '0 8px 24px rgba(43,78,97,0.10)',
                }}
                labelStyle={{
                  color: '#19343B',
                  fontWeight: 700,
                  marginBottom: 5,
                }}
                formatter={(
                  value: any,
                  name: any
                ) => [
                  value === null || value === undefined
                    ? 'Unavailable'
                    : `${Number(value).toFixed(1)} ${unit}`,

                  name === 'recentValue'
                    ? 'Recent model data'
                    : 'Upcoming forecast',
                ]}
              />

              {/* CURRENT TIME MARKER */}

              {currentTimeLabel && (
                <ReferenceLine
                  x={currentTimeLabel}
                  stroke="#087F83"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  label={{
                    value: 'NOW',
                    position: 'insideTopRight',
                    fill: '#087F83',
                    fontSize: 9,
                    fontWeight: 700,
                  }}
                />
              )}

              {/* RECENT MODEL SERIES */}

              <Line
                type="monotone"
                dataKey="recentValue"
                name="recentValue"
                stroke={color}
                strokeWidth={2.8}
                dot={false}
                activeDot={{
                  r: 5,
                  fill: color,
                  stroke: '#FFFFFF',
                  strokeWidth: 2,
                }}
                connectNulls={false}
                isAnimationActive
                animationDuration={700}
              />

              {/* UPCOMING FORECAST SERIES */}

              <Line
                type="monotone"
                dataKey="forecastValue"
                name="forecastValue"
                stroke={color}
                strokeWidth={2.6}
                strokeDasharray="7 4"
                dot={false}
                activeDot={{
                  r: 5,
                  fill: color,
                  stroke: '#FFFFFF',
                  strokeWidth: 2,
                }}
                connectNulls={false}
                isAnimationActive
                animationDuration={700}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center rounded-xl bg-[#F7FAFC]">
            <p className="text-xs text-[#82969A]">
              Weather data unavailable
            </p>
          </div>
        )}
      </div>

      {/* CHART FOOTER */}

      <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#EDF2F5] pt-3">
        <span className="text-[10px] text-[#82969A]">
          {data.filter(
            item => item.period === 'recent'
          ).length} recent records
        </span>

        <span className="text-[10px] font-semibold text-[#087F83]">
          {data.filter(
            item => item.period === 'upcoming'
          ).length} forecast records
        </span>
      </div>
    </article>
  )
}

// ======================================================
// WEATHER METRIC CARD
// ======================================================

interface MetricCardProps {
  title: string
  value: string
  subtitle: string
  icon: React.ReactNode
  color: string
}

const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  color,
}) => (
  <article className="min-w-0 rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
    <div className="flex items-center justify-between gap-3">
      <p className="text-xs font-semibold text-[#647B89]">
        {title}
      </p>

      <span style={{ color }}>
        {icon}
      </span>
    </div>

    <p className="mt-4 break-words text-2xl font-extrabold tracking-tight text-[#19343B]">
      {value}
    </p>

    <p className="mt-2 text-[10px] leading-5 text-[#82969A]">
      {subtitle}
    </p>
  </article>
)

// ======================================================
// MAIN DASHBOARD
// ======================================================

const Dashboard: React.FC = () => {
  const { location } = useLocation()

  const [weather, setWeather] =
    useState<WeatherCurrent | null>(null)

  const [hourly, setHourly] =
    useState<HourlyWeather[]>([])

  const [providerLocation, setProviderLocation] =
    useState<ProviderLocation | null>(null)

  const [loading, setLoading] = useState(true)

  const [refreshing, setRefreshing] =
    useState(false)

  const [error, setError] =
    useState<string | null>(null)

  const [lastRetrieved, setLastRetrieved] =
    useState<string | null>(null)

  const [clock, setClock] =
    useState(new Date())

  // Protect against old location requests replacing
  // newer selected-location results.
  const requestSequence = useRef(0)

  // ----------------------------------------------------
  // LIVE CLOCK
  // ----------------------------------------------------

  useEffect(() => {
    const timer = window.setInterval(
      () => setClock(new Date()),
      1000
    )

    return () => window.clearInterval(timer)
  }, [])

  const currentTime = clock.toLocaleTimeString(
    'en-IN',
    {
      timeZone: 'Asia/Kolkata',
      hour12: false,
    }
  )

  const currentDate = clock.toLocaleDateString(
    'en-IN',
    {
      timeZone: 'Asia/Kolkata',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }
  )

  // ----------------------------------------------------
  // FETCH WEATHER FOR SELECTED LOCATION
  // ----------------------------------------------------

  const fetchWeather = useCallback(async () => {
    const requestId = ++requestSequence.current

    setError(null)

    try {
      console.info(
        '[PREVENTA SELECTED LOCATION]',
        {
          name: location.name,
          state: location.state,
          latitude: location.lat,
          longitude: location.lon,
        }
      )

      const [
        currentResult,
        hourlyResult,
      ] = await Promise.allSettled([
        weatherAPI.getCurrentWeather(
          location.lat,
          location.lon
        ),

        weatherAPI.getHourlyForecast(
          location.lat,
          location.lon
        ),
      ])

      // Ignore late responses from previous selections.
      if (requestId !== requestSequence.current) {
        return
      }

      const errors: string[] = []

      if (currentResult.status === 'fulfilled') {
        const current = currentResult.value.data

        setWeather(current)

        console.info(
          '[PREVENTA CURRENT WEATHER]',
          {
            location: location.name,
            temperature: current.temperature,
            weather: current.condition,
            modelTimestamp: current.observedAt,
          }
        )
      } else {
        setWeather(null)

        errors.push(
          'Current weather could not be retrieved.'
        )

        console.error(
          'Current weather API failed:',
          currentResult.reason
        )
      }

      if (hourlyResult.status === 'fulfilled') {
        const result = hourlyResult.value.data

        const records: HourlyWeather[] =
          result.hourly || []

        setHourly(records)

        if (result.providerCoordinates) {
          setProviderLocation(
            result.providerCoordinates
          )
        } else {
          setProviderLocation(null)
        }

        console.info(
          '[PREVENTA HOURLY TIMELINE]',
          {
            selectedLocation: location.name,

            selectedCoordinates: {
              latitude: location.lat,
              longitude: location.lon,
            },

            providerCoordinates:
              result.providerCoordinates,

            recordCount: records.length,

            recentCount: records.filter(
              item => item.period === 'recent'
            ).length,

            forecastCount: records.filter(
              item => item.period === 'upcoming'
            ).length,

            firstRecord: records[0],

            lastRecord: records[records.length - 1],
          }
        )

        if (!records.length) {
          errors.push(
            'The hourly weather timeline is empty.'
          )
        }
      } else {
        setHourly([])
        setProviderLocation(null)

        errors.push(
          'Hourly weather data could not be retrieved.'
        )

        console.error(
          'Hourly forecast API failed:',
          hourlyResult.reason
        )
      }

      if (errors.length === 2) {
        throw new Error(errors.join(' '))
      }

      if (errors.length) {
        setError(errors.join(' '))
      }

      setLastRetrieved(
        new Date().toISOString()
      )

    } catch (err) {
      if (requestId !== requestSequence.current) {
        return
      }

      console.error(
        'PREVENTA dashboard error:',
        err
      )

      setError(
        err instanceof Error
          ? err.message
          : 'Weather information could not be retrieved.'
      )

    } finally {
      if (requestId === requestSequence.current) {
        setLoading(false)
        setRefreshing(false)
      }
    }
  }, [
    location.lat,
    location.lon,
    location.name,
    location.state,
  ])

  // ----------------------------------------------------
  // INITIAL LOAD AND LOCATION CHANGE
  // ----------------------------------------------------

  useEffect(() => {
    setLoading(true)
    setWeather(null)
    setHourly([])
    setProviderLocation(null)
    setLastRetrieved(null)
    setError(null)

    void fetchWeather()

    return () => {
      requestSequence.current += 1
    }
  }, [fetchWeather])

  // ----------------------------------------------------
  // AUTOMATIC REFRESH
  // ----------------------------------------------------

  useEffect(() => {
    const timer = window.setInterval(
      () => {
        void fetchWeather()
      },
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

    await fetchWeather()
  }

  // ----------------------------------------------------
  // SPLIT RECENT AND FORECAST DATA
  // ----------------------------------------------------

  const recentHours = useMemo(
    () => hourly.filter(
      item => item.period === 'recent'
    ),
    [hourly]
  )

  const upcomingHours = useMemo(
    () => hourly.filter(
      item => item.period === 'upcoming'
    ),
    [hourly]
  )

  // Only upcoming records are used for future summaries.
  const next24Hours = upcomingHours.slice(0, 24)

  const validTemperatures = next24Hours
    .map(item => item.temperature)
    .filter(
      (value): value is number => value !== null
    )

  const highTemperature = validTemperatures.length
    ? Math.max(...validTemperatures)
    : null

  const lowTemperature = validTemperatures.length
    ? Math.min(...validTemperatures)
    : null

  const next24Snow = sumAvailable(
    next24Hours.map(item => item.snowfall)
  )

  // ----------------------------------------------------
  // WEATHER ICON
  // ----------------------------------------------------

  const Icon = weatherIcon(
    weather?.weatherCode ?? null
  )

  // ----------------------------------------------------
  // INITIAL LOADING
  // ----------------------------------------------------

  if (loading && !weather && hourly.length === 0) {
    return (
      <div className="flex min-h-[320px] items-center justify-center">
        <div className="rounded-2xl border border-[#D8E4EC] bg-white p-9 text-center shadow-sm">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#DDF3F0] border-t-[#087F83]" />

          <p className="mt-4 text-sm font-semibold text-[#19343B]">
            Retrieving weather timeline
          </p>

          <p className="mt-2 text-xs text-[#718691]">
            {location.name}, {location.state}
          </p>
        </div>
      </div>
    )
  }

  // ----------------------------------------------------
  // DASHBOARD
  // ----------------------------------------------------

  return (
    <div className="w-full min-w-0 space-y-6 pb-8">

      {/* ==============================================
          PAGE HEADER
          ============================================== */}

      <section className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#19343B] md:text-3xl">
              Weather Overview
            </h1>

            <span className="rounded-full bg-[#E9F6F4] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-[#087F83]">
              Forecast intelligence
            </span>
          </div>

          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[#647B89]">
            <MapPin
              size={15}
              className="text-[#087F83]"
            />

            {location.name}, {location.state}
          </p>

          <p className="mt-1 text-xs text-[#82969A]">
            {currentDate}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-[#D8E4EC] bg-white px-3 py-2.5">
            <Clock
              size={15}
              className="text-[#087F83]"
            />

            <span className="font-mono text-sm font-bold text-[#19343B]">
              {currentTime}
            </span>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#087F83] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#06666B] disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={refreshing ? 'animate-spin' : ''}
            />

            {refreshing ? 'Updating...' : 'Refresh Weather'}
          </button>
        </div>
      </section>

      {/* ==============================================
          ERROR / PARTIAL DATA
          ============================================== */}

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <AlertTriangle
            size={19}
            className="mt-0.5 shrink-0 text-amber-700"
          />

          <div>
            <p className="text-sm font-semibold text-amber-900">
              Weather data notice
            </p>

            <p className="mt-1 text-xs leading-5 text-amber-800">
              {error}
            </p>
          </div>
        </div>
      )}

      {/* ==============================================
          CURRENT WEATHER HERO
          ============================================== */}

      <section className="rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm md:p-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">

          {/* CURRENT WEATHER */}

          <div className="lg:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#82969A]">
              Current conditions
            </p>

            <div className="mt-5 flex items-center gap-4">
              <Icon
                size={46}
                className="shrink-0 text-[#356FAD]"
              />

              <div>
                <p className="text-base font-bold text-[#19343B]">
                  {weather?.condition || 'Unavailable'}
                </p>

                <p className="mt-1 text-xs text-[#82969A]">
                  {location.name}
                </p>
              </div>
            </div>

            <p className="mt-5 text-6xl font-light tracking-tight text-[#19343B]">
              {weather?.temperature !== null &&
              weather?.temperature !== undefined
                ? `${weather.temperature.toFixed(1)}°`
                : '—'}
            </p>

            <p className="mt-2 text-xs text-[#718691]">
              Temperature in °C
            </p>
          </div>

          {/* ATMOSPHERIC SUMMARY */}

          <div className="lg:col-span-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#087F83]">
              Atmospheric conditions
            </p>

            <h2 className="mt-4 text-3xl font-light leading-tight text-[#19343B] md:text-4xl">
              {weather?.condition || 'Weather data unavailable'}

              {weather && (
                <span className="text-[#718691]">
                  {' '}in {location.name}
                </span>
              )}
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-6 text-[#718691]">
              Current provider readings and a continuously
              updated recent-history and forecast timeline
              for the selected location.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#B7DEDA] bg-[#E9F6F4] px-3 py-2 text-xs font-semibold text-[#087F83]">
                <span className="h-2 w-2 rounded-full bg-[#0D9B87]" />

                {weather?.dataSource || 'Provider unavailable'}
              </span>

              <span className="text-xs text-[#82969A]">
                Provider timestamp:{' '}
                {weather?.observedAt
                  ? formatTime(weather.observedAt)
                  : 'Unavailable'}
              </span>
            </div>
          </div>

          {/* NEXT 24-HOUR OUTLOOK */}

          <div className="lg:col-span-3">
            <div className="rounded-2xl border border-[#D8E4EC] bg-[#F7FAFC] p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#718691]">
                Upcoming 24 hours
              </p>

              <div className="mt-5 flex items-center justify-between">
                <span className="text-xs text-[#718691]">
                  Forecast high
                </span>

                <span className="text-xl font-bold text-[#19343B]">
                  {formatValue(highTemperature, '°C')}
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs text-[#718691]">
                  Forecast low
                </span>

                <span className="text-xl font-bold text-[#19343B]">
                  {formatValue(lowTemperature, '°C')}
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs text-[#718691]">
                  Expected snowfall
                </span>

                <span className="text-lg font-bold text-[#087F83]">
                  {formatValue(next24Snow, 'cm')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==============================================
          CURRENT WEATHER METRICS
          ============================================== */}

      <section className="grid min-w-0 grid-cols-2 gap-3 md:grid-cols-4">
        <MetricCard
          title="Wind Speed"
          value={formatValue(
            weather?.windSpeed ?? null,
            'km/h'
          )}
          subtitle={
            weather?.windDirection !== null &&
            weather?.windDirection !== undefined
              ? `Direction ${weather.windDirection}°`
              : 'Direction unavailable'
          }
          icon={<Wind size={19} />}
          color="#356FAD"
        />

        <MetricCard
          title="Humidity"
          value={
            weather?.humidity !== null &&
            weather?.humidity !== undefined
              ? `${weather.humidity}%`
              : 'Unavailable'
          }
          subtitle="Relative humidity"
          icon={<Droplets size={19} />}
          color="#087F83"
        />

        <MetricCard
          title="Visibility"
          value={formatValue(
            weather?.visibility ?? null,
            'km'
          )}
          subtitle="Nearest available hourly value"
          icon={<Eye size={19} />}
          color="#5597D8"
        />

        <MetricCard
          title="Snowfall"
          value={formatValue(
            weather?.snowfall ?? null,
            'cm'
          )}
          subtitle="Current provider reading"
          icon={<Snowflake size={19} />}
          color="#8173BC"
        />
      </section>

      {/* ==============================================
          RECENT HISTORY + UPCOMING FORECAST
          ============================================== */}

      <section>
        <div className="mb-4 flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#087F83]">
              Weather timeline
            </p>

            <h2 className="mt-2 text-xl font-bold text-[#19343B]">
              Weather Trends
            </h2>

            <p className="mt-1 text-xs text-[#82969A]">
              Recent 24-hour model data and upcoming 24-hour forecast
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="rounded-lg border border-[#D8E4EC] bg-white px-3 py-2 text-xs font-semibold text-[#526A78]">
              {recentHours.length} recent records
            </span>

            <span className="rounded-lg border border-[#B7DEDA] bg-[#E9F6F4] px-3 py-2 text-xs font-semibold text-[#087F83]">
              {upcomingHours.length} forecast records
            </span>
          </div>
        </div>

        {/* THREE DISTINCT VARIABLE GRAPHS */}

        <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-3">
          <WeatherChart
            title="Temperature"
            subtitle="Recent and upcoming hourly temperature"
            dataKey="temperature"
            color="#D97745"
            unit="°C"
            data={hourly}
          />

          <WeatherChart
            title="Wind Speed"
            subtitle="Recent and upcoming sustained wind"
            dataKey="windSpeed"
            color="#D99A26"
            unit="km/h"
            data={hourly}
          />

          <WeatherChart
            title="Snowfall"
            subtitle="Recent and upcoming hourly snowfall"
            dataKey="snowfall"
            color="#087F83"
            unit="cm"
            data={hourly}
          />
        </div>
      </section>

      {/* ==============================================
          48-HOUR DATA TABLE
          ============================================== */}

      <section className="rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#19343B]">
              Hourly Weather Timeline
            </h2>

            <p className="mt-1 text-xs text-[#82969A]">
              Recent model data and upcoming forecast records
            </p>
          </div>

          <span className="rounded-lg bg-[#E9F6F4] px-3 py-2 text-xs font-semibold text-[#087F83]">
            {hourly.length} hourly records
          </span>
        </div>

        {hourly.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="border-b border-[#E7EEF3]">
                  {[
                    'Period',
                    'Time',
                    'Temperature',
                    'Wind',
                    'Humidity',
                    'Snowfall',
                  ].map(label => (
                    <th
                      key={label}
                      className="px-3 py-3 text-xs font-semibold text-[#718691]"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {hourly.map((item, index) => (
                  <tr
                    key={`${item.timestamp}-${index}`}
                    className="border-b border-[#F0F4F6] last:border-0 hover:bg-[#F7FAFC]"
                  >
                    <td className="px-3 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                          item.period === 'recent'
                            ? 'bg-[#EEF2F5] text-[#526A78]'
                            : 'bg-[#E9F6F4] text-[#087F83]'
                        }`}
                      >
                        {item.period === 'recent'
                          ? 'Recent model data'
                          : 'Forecast'}
                      </span>
                    </td>

                    <td className="px-3 py-4 text-xs font-bold text-[#19343B]">
                      {item.timestamp}
                    </td>

                    <td className="px-3 py-4 text-xs text-[#19343B]">
                      {formatValue(
                        item.temperature,
                        '°C'
                      )}
                    </td>

                    <td className="px-3 py-4 text-xs text-[#526A78]">
                      {formatValue(
                        item.windSpeed,
                        'km/h'
                      )}
                    </td>

                    <td className="px-3 py-4 text-xs text-[#526A78]">
                      {item.humidity !== null
                        ? `${item.humidity}%`
                        : '—'}
                    </td>

                    <td className="px-3 py-4 text-xs font-semibold text-[#087F83]">
                      {formatValue(
                        item.snowfall,
                        'cm'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-xl bg-[#F7FAFC] p-8 text-center">
            <Cloud
              size={30}
              className="mx-auto text-[#82969A]"
            />

            <p className="mt-3 text-sm font-semibold text-[#19343B]">
              Weather timeline unavailable
            </p>

            <p className="mt-1 text-xs text-[#82969A]">
              No hourly records were returned for this location.
            </p>
          </div>
        )}
      </section>

      {/* ==============================================
          SELECTED LOCATION AND PROVIDER GRID
          ============================================== */}

      <section className="rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <MapPin
            size={18}
            className="text-[#087F83]"
          />

          <h2 className="text-base font-bold text-[#19343B]">
            Location and Weather Data Source
          </h2>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <p className="text-xs text-[#82969A]">
              Selected location
            </p>

            <p className="mt-1 text-sm font-semibold text-[#19343B]">
              {location.name}, {location.state}
            </p>
          </div>

          <div>
            <p className="text-xs text-[#82969A]">
              Selected coordinates
            </p>

            <p className="mt-1 text-sm font-semibold text-[#19343B]">
              {location.lat.toFixed(4)}, {location.lon.toFixed(4)}
            </p>
          </div>

          <div>
            <p className="text-xs text-[#82969A]">
              Provider-returned coordinates
            </p>

            <p className="mt-1 text-sm font-semibold text-[#19343B]">
              {providerLocation
                ? `${providerLocation.latitude.toFixed(4)}, ${providerLocation.longitude.toFixed(4)}`
                : 'Unavailable'}
            </p>
          </div>

          <div>
            <p className="text-xs text-[#82969A]">
              Provider grid elevation
            </p>

            <p className="mt-1 text-sm font-semibold text-[#19343B]">
              {providerLocation?.elevation != null
                ? `${providerLocation.elevation.toFixed(0)} m`
                : 'Unavailable'}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#E7EEF3] pt-4 md:grid-cols-2">
          <div>
            <p className="text-xs text-[#82969A]">
              Provider-valid timestamp
            </p>

            <p className="mt-1 text-sm font-semibold text-[#19343B]">
              {weather?.observedAt
                ? formatDateTime(weather.observedAt)
                : 'Unavailable'}
            </p>
          </div>

          <div>
            <p className="text-xs text-[#82969A]">
              Latest retrieval
            </p>

            <p className="mt-1 text-sm font-semibold text-[#19343B]">
              {lastRetrieved
                ? formatDateTime(lastRetrieved)
                : 'Unavailable'}
            </p>
          </div>
        </div>
      </section>

      {/* ==============================================
          DATA SOURCE AND ACCURACY
          ============================================== */}

      <section className="rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <Database
            size={18}
            className="text-[#087F83]"
          />

          <h2 className="text-base font-bold text-[#19343B]">
            Weather Data Information
          </h2>
        </div>

        <p className="mt-3 text-sm leading-6 text-[#526A78]">
          Weather history and upcoming values are obtained from
          Open-Meteo's forecast-model timeline. Historical
          entries in this timeline are model-based estimates,
          not direct measurements from a local weather station.
        </p>

        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="flex items-center gap-2 text-xs font-bold text-amber-900">
            <AlertTriangle size={15} />

            Important update-frequency information
          </p>

          <p className="mt-2 text-xs leading-5 text-amber-800">
            The interface checks for new provider data every
            15 minutes. The upstream weather model has its own
            update schedule, so unchanged values between
            model runs are expected. The current time marker
            and hourly timeline progress independently.
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <a
            href="https://open-meteo.com/en/docs"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-[#087F83] hover:underline"
          >
            Open-Meteo API documentation
          </a>

          <span className="text-[10px] text-[#82969A]">
            {weather?.dataSource || 'Weather provider unavailable'}
          </span>
        </div>
      </section>

      {/* ==============================================
          FOOTER
          ============================================== */}

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D8E4EC] py-4">
        <p className="text-xs text-[#82969A]">
          Weather intelligence · {location.name}
        </p>

        <p className="flex items-center gap-2 text-xs text-[#718691]">
          <Clock size={13} />

          Last retrieved:{' '}
          {lastRetrieved
            ? formatTime(lastRetrieved)
            : 'Unavailable'}
        </p>
      </footer>

    </div>
  )
}

export default Dashboard
