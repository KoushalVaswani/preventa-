
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
} from 'react-leaflet'

import 'leaflet/dist/leaflet.css'

import {
  AlertTriangle,
  Activity,
  ShieldAlert,
  Clock,
  MapPin,
  Database,
  CheckCircle2,
  RefreshCw,
  Snowflake,
  Wind,
  Eye,
  Thermometer,
  Droplets,
  CloudSnow,
  Info,
} from 'lucide-react'

import { useLocation } from '../contexts/LocationContext'

import {
  weatherAPI,
  type WinterRiskFactors,
  type HourlyWeather,
  type WeatherCurrent,
} from '../services/api'

// ======================================================
// TYPES
// ======================================================

type RiskLevel =
  | 'LOW'
  | 'MODERATE'
  | 'HIGH'
  | 'CRITICAL'

interface ContributingFactor {
  name: string
  value: string
  contribution: number
  impact: 'low' | 'medium' | 'high'
}

interface RiskAssessment {
  score: number
  level: RiskLevel
  factors: ContributingFactor[]
  completeness: number
  availableInputs: number
  expectedPeriod: string
  lastUpdated: string
  current: WeatherCurrent
  weatherFactors: WinterRiskFactors
  hourly: HourlyWeather[]
}

// ======================================================
// RISK CONFIGURATION
// ======================================================

const RISK_LEVELS = [
  {
    level: 'LOW',
    range: '0–25',
    description: 'Minimal winter exposure',
    color: '#23865B',
    background: '#E5F5EC',
  },
  {
    level: 'MODERATE',
    range: '26–50',
    description: 'Some winter disruption potential',
    color: '#9A6700',
    background: '#FFF5D9',
  },
  {
    level: 'HIGH',
    range: '51–75',
    description: 'Elevated winter exposure',
    color: '#D95D20',
    background: '#FFF0E5',
  },
  {
    level: 'CRITICAL',
    range: '76–100',
    description: 'Severe winter exposure',
    color: '#C62828',
    background: '#FCE8E8',
  },
] as const

const FACTOR_WEIGHTS = {
  temperature: 0.25,
  snowfall: 0.25,
  windSpeed: 0.20,
  visibility: 0.15,
  windGust: 0.10,
  precipitation: 0.05,
}

const REFRESH_INTERVAL = 15 * 60 * 1000

// ======================================================
// SCORING FUNCTIONS
// ======================================================

function temperatureScore(value: number): number {
  if (value <= -20) return 100
  if (value <= -15) return 80
  if (value <= -10) return 60
  if (value <= -5) return 40
  if (value <= 0) return 20
  return 0
}

function snowfallScore(value: number): number {
  if (value >= 25) return 100
  if (value >= 20) return 80
  if (value >= 15) return 60
  if (value >= 10) return 40
  if (value >= 5) return 20
  return 0
}

function windScore(value: number): number {
  if (value >= 80) return 100
  if (value >= 60) return 80
  if (value >= 40) return 60
  if (value >= 25) return 40
  if (value >= 15) return 20
  return 0
}

function gustScore(value: number): number {
  if (value >= 100) return 100
  if (value >= 80) return 80
  if (value >= 60) return 60
  if (value >= 45) return 40
  return 0
}

function visibilityScore(value: number): number {
  if (value <= 0.5) return 100
  if (value <= 1) return 80
  if (value <= 2) return 60
  if (value <= 5) return 40
  if (value <= 10) return 20
  return 0
}

function precipitationScore(value: number): number {
  if (value >= 50) return 100
  if (value >= 40) return 80
  if (value >= 30) return 60
  if (value >= 20) return 40
  if (value >= 10) return 20
  return 0
}

// ======================================================
// RISK LEVEL HELPERS
// ======================================================

function getRiskLevel(score: number): RiskLevel {
  if (score <= 25) return 'LOW'
  if (score <= 50) return 'MODERATE'
  if (score <= 75) return 'HIGH'
  return 'CRITICAL'
}

function getRiskColor(score: number): string {
  if (score <= 25) return '#23865B'
  if (score <= 50) return '#D99A26'
  if (score <= 75) return '#D95D20'
  return '#C62828'
}

function getRiskBackground(score: number): string {
  if (score <= 25) return '#E5F5EC'
  if (score <= 50) return '#FFF5D9'
  if (score <= 75) return '#FFF0E5'
  return '#FCE8E8'
}

// ======================================================
// NUMBER HELPERS
// ======================================================

