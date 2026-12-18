// AI-Powered Winter Risk Engine
// Explainable, configurable risk assessment using weighted rule-based model

export interface RiskFactors {
  temperature: number
  snowfall: number
  windSpeed: number
  visibility: number
  precipitation: number
  windGust: number
  cloudCover: number
}

export interface RiskAssessment {
  score: number
  level: RiskLevel
  contributingFactors: RiskFactor[]
  evidence: Evidence[]
  forecastPeriod: string
  confidenceLevel: number
  lastUpdated: string
  dataCompleteness: number
  limitations: string[]
  modelVersion: string
}

export type RiskLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL'

export interface RiskFactor {
  name: string
  value: number
  weight: number
  contribution: number
  impact: 'high' | 'medium' | 'low'
}

export interface Evidence {
  source: string
  value: string
  timestamp: string
  verified: boolean
  type: 'observation' | 'forecast' | 'model'
}

// Risk score thresholds
export const RISK_THRESHOLDS = {
  LOW: 25,
  MODERATE: 50,
  HIGH: 75,
  CRITICAL: 100,
}

// Risk factor weights (configurable for MVP)
const FACTOR_WEIGHTS = {
  temperature: 0.25,
  snowfall: 0.25,
  windSpeed: 0.20,
  visibility: 0.15,
  windGust: 0.10,
  precipitation: 0.05,
}

export class RiskEngine {
  private readonly VERSION = '1.0.0'
  private readonly RISK_LEVELS: Record<number, RiskLevel> = {
    0: 'LOW', 25: 'LOW', 50: 'MODERATE', 75: 'HIGH', 100: 'CRITICAL',
  }

  // Calculate risk score from weather data
  calculateRiskScore(factors: RiskFactors): RiskAssessment {
    const score = this.computeWeightedScore(factors)
    const level = this.getRiskLevel(score)
    const contributingFactors = this.getContributingFactors(factors)
    const evidence = this.buildEvidence(factors)
    const confidence = this.calculateConfidence(factors)
    const dataCompleteness = this.calculateDataCompleteness(factors)
    const limitations = this.getIdentifiedLimitations(factors)

    return {
      score: Math.round(score),
      level,
      contributingFactors,
      evidence,
      forecastPeriod: 'Next 24-48 hours',
      confidenceLevel: Math.round(confidence),
      lastUpdated: new Date().toISOString(),
      dataCompleteness: Math.round(dataCompleteness),
      limitations,
      modelVersion: this.VERSION,
    }
  }

  // Compute weighted score (0-100)
  private computeWeightedScore(factors: RiskFactors): number {
    let totalScore = 0

    // Temperature scoring (0-25 points)
    const tempScore = this.calculateTemperatureScore(factors.temperature)
    totalScore += tempScore * FACTOR_WEIGHTS.temperature

    // Snowfall scoring (0-25 points)
    const snowScore = this.calculateSnowfallScore(factors.snowfall)
    totalScore += snowScore * FACTOR_WEIGHTS.snowfall

    // Wind speed scoring (0-20 points)
    const windScore = this.calculateWindScore(factors.windSpeed, factors.windGust)
    totalScore += windScore * FACTOR_WEIGHTS.windSpeed

    // Visibility scoring (0-15 points)
    const visScore = this.calculateVisibilityScore(factors.visibility)
    totalScore += visScore * FACTOR_WEIGHTS.visibility

    // Wind gust contribution (0-10 points)
    const gustScore = this.calculateWindGustScore(factors.windGust)
    totalScore += gustScore * FACTOR_WEIGHTS.windGust

    // Precipitation contribution (0-5 points)
    const precScore = this.calculatePrecipitationScore(factors.precipitation)
    totalScore += precScore * FACTOR_WEIGHTS.precipitation

    return Math.min(Math.round(totalScore), 100)
  }

  // Temperature scoring
  private calculateTemperatureScore(temp: number): number {
    if (temp <= -20) return 100
    if (temp <= -15) return 80
    if (temp <= -10) return 60
    if (temp <= -5) return 40
    if (temp <= 0) return 20
    return 0
  }

  // Snowfall scoring
  private calculateSnowfallScore(snowfall: number): number {
    if (snowfall >= 25) return 100
    if (snowfall >= 20) return 80
    if (snowfall >= 15) return 60
    if (snowfall >= 10) return 40
    if (snowfall >= 5) return 20
    return 0
  }

