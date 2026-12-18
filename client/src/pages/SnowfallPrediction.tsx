
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

import {
  Cloud,
  CloudRain,
  CloudSnow,
  CloudSun,
  Sun,
  Thermometer,
  Wind,
  Eye,
  Droplets,
  RefreshCw,
  Clock,
  MapPin,
  Info,
  Snowflake,
  AlertTriangle,
  CheckCircle2,
  Database,
} from 'lucide-react'

import { useLocation } from '../contexts/LocationContext'

import {
  weatherAPI,
} from '../services/api'

import type {
  WeatherCurrent,
  HourlyWeather,
  DailyWeather,
} from '../services/api'

// ======================================================
// HELPERS
// ======================================================

function formatNumber(
  value: number | null | undefined
): string {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(value)
  ) {
    return '—'
  }

  return Number(value).toFixed(1)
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

function formatForecastTime(value: string): string {
  if (!value) return '—'

  const match = value.match(/T(\d{2}:\d{2})/)

  return match?.[1] || value.slice(0, 5)
}

function getWeatherIcon(condition: string) {
  const value = condition.toLowerCase()

  if (
    value.includes('snow') ||
    value.includes('blizzard')
  ) {
    return CloudSnow
  }

  if (
    value.includes('rain') ||
    value.includes('drizzle')
  ) {
    return CloudRain
  }

  if (
    value.includes('clear') ||
    value.includes('sun')
  ) {
    return Sun
  }

  if (value.includes('partly')) {
    return CloudSun
  }

  return Cloud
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

// ======================================================
// METRIC CARD
// ======================================================

interface MetricCardProps {
  title: string
  value: string
  description: string
  icon: React.ReactNode
  iconColor: string
}

const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  description,
  icon,
  iconColor,
}) => (
  <article className="min-w-0 rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
    <div className="flex items-center justify-between gap-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#526A78]">
        {title}
      </p>

      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        style={{
          background: `${iconColor}15`,
          color: iconColor,
        }}
      >
        {icon}
      </div>
    </div>

    <p className="mt-4 break-words text-2xl font-extrabold tracking-tight text-[#19343B]">
      {value}
    </p>

    <p className="mt-2 text-xs leading-5 text-[#718691]">
      {description}
    </p>
  </article>
)

// ======================================================
// FORECAST CHART
// ======================================================

interface ForecastChartProps {
  title: string
  subtitle: string
  dataKey: 'temperature' | 'windSpeed' | 'snowfall'
  color: string
  unit: string
  data: HourlyWeather[]
}

const ForecastChart: React.FC<ForecastChartProps> = ({
  title,
  subtitle,
  dataKey,
  color,
  unit,
  data,
}) => {
  const chartData = data.map(item => ({
    time: item.time,
    value: item[dataKey],
  }))

  const available = chartData.filter(
    item => item.value !== null
  )

  return (
    <article className="min-w-0 rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm">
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
          className="h-3 w-3 shrink-0 rounded-full"
          style={{ background: color }}
        />
      </div>

      <div className="mt-5 h-[230px] w-full">
        {available.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{
                top: 8,
                right: 8,
                left: -18,
                bottom: 0,
              }}
            >
              <CartesianGrid
                stroke="#E0E9EF"
                vertical={false}
                strokeDasharray="3 3"
              />

              <XAxis
                dataKey="time"
                tick={{
                  fill: '#526A78',
                  fontSize: 10,
                }}
                axisLine={false}
                tickLine={false}
                interval={4}
              />

              <YAxis
                tick={{
                  fill: '#526A78',
                  fontSize: 10,
                }}
                axisLine={false}
                tickLine={false}
                width={38}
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
                connectNulls={false}
                dot={false}
                activeDot={{
                  r: 5,
                  fill: color,
                  stroke: '#FFFFFF',
                  strokeWidth: 2,
                }}
                isAnimationActive
                animationDuration={600}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center rounded-xl bg-[#F7FAFC]">
            <p className="text-sm text-[#718691]">
              Forecast data unavailable.
            </p>
          </div>
        )}
      </div>

      <p className="mt-3 text-[10px] text-[#82969A]">
        {available.length} available records
      </p>
    </article>
  )
}