function isAvailable(
  value: number | null | undefined
): value is number {
  return (
    value !== null &&
    value !== undefined &&
    Number.isFinite(value)
  )
}

function formatValue(
  value: number | null | undefined,
  unit: string,
  decimals = 1
): string {
  if (!isAvailable(value)) {
    return 'Unavailable'
  }

  return `${value.toFixed(decimals)} ${unit}`
}

function formatTime(value: string): string {
  if (!value) return 'Unavailable'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: 'short',
  })
}

// ======================================================
// GENERATE DYNAMIC ASSESSMENT
// ======================================================

function buildAssessment(
  current: WeatherCurrent,
  factors: WinterRiskFactors,
  hourly: HourlyWeather[],
  lastUpdated: string
): RiskAssessment {

  const entries: Array<{
    key: keyof typeof FACTOR_WEIGHTS
    score: number
  }> = []

  const contributingFactors: ContributingFactor[] = []

  // ----------------------------------------
  // TEMPERATURE
  // ----------------------------------------

  if (isAvailable(factors.temperature)) {
    const score = temperatureScore(factors.temperature)

    entries.push({
      key: 'temperature',
      score,
    })

    if (score >= 40) {
      contributingFactors.push({
        name: 'Extreme Cold',
        value: formatValue(factors.temperature, '°C'),
        contribution: score * FACTOR_WEIGHTS.temperature,
        impact: score >= 80 ? 'high' : 'medium',
      })
    }
  }

  // ----------------------------------------
  // SNOWFALL
  // ----------------------------------------

  if (isAvailable(factors.snowfall)) {
    const score = snowfallScore(factors.snowfall)

    entries.push({
      key: 'snowfall',
      score,
    })

    if (score >= 40) {
      contributingFactors.push({
        name: 'Heavy Snowfall',
        value: formatValue(factors.snowfall, 'cm'),
        contribution: score * FACTOR_WEIGHTS.snowfall,
        impact: score >= 80 ? 'high' : 'medium',
      })
    }
  }

  // ----------------------------------------
  // WIND SPEED
  // ----------------------------------------

  if (
    isAvailable(factors.windSpeed) ||
    isAvailable(factors.windGust)
  ) {
    const windValues = [
      factors.windSpeed,
      factors.windGust,
    ].filter(isAvailable)

    const maxWind = Math.max(...windValues)
    const score = windScore(maxWind)

    entries.push({
      key: 'windSpeed',
      score,
    })

    if (score >= 40) {
      contributingFactors.push({
        name: 'High Wind Speed',
        value: formatValue(maxWind, 'km/h'),
        contribution: score * FACTOR_WEIGHTS.windSpeed,
        impact: score >= 80 ? 'high' : 'medium',
      })
    }
  }

  // ----------------------------------------
  // VISIBILITY
  // ----------------------------------------

  if (isAvailable(factors.visibility)) {
    const score = visibilityScore(factors.visibility)

    entries.push({
      key: 'visibility',
      score,
    })

    if (score >= 40) {
      contributingFactors.push({
        name: 'Reduced Visibility',
        value: formatValue(factors.visibility, 'km'),
        contribution: score * FACTOR_WEIGHTS.visibility,
        impact: score >= 80 ? 'high' : 'medium',
      })
    }
  }

  // ----------------------------------------
  // WIND GUSTS
  // ----------------------------------------

  if (isAvailable(factors.windGust)) {
    const score = gustScore(factors.windGust)

    entries.push({
      key: 'windGust',
      score,
    })

    if (score >= 40) {
      contributingFactors.push({
        name: 'Strong Wind Gusts',
        value: formatValue(factors.windGust, 'km/h'),
        contribution: score * FACTOR_WEIGHTS.windGust,
        impact: score >= 80 ? 'high' : 'medium',
      })
    }
  }

  // ----------------------------------------
  // PRECIPITATION
  // ----------------------------------------

  if (isAvailable(factors.precipitation)) {
    const score = precipitationScore(factors.precipitation)

    entries.push({
      key: 'precipitation',
      score,
    })

    if (score >= 40) {
      contributingFactors.push({
        name: 'Heavy Precipitation',
        value: formatValue(factors.precipitation, 'mm'),
        contribution: score * FACTOR_WEIGHTS.precipitation,
        impact: score >= 80 ? 'high' : 'medium',
      })
    }
  }

  // ----------------------------------------
  // WEIGHTED RISK SCORE
  // Missing variables are excluded and remaining
  // available weights are normalized.
  // ----------------------------------------

  const totalAvailableWeight = entries.reduce(
    (sum, entry) => sum + FACTOR_WEIGHTS[entry.key],
    0
  )

  const weightedTotal = entries.reduce(
    (sum, entry) =>
      sum +
      entry.score * FACTOR_WEIGHTS[entry.key],
    0
  )

  const score = totalAvailableWeight > 0
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(weightedTotal / totalAvailableWeight)
        )
      )
    : 0

  // ----------------------------------------
  // DATA COMPLETENESS
  // ----------------------------------------

  const availableInputs = entries.length

  const completeness = Math.round(
    (availableInputs / 6) * 100
  )

  contributingFactors.sort(
    (a, b) => b.contribution - a.contribution
  )

  return {
    score,
    level: getRiskLevel(score),
    factors: contributingFactors,
    completeness,
    availableInputs,
    expectedPeriod: 'Next 24 hours',
    lastUpdated,
    current,
    weatherFactors: factors,
    hourly,
  }
}