  // Wind speed and gust scoring
  private calculateWindScore(windSpeed: number, windGust: number): number {
    // Consider both sustained wind and gusts
    const maxWind = Math.max(windSpeed, windGust)
    if (maxWind >= 80) return 100
    if (maxWind >= 60) return 80
    if (maxWind >= 40) return 60
    if (maxWind >= 25) return 40
    if (maxWind >= 15) return 20
    return 0
  }

  // Wind gust specific scoring
  private calculateWindGustScore(windGust: number): number {
    if (windGust >= 100) return 100
    if (windGust >= 80) return 80
    if (windGust >= 60) return 60
    if (windGust >= 45) return 40
    return 0
  }

  // Visibility scoring
  private calculateVisibilityScore(visibility: number): number {
    if (visibility <= 0.5) return 100
    if (visibility <= 1) return 80
    if (visibility <= 2) return 60
    if (visibility <= 5) return 40
    if (visibility <= 10) return 20
    return 0
  }

  // Precipitation scoring
  private calculatePrecipitationScore(precipitation: number): number {
    if (precipitation >= 50) return 100
    if (precipitation >= 40) return 80
    if (precipitation >= 30) return 60
    if (precipitation >= 20) return 40
    if (precipitation >= 10) return 20
    return 0
  }

  // Get risk level from score
  getRiskLevel(score: number): RiskLevel {
    if (score <= RISK_THRESHOLDS.LOW) return 'LOW'
    if (score <= RISK_THRESHOLDS.MODERATE) return 'MODERATE'
    if (score <= RISK_THRESHOLDS.HIGH) return 'HIGH'
    return 'CRITICAL'
  }

  // Get contributing factors with details
  getContributingFactors(factors: RiskFactors): RiskFactor[] {
    const factorsList: RiskFactor[] = []

    const tempScore = this.calculateTemperatureScore(factors.temperature)
    if (tempScore > 20) {
      factorsList.push({
        name: 'Extreme Cold',
        value: factors.temperature,
        weight: FACTOR_WEIGHTS.temperature,
        contribution: Math.round(tempScore * FACTOR_WEIGHTS.temperature),
        impact: factors.temperature <= -15 ? 'high' : 'medium',
      })
    }

    const snowScore = this.calculateSnowfallScore(factors.snowfall)
    if (snowScore > 20) {
      factorsList.push({
        name: 'Heavy Snowfall',
        value: factors.snowfall,
        weight: FACTOR_WEIGHTS.snowfall,
        contribution: Math.round(snowScore * FACTOR_WEIGHTS.snowfall),
        impact: factors.snowfall >= 20 ? 'high' : 'medium',
      })
    }

    const windScore = this.calculateWindScore(factors.windSpeed, factors.windGust)
    if (windScore > 20) {
      factorsList.push({
        name: 'High Winds',
        value: factors.windSpeed,
        weight: FACTOR_WEIGHTS.windSpeed,
        contribution: Math.round(windScore * FACTOR_WEIGHTS.windSpeed),
        impact: factors.windSpeed >= 60 ? 'high' : 'medium',
      })
    }

    const visScore = this.calculateVisibilityScore(factors.visibility)
    if (visScore > 20) {
      factorsList.push({
        name: 'Low Visibility',
        value: factors.visibility,
        weight: FACTOR_WEIGHTS.visibility,
        contribution: Math.round(visScore * FACTOR_WEIGHTS.visibility),
        impact: factors.visibility <= 1 ? 'high' : 'medium',
      })
    }

    const gustScore = this.calculateWindGustScore(factors.windGust)
    if (gustScore > 40) {
      factorsList.push({
        name: 'Wind Gusts',
        value: factors.windGust,
        weight: FACTOR_WEIGHTS.windGust,
        contribution: Math.round(gustScore * FACTOR_WEIGHTS.windGust),
        impact: factors.windGust >= 80 ? 'high' : 'medium',
      })
    }

    const precScore = this.calculatePrecipitationScore(factors.precipitation)
    if (precScore > 20) {
      factorsList.push({
        name: 'Precipitation',
        value: factors.precipitation,
        weight: FACTOR_WEIGHTS.precipitation,
        contribution: Math.round(precScore * FACTOR_WEIGHTS.precipitation),
        impact: factors.precipitation >= 40 ? 'high' : 'medium',
      })
    }

    // Sort by contribution
    return factorsList.sort((a, b) => b.contribution - a.contribution)
  }

