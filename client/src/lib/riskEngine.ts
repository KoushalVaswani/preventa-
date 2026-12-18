
export type RiskLevel =
  | 'LOW'
  | 'MODERATE'
  | 'HIGH'
  | 'CRITICAL'

export interface RiskFactors {
  temperature: number | null
  snowfall: number | null
  windSpeed: number | null
  visibility: number | null
  precipitation: number | null
  windGust: number | null
  cloudCover?: number | null
}

export interface RiskFactor {
  name: string
  value: number
  unit: string
  weight: number
  contribution: number
  severityScore: number
  impact: 'low' | 'medium' | 'high'
}

export interface Evidence {
  source: string
  value: string
  timestamp: string
  verified: boolean
  type: 'forecast' | 'observation' | 'model'
}

export interface RiskMetadata {
  source?: string
  retrievedAt?: string
  forecastValidAt?: string
}

export interface RiskAssessment {
  score: number
  level: RiskLevel
  contributingFactors: RiskFactor[]
  evidence: Evidence[]
  forecastPeriod: string
  dataCompleteness: number

  // Compatibility with older UI components.
  // This is not a statistically calibrated confidence probability.
  confidenceLevel: number

  lastUpdated: string
  forecastValidAt: string
  modelVersion: string
  limitations: string[]
}

export const RISK_THRESHOLDS = {
  LOW: 25,
  MODERATE: 50,
  HIGH: 75,
  CRITICAL: 100,
}

// Weights total 100%.
const FACTOR_WEIGHTS = {
  temperature: 0.20,
  snowfall: 0.25,
  windSpeed: 0.15,
  visibility: 0.15,
  windGust: 0.10,
  precipitation: 0.15,
}

// ======================================================
// BASIC HELPERS
// ======================================================

function isValid(
  value: number | null | undefined
): value is number {
  return (
    value !== null &&
    value !== undefined &&
    Number.isFinite(value)
  )
}

function clamp(value: number): number {
  return Math.max(0, Math.min(100, value))
}

// ======================================================
// FACTOR SEVERITY FUNCTIONS
// ======================================================

function temperatureSeverity(value: number): number {
  if (value <= -20) return 100
  if (value <= -15) return 80
  if (value <= -10) return 60
  if (value <= -5) return 40
  if (value <= 0) return 20
  if (value <= 5) return 10

  return 0
}

function snowfallSeverity(value: number): number {
  if (value >= 30) return 100
  if (value >= 20) return 80
  if (value >= 10) return 60
  if (value >= 5) return 40
  if (value > 0) return 20

  return 0
}

function windSeverity(value: number): number {
  if (value >= 80) return 100
  if (value >= 60) return 80
  if (value >= 40) return 60
  if (value >= 25) return 40
  if (value >= 15) return 20

  return 0
}

function visibilitySeverity(value: number): number {
  if (value <= 0.5) return 100
  if (value <= 1) return 80
  if (value <= 2) return 60
  if (value <= 5) return 40
  if (value <= 10) return 20

  return 0
}

function gustSeverity(value: number): number {
  if (value >= 100) return 100
  if (value >= 80) return 80
  if (value >= 60) return 60
  if (value >= 45) return 40

  return 0
}

function precipitationSeverity(value: number): number {
  if (value >= 50) return 100
  if (value >= 40) return 80
  if (value >= 30) return 60
  if (value >= 20) return 40
  if (value >= 10) return 20

  return 0
}

// ======================================================
// RISK ENGINE
// ======================================================

export class RiskEngine {
  readonly VERSION = '2.1.0-weather-exposure'

  // ----------------------------------------------------
  // RISK CLASSIFICATION
  // ----------------------------------------------------

  getRiskLevel(score: number): RiskLevel {
    if (score <= RISK_THRESHOLDS.LOW) {
      return 'LOW'
    }

    if (score <= RISK_THRESHOLDS.MODERATE) {
      return 'MODERATE'
    }

    if (score <= RISK_THRESHOLDS.HIGH) {
      return 'HIGH'
    }

    return 'CRITICAL'
  }