// ======================================================
// PAGE COMPONENT
// ======================================================

const RiskAnalysis: React.FC = () => {
  const { location } = useLocation()

  const [riskData, setRiskData] =
    useState<RiskAssessment | null>(null)

  const [loading, setLoading] = useState(true)

  const [refreshing, setRefreshing] = useState(false)

  const [error, setError] =
    useState<string | null>(null)

  const requestSequence = useRef(0)

  // ====================================================
  // FETCH LIVE WEATHER AND CALCULATE RISK
  // ====================================================

  const fetchRiskData = useCallback(
    async (manual = false) => {
      const requestId = ++requestSequence.current

      setError(null)

      if (manual) {
        setRefreshing(true)
      }

      try {
        const result = await weatherAPI.getRiskWeatherData(
          location.lat,
          location.lon
        )

        if (requestId !== requestSequence.current) {
          return
        }

        const assessment = buildAssessment(
          result.data.current,
          result.data.factors,
          result.data.hourly || [],
          result.data.retrievedAt
        )

        setRiskData(assessment)

        console.info('[PREVENTA RISK ASSESSMENT]', {
          location: location.name,
          coordinates: {
            latitude: location.lat,
            longitude: location.lon,
          },
          score: assessment.score,
          level: assessment.level,
          contributingFactors: assessment.factors,
          dataCompleteness: assessment.completeness,
          forecastPeriod: assessment.expectedPeriod,
          source: result.data.dataSource,
        })
      } catch (err) {
        if (requestId !== requestSequence.current) {
          return
        }

        console.error(
          'Risk assessment error:',
          err
        )

        setError(
          err instanceof Error
            ? err.message
            : 'Unable to retrieve weather risk information.'
        )
      } finally {
        if (requestId === requestSequence.current) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [
      location.lat,
      location.lon,
      location.name,
    ]
  )

  // ====================================================
  // INITIAL LOAD AND LOCATION CHANGE
  // ====================================================

  useEffect(() => {
    setRiskData(null)
    setLoading(true)

    void fetchRiskData()

    return () => {
      requestSequence.current += 1
    }
  }, [fetchRiskData])

  // ====================================================
  // AUTOMATIC REFRESH
  // ====================================================

  useEffect(() => {
    const interval = window.setInterval(() => {
      void fetchRiskData()
    }, REFRESH_INTERVAL)

    return () => window.clearInterval(interval)
  }, [fetchRiskData])

  // ====================================================
  // REFRESH BUTTON
  // ====================================================

  const handleRefresh = () => {
    if (refreshing) return

    void fetchRiskData(true)
  }

  // ====================================================
  // RISK VALUES
  // ====================================================

  const riskColor = riskData
    ? getRiskColor(riskData.score)
    : '#82969A'

  const riskBackground = riskData
    ? getRiskBackground(riskData.score)
    : '#EDF1F2'

  const radius = 15.9155
  const circumference = 2 * Math.PI * radius

  const progress = riskData
    ? Math.max(0, Math.min(100, riskData.score))
    : 0

  const dashLength =
    (progress / 100) * circumference

  // ====================================================
  // CURRENT WEATHER METRICS
  // ====================================================

  const weatherMetrics = useMemo(() => {
    if (!riskData) return []

    const f = riskData.weatherFactors

    return [
      {
        title: 'Temperature',
        value: formatValue(f.temperature, '°C'),
        description: 'Forecast minimum',
        icon: <Thermometer size={19} />,
        color: '#D97745',
      },
      {
        title: 'Snowfall',
        value: formatValue(f.snowfall, 'cm'),
        description: 'Next 24-hour accumulation',
        icon: <Snowflake size={19} />,
        color: '#8173BC',
      },
      {
        title: 'Wind Speed',
        value: formatValue(f.windSpeed, 'km/h'),
        description: 'Forecast maximum',
        icon: <Wind size={19} />,
        color: '#356FAD',
      },
      {
        title: 'Visibility',
        value: formatValue(f.visibility, 'km'),
        description: 'Forecast minimum',
        icon: <Eye size={19} />,
        color: '#087F83',
      },
      {
        title: 'Wind Gusts',
        value: formatValue(f.windGust, 'km/h'),
        description: 'Forecast maximum',
        icon: <Activity size={19} />,
        color: '#D99A26',
      },
      {
        title: 'Precipitation',
        value: formatValue(f.precipitation, 'mm'),
        description: 'Next 24 hours',
        icon: <Droplets size={19} />,
        color: '#5597D8',
      },
    ]
  }, [riskData])

  // ====================================================
  // LOADING STATE
  // ====================================================

  if (loading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center">
        <div className="rounded-2xl border border-[#D8E4EC] bg-white p-9 text-center shadow-sm">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#DDF3F0] border-t-[#087F83]" />

          <p className="mt-4 text-sm font-semibold text-[#19343B]">
            Analysing Winter Risk
          </p>

          <p className="mt-1 text-xs text-[#718691]">
            Retrieving weather data for {location.name}...
          </p>
        </div>
      </div>
    )
  }

  // ====================================================
  // ERROR STATE
  // ====================================================

  if (error && !riskData) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <AlertTriangle
            className="shrink-0 text-red-600"
            size={23}
          />

          <div>
            <h2 className="font-bold text-[#19343B]">
              Risk Assessment Unavailable
            </h2>

            <p className="mt-1 text-sm leading-5 text-[#647B89]">
              {error}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#087F83] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#06666B] disabled:opacity-60"
        >
          <RefreshCw
            size={15}
            className={refreshing ? 'animate-spin' : ''}
          />
          Retry Assessment
        </button>
      </div>
    )
  }

  if (!riskData) return null

  // ====================================================
  // MAIN PAGE
  // ====================================================

  return (
    <div className="w-full min-w-0 space-y-6 pb-8">

      {/* ==============================================
          PAGE HEADER
          ============================================== */}

      <section className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#19343B] md:text-3xl">
            Winter Risk Analysis
          </h1>

          <p className="mt-2 flex items-center gap-2 text-sm text-[#526A78]">
            <MapPin
              size={15}
              className="text-[#087F83]"
            />

            {location.name}, {location.state}
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#087F83] bg-white px-4 py-3 text-sm font-semibold text-[#087F83] transition hover:bg-[#E9F6F4] disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={refreshing ? 'animate-spin' : ''}
          />

          {refreshing ? 'Refreshing...' : 'Refresh Assessment'}
        </button>
      </section>

      {/* ==============================================
          PARTIAL ERROR
          ============================================== */}

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-xs leading-5 text-amber-900">
            The latest refresh failed. Previously retrieved
            assessment values are still displayed. {error}
          </p>
        </div>
      )}

      {/* ==============================================
          RISK ASSESSMENT + CONTRIBUTING FACTORS
          ============================================== */}

      <section className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-3">

        {/* CURRENT RISK ASSESSMENT */}

        <article className="min-w-0 rounded-2xl border border-[#D8E4EC] bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-[#19343B]">
              Current Risk Assessment
            </h2>

            <ShieldAlert
              className="text-[#087F83]"
              size={22}
            />
          </div>

          {/* CIRCULAR SCORE */}

          <div className="py-8 text-center">
            <div className="relative mx-auto h-44 w-44">
              <svg
                viewBox="0 0 36 36"
                className="h-full w-full -rotate-90"
                aria-label={`Risk score ${riskData.score} out of 100`}
              >
                <circle
                  cx="18"
                  cy="18"
                  r={radius}
                  fill="none"
                  stroke="#E7EEF3"
                  strokeWidth="3"
                />

                <circle
                  cx="18"
                  cy="18"
                  r={radius}
                  fill="none"
                  stroke={riskColor}
                  strokeWidth="3"
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeLinecap="round"
                  className="transition-all duration-700"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-5xl font-extrabold tracking-tight text-[#19343B]">
                  {riskData.score}
                </span>

                <span className="mt-1 text-xs font-medium text-[#647B89]">
                  Risk Score / 100
                </span>
              </div>
            </div>

            <div className="mt-5 flex justify-center">
              <span
                className="rounded-full px-5 py-2 text-sm font-bold"
                style={{
                  color: riskColor,
                  background: riskBackground,
                }}
              >
                {riskData.level} RISK
              </span>
            </div>
          </div>

          {/* RISK INFORMATION */}

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E3EAF0] bg-[#F7FAFC] p-3">
              <span className="text-sm text-[#647B89]">
                Expected Period
              </span>

              <span className="text-sm font-semibold text-[#19343B]">
                {riskData.expectedPeriod}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E3EAF0] bg-[#F7FAFC] p-3">
              <span className="text-sm text-[#647B89]">
                Data Completeness
              </span>

              <span className="text-sm font-bold text-[#087F83]">
                {riskData.completeness}%
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E3EAF0] bg-[#F7FAFC] p-3">
              <span className="text-sm text-[#647B89]">
                Available Inputs
              </span>

              <span className="text-sm font-semibold text-[#19343B]">
                {riskData.availableInputs} / 6
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E3EAF0] bg-[#F7FAFC] p-3">
              <span className="text-sm text-[#647B89]">
                Last Updated
              </span>

              <span className="text-sm font-semibold text-[#19343B]">
                {formatTime(riskData.lastUpdated)}
              </span>
            </div>
          </div>
        </article>

        {/* CONTRIBUTING FACTORS */}

        <article className="min-w-0 rounded-2xl border border-[#D8E4EC] bg-white p-6 shadow-sm xl:col-span-2">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-[#19343B]">
              Contributing Factors
            </h2>

            <Info
              size={20}
              className="text-[#087F83]"
            />
          </div>

          {riskData.factors.length === 0 ? (
            <div className="rounded-xl border border-[#E3EAF0] bg-[#F7FAFC] p-5">
              <div className="flex items-center gap-3">
                <CheckCircle2
                  size={21}
                  className="text-[#168C63]"
                />

                <div>
                  <p className="text-sm font-semibold text-[#19343B]">
                    No elevated weather factors detected
                  </p>

                  <p className="mt-1 text-xs text-[#718691]">
                    The available forecast inputs do not meet
                    the configured contributing-factor thresholds.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {riskData.factors.map((factor, index) => (
                <div
                  key={`${factor.name}-${index}`}
                  className="flex min-h-[78px] items-start gap-3 rounded-xl border border-[#DCE7EE] bg-[#F3F8FB] p-4 transition-colors hover:bg-[#E9F6F4]"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#087F83] shadow-sm">
                    <Info size={16} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#344F56]">
                      {factor.name}
                    </p>

                    <p className="mt-1 text-xs text-[#718691]">
                      {factor.value}
                    </p>
                  </div>

                  <span
                    className="rounded-full px-2 py-1 text-[9px] font-bold uppercase"
                    style={{
                      color:
                        factor.impact === 'high'
                          ? '#C62828'
                          : '#9A6700',
                      background:
                        factor.impact === 'high'
                          ? '#FCE8E8'
                          : '#FFF5D9',
                    }}
                  >
                    {factor.impact}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* DATA SOURCE */}

          <div className="mt-7 border-t border-[#E7EEF3] pt-5">
            <div className="mb-3 flex items-center gap-2">
              <Database
                size={17}
                className="text-[#087F83]"
              />

              <h3 className="text-sm font-bold text-[#19343B]">
                Data Sources
              </h3>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border border-[#CFE5E2] bg-[#E9F6F4] px-3 py-2 text-xs font-medium text-[#06666B]">
                Open-Meteo API
              </span>

              <span className="rounded-full border border-[#D8E4EC] bg-[#F7FAFC] px-3 py-2 text-xs font-medium text-[#526A78]">
                Hourly Forecast
              </span>

              <span className="rounded-full border border-[#D8E4EC] bg-[#F7FAFC] px-3 py-2 text-xs font-medium text-[#526A78]">
                Selected Location
              </span>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F4F8FA] p-3">
            <div className="flex items-center gap-2">
              <CheckCircle2
                size={16}
                className="text-[#087F83]"
              />

              <p className="text-xs text-[#647B89]">
                {location.name}, {location.state}
              </p>
            </div>

            <a
              href="https://open-meteo.com/en/docs"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-[#087F83] hover:underline"
            >
              View Weather Source
            </a>
          </div>
        </article>
      </section>

      {/* ==============================================
          WEATHER INPUT METRICS
          ============================================== */}

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-[#19343B]">
            Weather Assessment Inputs
          </h2>

          <p className="mt-1 text-xs text-[#718691]">
            Actual values returned by the selected location's forecast.
          </p>
        </div>

        <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
          {weatherMetrics.map(metric => (
            <article
              key={metric.title}
              className="min-w-0 rounded-2xl border border-[#D8E4EC] bg-white p-4 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold text-[#647B89]">
                  {metric.title}
                </p>

                <span style={{ color: metric.color }}>
                  {metric.icon}
                </span>
              </div>

              <p className="mt-4 break-words text-xl font-extrabold text-[#19343B]">
                {metric.value}
              </p>

              <p className="mt-2 text-[10px] leading-4 text-[#82969A]">
                {metric.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* ==============================================
          RISK ZONE MAP
          ============================================== */}

      <article className="rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#19343B]">
              Risk Zone Map
            </h2>

            <p className="mt-1 text-sm text-[#718691]">
              Geographic view centred on {location.name}
            </p>
          </div>

          <span
            className="rounded-lg px-3 py-2 text-xs font-semibold"
            style={{
              color: riskColor,
              background: riskBackground,
            }}
          >
            {riskData.level} RISK
          </span>
        </div>

        <div className="relative h-[420px] w-full overflow-hidden rounded-xl border border-[#D8E4EC]">
          <MapContainer
            key={`${location.lat}-${location.lon}`}
            center={[location.lat, location.lon]}
            zoom={10}
            scrollWheelZoom
            style={{
              height: '100%',
              width: '100%',
            }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              maxZoom={19}
            />

            <Circle
              center={[
                location.lat,
                location.lon,
              ]}
              radius={
                riskData.score >= 76
                  ? 10000
                  : riskData.score >= 51
                    ? 8000
                    : riskData.score >= 26
                      ? 5000
                      : 3000
              }
              color={riskColor}
              fillColor={riskColor}
              fillOpacity={0.18}
              weight={2}
            />

            <Marker
              position={[
                location.lat,
                location.lon,
              ]}
            >
              <Popup>
                <div className="min-w-[150px] text-center">
                  <p className="font-bold text-[#19343B]">
                    {location.name}
                  </p>

                  <p className="mt-1 text-sm text-[#526A78]">
                    Risk Score: {riskData.score}
                  </p>

                  <p
                    className="mt-1 font-bold"
                    style={{ color: riskColor }}
                  >
                    {riskData.level} Risk
                  </p>
                </div>
              </Popup>
            </Marker>
          </MapContainer>

          {/* MAP LEGEND */}

          <div className="absolute bottom-4 left-4 z-[400] w-48 rounded-xl border border-[#D8E4EC] bg-white/95 p-4 shadow-lg">
            <h3 className="mb-3 text-sm font-bold text-[#19343B]">
              Risk Levels
            </h3>

            <div className="space-y-2">
              {RISK_LEVELS.map(item => (
                <div
                  key={item.level}
                  className="flex items-center gap-2"
                >
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ background: item.color }}
                  />

                  <span className="text-xs font-medium text-[#344F56]">
                    {item.level} ({item.range})
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </article>

      {/* ==============================================
          RISK SCALE
          ============================================== */}

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-[#19343B]">
            Risk Classification
          </h2>

          <p className="mt-1 text-xs text-[#718691]">
            Assessment score ranges
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {RISK_LEVELS.map(item => (
            <article
              key={item.level}
              className="rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm"
            >
              <div
                className="mb-3 inline-flex rounded-lg px-3 py-1.5 text-xs font-bold"
                style={{
                  color: item.color,
                  background: item.background,
                }}
              >
                {item.level} RISK
              </div>

              <p className="text-2xl font-extrabold text-[#19343B]">
                {item.range}
              </p>

              <p className="mt-2 text-sm leading-5 text-[#647B89]">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* ==============================================
          FOOTER
          ============================================== */}

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D8E4EC] py-4">
        <span className="text-xs text-[#82969A]">
          PREVENTA · Risk Intelligence
        </span>

        <span className="flex items-center gap-2 text-xs text-[#718691]">
          <Clock size={13} />

          Last updated: {formatTime(riskData.lastUpdated)}
        </span>
      </footer>

    </div>
  )
}

export default RiskAnalysis