  // Build evidence list
  buildEvidence(factors: RiskFactors): Evidence[] {
    const evidence: Evidence[] = []

    evidence.push({
      source: 'Open-Meteo API',
      value: `Temperature: ${factors.temperature}°C`,
      timestamp: new Date().toISOString(),
      verified: true,
      type: 'observation',
    })

    evidence.push({
      source: 'Open-Meteo API',
      value: `Snowfall: ${factors.snowfall} cm`,
      timestamp: new Date().toISOString(),
      verified: true,
      type: 'observation',
    })

    evidence.push({
      source: 'Open-Meteo API',
      value: `Wind Speed: ${factors.windSpeed} km/h`,
      timestamp: new Date().toISOString(),
      verified: true,
      type: 'observation',
    })

    evidence.push({
      source: 'Open-Meteo API',
      value: `Visibility: ${factors.visibility} km`,
      timestamp: new Date().toISOString(),
      verified: true,
      type: 'observation',
    })

    if (factors.windGust > 0) {
      evidence.push({
        source: 'Open-Meteo API',
        value: `Wind Gusts: ${factors.windGust} km/h`,
        timestamp: new Date().toISOString(),
        verified: true,
        type: 'forecast',
      })
    }

    if (factors.precipitation > 0) {
      evidence.push({
        source: 'Open-Meteo API',
        value: `Precipitation: ${factors.precipitation} mm`,
        timestamp: new Date().toISOString(),
        verified: true,
        type: 'observation',
      })
    }

    return evidence
  }

  // Calculate confidence based on data quality
  calculateConfidence(factors: RiskFactors): number {
    let confidence = 70 // Base confidence

    // Add confidence for complete data
    if (factors.temperature !== undefined) confidence += 5
    if (factors.snowfall !== undefined) confidence += 5
    if (factors.windSpeed !== undefined) confidence += 5
    if (factors.visibility !== undefined) confidence += 5
    if (factors.windGust !== undefined) confidence += 5
    if (factors.precipitation !== undefined) confidence += 5

    return Math.min(confidence, 95)
  }

  // Calculate data completeness percentage
  calculateDataCompleteness(factors: RiskFactors): number {
    const fields = [
      factors.temperature,
      factors.snowfall,
      factors.windSpeed,
      factors.visibility,
      factors.windGust,
      factors.precipitation,
    ]
    const complete = fields.filter((f) => f !== undefined).length
    return (complete / 6) * 100
  }

  // Identify limitations
  getIdentifiedLimitations(factors: RiskFactors): string[] {
    const limitations: string[] = []

    if (factors.temperature === undefined) limitations.push('Temperature data missing')
    if (factors.snowfall === undefined) limitations.push('Snowfall data missing')
    if (factors.windSpeed === undefined) limitations.push('Wind data missing')
    if (factors.visibility === undefined) limitations.push('Visibility data missing')

    if (limitations.length === 0) {
      limitations.push('All critical data points available')
    }

    return limitations
  }

  // Get risk level color
  getRiskColor(level: RiskLevel): string {
    switch (level) {
      case 'LOW': return '#4caf50' // Green
      case 'MODERATE': return '#ffc107' // Yellow
      case 'HIGH': return '#ff9800' // Orange
      case 'CRITICAL': return '#f44336' // Red
      default: return '#9e9e9e' // Gray
    }
  }

  // Get risk level background color
  getRiskBgColor(level: RiskLevel): string {
    switch (level) {
      case 'LOW': return '#e8f5e9'
      case 'MODERATE': return '#fffde7'
      case 'HIGH': return '#fff3e0'
      case 'CRITICAL': return '#ffebee'
      default: return '#f5f5f5'
    }
  }

  // Get risk level text color
  getRiskTextColor(level: RiskLevel): string {
    switch (level) {
      case 'LOW': return '#2e7d32'
      case 'MODERATE': return '#f57f17'
      case 'HIGH': return '#ef6c00'
      case 'CRITICAL': return '#c62828'
      default: return '#424242'
    }
  }

  // Convert risk level to label
  levelToLabel(level: RiskLevel): string {
    return `${level} RISK`
  }

  // Get risk level description
  getLevelDescription(level: RiskLevel): string {
    switch (level) {
      case 'LOW':
        return 'Minimal winter impact expected. Travel conditions are generally safe.'
      case 'MODERATE':
        return 'Some winter disruptions likely. Exercise caution during travel.'
      case 'HIGH':
        return 'Significant winter conditions expected. Limit non-essential travel.'
      case 'CRITICAL':
        return 'Severe winter emergency conditions. Avoid travel unless essential.'
      default:
        return 'Unknown risk level. Monitor official advisories.'
    }
  }
}

// Export singleton instance
export const riskEngine = new RiskEngine()