// ======================================================
// DAILY FORECAST ROW
// ======================================================

const DailyForecastRow: React.FC<{
  day: DailyWeather
}> = ({ day }) => {
  const Icon = getWeatherIcon(day.condition)

  return (
    <article className="grid grid-cols-2 gap-4 rounded-xl border border-[#E3EAF0] bg-[#F7FAFC] p-4 transition-colors hover:bg-[#EDF5F8] sm:grid-cols-3 xl:grid-cols-5">

      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#087F83] shadow-sm">
          <Icon size={21} />
        </div>

        <div>
          <p className="text-sm font-bold text-[#19343B]">
            {day.day}
          </p>

          <p className="text-xs text-[#718691]">
            {day.condition}
          </p>
        </div>
      </div>

      <div>
        <p className="text-xs text-[#718691]">
          Maximum
        </p>

        <p className="mt-1 text-lg font-bold text-[#19343B]">
          {formatNumber(day.maxTemp)}°C
        </p>
      </div>

      <div>
        <p className="text-xs text-[#718691]">
          Minimum
        </p>

        <p className="mt-1 text-lg font-semibold text-[#526A78]">
          {formatNumber(day.minTemp)}°C
        </p>
      </div>

      <div>
        <p className="text-xs text-[#718691]">
          Snowfall
        </p>

        <p className="mt-1 text-lg font-bold text-[#087F83]">
          {day.snowfall !== null
            ? `${formatNumber(day.snowfall)} cm`
            : '—'}
        </p>
      </div>

      <div>
        <p className="text-xs text-[#718691]">
          Maximum wind
        </p>

        <p className="mt-1 text-lg font-semibold text-[#19343B]">
          {day.windSpeed !== null
            ? `${formatNumber(day.windSpeed)} km/h`
            : '—'}
        </p>
      </div>
    </article>
  )
}

// ======================================================
// SNOWFALL PREDICTION PAGE
// ======================================================