  getRiskColor(level: RiskLevel): string {
    switch (level) {
      case 'LOW':
        return '#23865B'

      case 'MODERATE':
        return '#D99A26'

      case 'HIGH':
        return '#D95D20'

      case 'CRITICAL':
        return '#C62828'
    }
  }

  getRiskBackground(level: RiskLevel): string {
    switch (level) {
      case 'LOW':
        return '#E5F5EC'

      case 'MODERATE':
        return '#FFF5D9'

      case 'HIGH':
        return '#FFF0E5'

      case 'CRITICAL':
        return '#FCE8E8'
    }
  }

  getLevelDescription(level: RiskLevel): string {
    switch (level) {
      case 'LOW':
        return 'Lower weather exposure in the selected forecast window.'

      case 'MODERATE':
        return 'Some weather-related disruption may be possible.'

      case 'HIGH':
        return 'Elevated weather exposure. Review relevant official advisories.'

      case 'CRITICAL':
        return 'Severe weather exposure in the forecast window. Follow official emergency guidance.'
    }
  }

  // ----------------------------------------------------
  // DATA COMPLETENESS
  // ----------------------------------------------------

  calculateDataCompleteness(
    factors: RiskFactors
  ): number {
    const required = [
      factors.temperature,
      factors.snowfall,
      factors.windSpeed,
      factors.visibility,
      factors.windGust,
      factors.precipitation,
    ]

    const available = required.filter(isValid).length

    return Math.round(
      (available / required.length) * 100
    )
  }

  // ----------------------------------------------------
  // CONTRIBUTING WEATHER FACTORS
  // ----------------------------------------------------

  getContributingFactors(
    factors: RiskFactors
  ): RiskFactor[] {
    const entries: Array<{
      key: keyof typeof FACTOR_WEIGHTS
      name: string
      value: number | null
      unit: string
      severity: (value: number) => number
    }> = [
      {
        key: 'temperature',
        name: 'Low temperature',
        value: factors.temperature,
        unit: '°C',
        severity: temperatureSeverity,
      },
      {
        key: 'snowfall',
        name: 'Forecast snowfall',
        value: factors.snowfall,
        unit: 'cm / 24h',
        severity: snowfallSeverity,
      },
      {
        key: 'windSpeed',
        name: 'Sustained wind',
        value: factors.windSpeed,
        unit: 'km/h',
        severity: windSeverity,
      },
      {
        key: 'visibility',
        name: 'Reduced visibility',
        value: factors.visibility,
        unit: 'km',
        severity: visibilitySeverity,
      },
      {
        key: 'windGust',
        name: 'Wind gusts',
        value: factors.windGust,
        unit: 'km/h',
        severity: gustSeverity,
      },
      {
        key: 'precipitation',
        name: 'Forecast precipitation',
        value: factors.precipitation,
        unit: 'mm / 24h',
        severity: precipitationSeverity,
      },
    ]

    // Only variables actually returned by the provider
    // participate in the calculation.
    const available = entries.filter(
      entry => isValid(entry.value)
    )

    const availableWeight = available.reduce(
      (sum, entry) => sum + FACTOR_WEIGHTS[entry.key],
      0
    )

    if (availableWeight <= 0) {
      return []
    }

    return available
      .map(entry => {
        const value = entry.value as number
        const severityScore = entry.severity(value)

        const normalizedWeight =
          FACTOR_WEIGHTS[entry.key] / availableWeight

        const contribution =
          severityScore * normalizedWeight

        return {
          name: entry.name,
          value,
          unit: entry.unit,
          weight: FACTOR_WEIGHTS[entry.key],
          severityScore,

          contribution: Number(
            contribution.toFixed(2)
          ),

          impact:
            severityScore >= 60
              ? 'high' as const
              : severityScore >= 20
                ? 'medium' as const
                : 'low' as const,
        }
      })
      .sort(
        (a, b) =>
          b.contribution - a.contribution
      )
  }