const SnowfallPrediction: React.FC = () => {
  const { location } = useLocation()

  const [weatherData, setWeatherData] =
    useState<WeatherCurrent | null>(null)

  const [hourlyData, setHourlyData] =
    useState<HourlyWeather[]>([])

  const [dailyData, setDailyData] =
    useState<DailyWeather[]>([])

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const [error, setError] =
    useState<string | null>(null)

  const [lastUpdated, setLastUpdated] =
    useState<string | null>(null)

  // Prevent old-location results from overwriting
  // results from a more recently selected location.
  const requestSequence = useRef(0)

  // ----------------------------------------------------
  // FETCH CURRENT, HOURLY AND DAILY DATA
  // ----------------------------------------------------

  const fetchWeatherData = useCallback(async () => {
    const requestId = ++requestSequence.current

    setError(null)

    try {
      const [
        currentResult,
        hourlyResult,
        dailyResult,
      ] = await Promise.allSettled([
        weatherAPI.getCurrentWeather(
          location.lat,
          location.lon
        ),

        weatherAPI.getHourlyForecast(
          location.lat,
          location.lon
        ),

        weatherAPI.getDailyForecast(
          location.lat,
          location.lon
        ),
      ])

      if (requestId !== requestSequence.current) {
        return
      }

      const issues: string[] = []

      // CURRENT WEATHER
      if (currentResult.status === 'fulfilled') {
        const current = currentResult.value.data

        if (
          current.temperature === null ||
          !Number.isFinite(current.temperature)
        ) {
          setWeatherData(null)
          issues.push('Current temperature is unavailable.')
        } else {
          setWeatherData(current)
        }
      } else {
        setWeatherData(null)
        issues.push('Current weather could not be retrieved.')
        console.error(
          'Current weather error:',
          currentResult.reason
        )
      }

      // HOURLY FORECAST
      if (hourlyResult.status === 'fulfilled') {
        const records =
          hourlyResult.value.data?.hourly || []

        setHourlyData(records.slice(0, 24))

        if (records.length === 0) {
          issues.push('Hourly forecast records are unavailable.')
        }
      } else {
        setHourlyData([])
        issues.push('Hourly forecast could not be retrieved.')

        console.error(
          'Hourly weather error:',
          hourlyResult.reason
        )
      }

      // DAILY FORECAST
      if (dailyResult.status === 'fulfilled') {
        const records =
          dailyResult.value.data?.daily || []

        setDailyData(records)

        if (records.length === 0) {
          issues.push('Daily forecast records are unavailable.')
        }
      } else {
        setDailyData([])
        issues.push('Daily forecast could not be retrieved.')

        console.error(
          'Daily forecast error:',
          dailyResult.reason
        )
      }

      setLastUpdated(
        new Date().toISOString()
      )

      if (issues.length > 0) {
        setError(issues.join(' '))
      }

    } catch (err) {
      if (requestId !== requestSequence.current) {
        return
      }

      console.error('Snowfall forecast error:', err)

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to retrieve weather forecast information.'
      )

    } finally {
      if (requestId === requestSequence.current) {
        setLoading(false)
        setRefreshing(false)
      }
    }
  }, [location.lat, location.lon])

  // ----------------------------------------------------
  // LOCATION CHANGE
  // ----------------------------------------------------

  useEffect(() => {
    setLoading(true)

    setWeatherData(null)
    setHourlyData([])
    setDailyData([])
    setLastUpdated(null)
    setError(null)

    void fetchWeatherData()

    return () => {
      requestSequence.current += 1
    }
  }, [fetchWeatherData])

  // ----------------------------------------------------
  // AUTOMATIC REFRESH
  // ----------------------------------------------------

  useEffect(() => {
    const timer = window.setInterval(
      () => {
        void fetchWeatherData()
      },
      15 * 60 * 1000
    )

    return () => window.clearInterval(timer)
  }, [fetchWeatherData])

  // ----------------------------------------------------
  // MANUAL REFRESH
  // ----------------------------------------------------

  const handleRefresh = async () => {
    if (refreshing) return

    setRefreshing(true)

    await fetchWeatherData()
  }

  // ----------------------------------------------------
  // DERIVED DATA
  // ----------------------------------------------------

  const expectedSnowfall = sumAvailable(
    hourlyData.map(item => item.snowfall)
  )

  const validTemperatures = hourlyData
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

  const Icon = getWeatherIcon(
    weatherData?.condition || ''
  )

  // ----------------------------------------------------
  // INITIAL LOADING
  // ----------------------------------------------------

  if (loading && !weatherData && hourlyData.length === 0) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="rounded-2xl border border-[#D8E4EC] bg-white p-10 text-center shadow-sm">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#DDF3F0] border-t-[#087F83]" />

          <h2 className="mt-4 text-base font-bold text-[#19343B]">
            Loading Weather Forecast
          </h2>

          <p className="mt-2 text-xs text-[#718691]">
            Retrieving weather information for {location.name}...
          </p>
        </div>
      </div>
    )
  }

  // ----------------------------------------------------
  // MAIN RENDER
  // ----------------------------------------------------

  return (
    <div className="w-full min-w-0 space-y-6 pb-8">

      {/* HEADER */}

      <section className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#19343B] md:text-3xl">
              Snowfall Forecast
            </h1>

            <span className="rounded-full bg-[#E4F3F1] px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-[#087F83]">
              Weather intelligence
            </span>
          </div>

          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[#526A78]">
            <MapPin size={15} className="text-[#087F83]" />

            {location.name}, {location.state}
          </p>

          <p className="mt-1 text-xs text-[#82969A]">
            Coordinates: {location.lat.toFixed(4)}, {location.lon.toFixed(4)}
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#087F83] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#06666B] disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={refreshing ? 'animate-spin' : ''}
          />

          {refreshing ? 'Refreshing...' : 'Refresh Forecast'}
        </button>
      </section>

      {/* ERROR / PARTIAL DATA WARNING */}

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <AlertTriangle
            size={19}
            className="mt-0.5 shrink-0 text-amber-700"
          />

          <div>
            <p className="text-sm font-semibold text-amber-900">
              Some forecast information is unavailable
            </p>

            <p className="mt-1 text-xs leading-5 text-amber-800">
              {error}
            </p>
          </div>
        </div>
      )}

      {/* WEATHER SOURCE STATUS */}

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D8E4EC] bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <Database
            size={17}
            className="text-[#087F83]"
          />

          <div>
            <p className="text-xs font-semibold text-[#19343B]">
              {weatherData?.dataSource || 'Weather provider'}
            </p>

            <p className="mt-1 text-[10px] text-[#82969A]">
              Forecast data for {location.name}
            </p>
          </div>
        </div>

        <span className="flex items-center gap-2 text-xs text-[#82969A]">
          <Clock size={13} />

          Retrieved:{' '}
          {lastUpdated
            ? formatDateTime(lastUpdated)
            : 'Unavailable'}
        </span>
      </section>

      {/* CURRENT WEATHER HERO */}

      <section className="rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm md:p-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">

          {/* LEFT */}

          <div className="lg:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#82969A]">
              Current conditions
            </p>

            <div className="mt-5 flex items-center gap-4">
              <Icon
                size={45}
                className="shrink-0 text-[#356FAD]"
              />

              <div>
                <p className="text-base font-bold text-[#19343B]">
                  {weatherData?.condition || 'Unavailable'}
                </p>

                <p className="mt-1 text-xs text-[#82969A]">
                  {location.name}
                </p>
              </div>
            </div>

            <p className="mt-5 text-6xl font-light tracking-tight text-[#19343B]">
              {weatherData?.temperature !== null &&
              weatherData?.temperature !== undefined
                ? `${weatherData.temperature.toFixed(1)}°`
                : '—'}
            </p>

            <p className="mt-2 text-xs text-[#718691]">
              Current temperature in °C
            </p>
          </div>

          {/* CENTER */}

          <div className="lg:col-span-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#087F83]">
              Snowfall intelligence
            </p>

            <h2 className="mt-4 text-3xl font-light leading-tight text-[#19343B] md:text-4xl">
              {weatherData?.condition || 'Forecast unavailable'}
              {weatherData && (
                <span className="text-[#718691]">
                  {' '}in {location.name}
                </span>
              )}
            </h2>

            <p className="mt-4 text-sm leading-6 text-[#718691]">
              Hourly snowfall, temperature, precipitation
              and wind forecast from the connected weather provider.
            </p>
          </div>

          {/* RIGHT */}

          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-[#D8E4EC] bg-[#F7FAFC] p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#718691]">
                Next 24 hours
              </p>

              <p className="mt-5 text-4xl font-light text-[#19343B]">
                {expectedSnowfall !== null
                  ? `${expectedSnowfall.toFixed(1)}`
                  : '—'}

                <span className="ml-2 text-sm text-[#718691]">
                  cm snowfall
                </span>
              </p>

              <div className="my-5 border-t border-[#D8E4EC]" />

              <div className="flex items-center justify-between">
                <span className="text-xs text-[#718691]">
                  Forecast high
                </span>

                <span className="text-sm font-bold text-[#19343B]">
                  {highTemperature !== null
                    ? `${highTemperature.toFixed(1)}°C`
                    : '—'}
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs text-[#718691]">
                  Forecast low
                </span>

                <span className="text-sm font-bold text-[#19343B]">
                  {lowTemperature !== null
                    ? `${lowTemperature.toFixed(1)}°C`
                    : '—'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* METRIC CARDS */}

      <section className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Temperature"
          value={
            weatherData?.temperature !== null &&
            weatherData?.temperature !== undefined
              ? `${weatherData.temperature.toFixed(1)}°C`
              : 'Unavailable'
          }
          description="Current provider reading"
          icon={<Thermometer size={21} />}
          iconColor="#356FAD"
        />

        <MetricCard
          title="Expected Snowfall"
          value={
            expectedSnowfall !== null
              ? `${expectedSnowfall.toFixed(1)} cm`
              : 'Unavailable'
          }
          description="Sum of available next-24-hour forecast values"
          icon={<Snowflake size={21} />}
          iconColor="#087F83"
        />

        <MetricCard
          title="Wind Speed"
          value={
            weatherData?.windSpeed !== null &&
            weatherData?.windSpeed !== undefined
              ? `${weatherData.windSpeed.toFixed(1)} km/h`
              : 'Unavailable'
          }
          description="Current provider reading"
          icon={<Wind size={21} />}
          iconColor="#D99A26"
        />

        <MetricCard
          title="Visibility"
          value={
            weatherData?.visibility !== null &&
            weatherData?.visibility !== undefined
              ? `${weatherData.visibility.toFixed(1)} km`
              : 'Unavailable'
          }
          description="Nearest available hourly reading"
          icon={<Eye size={21} />}
          iconColor="#5597D8"
        />
      </section>

      {/* OTHER WEATHER METRICS */}

      <section className="rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold text-[#19343B]">
          Atmospheric Conditions
        </h2>

        <p className="mt-1 text-xs text-[#82969A]">
          Latest available provider values
        </p>

        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
          {[
            {
              title: 'Humidity',
              value: weatherData?.humidity != null
                ? `${weatherData.humidity}%`
                : '—',
              icon: <Droplets size={19} />,
              color: '#087F83',
            },
            {
              title: 'Wind Direction',
              value: weatherData?.windDirection != null
                ? `${weatherData.windDirection}°`
                : '—',
              icon: <Wind size={19} />,
              color: '#356FAD',
            },
            {
              title: 'Wind Gust',
              value: weatherData?.windGust != null
                ? `${weatherData.windGust.toFixed(1)} km/h`
                : '—',
              icon: <Wind size={19} />,
              color: '#D99A26',
            },
            {
              title: 'Apparent Temperature',
              value: weatherData?.apparentTemperature != null
                ? `${weatherData.apparentTemperature.toFixed(1)}°C`
                : '—',
              icon: <Thermometer size={19} />,
              color: '#D97745',
            },
            {
              title: 'Precipitation',
              value: weatherData?.precipitation != null
                ? `${weatherData.precipitation.toFixed(1)} mm`
                : '—',
              icon: <Droplets size={19} />,
              color: '#8173BC',
            },
          ].map(item => (
            <div
              key={item.title}
              className="rounded-xl border border-[#E3EAF0] bg-[#F7FAFC] p-4"
            >
              <span style={{ color: item.color }}>
                {item.icon}
              </span>

              <p className="mt-3 text-xs font-medium text-[#647B89]">
                {item.title}
              </p>

              <p className="mt-1 break-words text-lg font-bold text-[#19343B]">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* HOURLY FORECAST CHARTS */}

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-[#19343B]">
            24-Hour Forecast Trends
          </h2>

          <p className="mt-1 text-xs text-[#82969A]">
            Data-driven hourly charts for {location.name}
          </p>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-3">
          <ForecastChart
            title="Temperature"
            subtitle="Hourly air temperature"
            dataKey="temperature"
            color="#D97745"
            unit="°C"
            data={hourlyData}
          />

          <ForecastChart
            title="Wind Speed"
            subtitle="Hourly sustained wind"
            dataKey="windSpeed"
            color="#D99A26"
            unit="km/h"
            data={hourlyData}
          />

          <ForecastChart
            title="Snowfall"
            subtitle="Hourly snowfall accumulation"
            dataKey="snowfall"
            color="#087F83"
            unit="cm"
            data={hourlyData}
          />
        </div>
      </section>

      {/* 24-HOUR TABLE */}

      <section className="rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#19343B]">
              Hourly Snowfall Forecast
            </h2>

            <p className="mt-1 text-xs text-[#82969A]">
              Available records for the upcoming period
            </p>
          </div>

          <span className="rounded-lg bg-[#E9F6F4] px-3 py-2 text-xs font-semibold text-[#087F83]">
            {hourlyData.length} records
          </span>
        </div>

        {hourlyData.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left">
              <thead>
                <tr className="border-b border-[#E7EEF3]">
                  {[
                    'Time',
                    'Temperature',
                    'Snowfall',
                    'Wind Speed',
                    'Humidity',
                    'Visibility',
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
                {hourlyData.map((hour, index) => (
                  <tr
                    key={`${hour.timestamp}-${index}`}
                    className="border-b border-[#F0F4F6] last:border-0 hover:bg-[#F7FAFC]"
                  >
                    <td className="px-3 py-4 text-xs font-bold text-[#19343B]">
                      {hour.time}
                    </td>

                    <td className="px-3 py-4 text-xs text-[#19343B]">
                      {formatNumber(hour.temperature)}°C
                    </td>

                    <td className="px-3 py-4 text-xs font-semibold text-[#087F83]">
                      {hour.snowfall !== null
                        ? `${formatNumber(hour.snowfall)} cm`
                        : '—'}
                    </td>

                    <td className="px-3 py-4 text-xs text-[#526A78]">
                      {hour.windSpeed !== null
                        ? `${formatNumber(hour.windSpeed)} km/h`
                        : '—'}
                    </td>

                    <td className="px-3 py-4 text-xs text-[#526A78]">
                      {hour.humidity !== null
                        ? `${hour.humidity}%`
                        : '—'}
                    </td>

                    <td className="px-3 py-4 text-xs text-[#526A78]">
                      {hour.visibility !== null
                        ? `${formatNumber(hour.visibility)} km`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-xl bg-[#F7FAFC] p-8 text-center">
            <CloudSnow
              size={30}
              className="mx-auto text-[#82969A]"
            />

            <p className="mt-3 text-sm font-semibold text-[#19343B]">
              Hourly forecast unavailable
            </p>

            <p className="mt-1 text-xs text-[#718691]">
              No verified hourly forecast records were returned.
            </p>
          </div>
        )}
      </section>

      {/* SEVEN-DAY FORECAST */}

      <section className="rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-[#19343B]">
            7-Day Weather Forecast
          </h2>

          <p className="mt-1 text-xs text-[#82969A]">
            Daily temperature, snowfall and wind predictions
          </p>
        </div>

        {dailyData.length > 0 ? (
          <div className="space-y-3">
            {dailyData.map(day => (
              <DailyForecastRow
                key={day.date}
                day={day}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl bg-[#F7FAFC] p-8 text-center">
            <CloudSnow
              size={28}
              className="mx-auto text-[#82969A]"
            />

            <p className="mt-3 text-sm font-semibold text-[#19343B]">
              Daily forecast unavailable
            </p>
          </div>
        )}
      </section>

      {/* INFORMATION AND SAFETY */}

      <section className="rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <Info
            size={19}
            className="text-[#087F83]"
          />

          <h2 className="text-lg font-bold text-[#19343B]">
            Forecast Information
          </h2>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <p className="text-sm leading-6 text-[#526A78]">
              Snowfall forecasts describe expected snowfall
              over a specified period. They should not be
              confused with snow depth already accumulated
              on the ground.
            </p>

            <ul className="mt-4 space-y-3">
              {[
                'Hourly snowfall accumulation',
                'Daily snowfall forecasts',
                'Temperature and wind conditions',
                'Visibility and humidity readings',
                'Precipitation information',
              ].map(item => (
                <li
                  key={item}
                  className="flex items-start gap-2 text-sm text-[#526A78]"
                >
                  <CheckCircle2
                    size={16}
                    className="mt-0.5 shrink-0 text-[#087F83]"
                  />

                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <div className="rounded-xl bg-[#F7FAFC] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#718691]">
                Data provider
              </p>

              <p className="mt-1 text-sm font-bold text-[#19343B]">
                {weatherData?.dataSource || 'Unavailable'}
              </p>
            </div>

            <div className="rounded-xl bg-[#F7FAFC] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#718691]">
                Last retrieved
              </p>

              <p className="mt-1 text-sm font-bold text-[#19343B]">
                {lastUpdated
                  ? formatDateTime(lastUpdated)
                  : 'Unavailable'}
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-xs leading-5 text-amber-900">
                Forecasts are model predictions, not guaranteed
                observations. The connected weather provider
                does not establish official disaster warnings
                or confirm an active snow emergency.
                Follow relevant local-authority instructions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D8E4EC] py-4">
        <p className="text-xs text-[#82969A]">
          Snowfall and weather forecast
        </p>

        <p className="flex items-center gap-2 text-xs text-[#718691]">
          <MapPin size={13} />

          {location.name}, {location.state}
        </p>
      </footer>
    </div>
  )
}

export default SnowfallPrediction