  // ----------------------------------------------------
  // EVIDENCE
  // ----------------------------------------------------

  buildEvidence(
    factors: RiskFactors,
    metadata: RiskMetadata = {}
  ): Evidence[] {
    const source =
      metadata.source || 'Open-Meteo forecast model'

    const timestamp =
      metadata.retrievedAt || new Date().toISOString()

    const makeEvidence = (
      name: string,
      value: number | null,
      unit: string
    ): Evidence => ({
      source,

      value: isValid(value)
        ? `${name}: ${value.toFixed(1)} ${unit}`
        : `${name}: unavailable`,

      timestamp,

      // Forecast-model evidence is not an official alert.
      verified: false,

      type: 'forecast',
    })

    return [
      makeEvidence(
        'Minimum forecast temperature',
        factors.temperature,
        '°C'
      ),

      makeEvidence(
        '24-hour forecast snowfall',
        factors.snowfall,
        'cm'
      ),

      makeEvidence(
        'Maximum forecast sustained wind',
        factors.windSpeed,
        'km/h'
      ),

      makeEvidence(
        'Minimum forecast visibility',
        factors.visibility,
        'km'
      ),

      makeEvidence(
        'Maximum forecast wind gust',
        factors.windGust,
        'km/h'
      ),

      makeEvidence(
        '24-hour forecast precipitation',
        factors.precipitation,
        'mm'
      ),
    ]
  }

  // ----------------------------------------------------
  // FINAL SCORE CALCULATION
  // ----------------------------------------------------

  calculateRiskScore(
    factors: RiskFactors,
    metadata: RiskMetadata = {}
  ): RiskAssessment {
    const contributingFactors =
      this.getContributingFactors(factors)

    if (!contributingFactors.length) {
      throw new Error(
        'Cannot calculate a risk score because all required weather values are unavailable.'
      )
    }

    const totalWeight = contributingFactors.reduce(
      (sum, factor) => sum + factor.weight,
      0
    )

    if (totalWeight <= 0) {
      throw new Error(
        'Invalid risk-engine factor weights.'
      )
    }

    const weightedTotal = contributingFactors.reduce(
      (sum, factor) =>
        sum + factor.severityScore * factor.weight,
      0
    )

    // Normalize the score when some data is missing.
    const score = clamp(
      Math.round(weightedTotal / totalWeight)
    )

    const level = this.getRiskLevel(score)

    const dataCompleteness =
      this.calculateDataCompleteness(factors)

    const retrievedAt =
      metadata.retrievedAt || new Date().toISOString()

    const forecastValidAt =
      metadata.forecastValidAt || ''

    const limitations = [
      'This is a rule-based weather-exposure indicator, not an officially issued disaster warning.',
      'The thresholds have not been calibrated against an independently validated local disaster-impact dataset.',
      'Weather forecasts cannot confirm avalanche stability, landslides, road closures, infrastructure damage or emergency-service availability.',
      'Data completeness represents the availability of input variables. It is not a statistically validated probability that this score is correct.',
    ]

    if (dataCompleteness < 100) {
      limitations.push(
        'Some weather inputs were unavailable. The score was calculated using only available input variables.'
      )
    }

    if (!forecastValidAt) {
      limitations.push(
        'A provider forecast-valid timestamp was not supplied.'
      )
    }

    return {
      score,
      level,

      contributingFactors,

      evidence: this.buildEvidence(
        factors,
        metadata
      ),

      forecastPeriod: 'Next 24 hours',

      dataCompleteness,

      // Backwards-compatible name.
      // The UI should display this as data completeness,
      // not prediction confidence.
      confidenceLevel: dataCompleteness,

      lastUpdated: retrievedAt,

      forecastValidAt,

      modelVersion: this.VERSION,

      limitations,
    }
  }
}

export const riskEngine = new RiskEngine()

export default riskEngine
