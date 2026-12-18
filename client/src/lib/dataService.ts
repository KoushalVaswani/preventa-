// Centralized data service with caching and real-time synchronization
import { weatherAPI, riskAPI, campsAPI, roadsAPI, servicesAPI } from '../services/api'
import { INDIA_LOCATIONS, DEFAULT_LOCATION } from './locations'
import type { Location } from './locations'

// Cache structure for data management
interface CacheEntry<T> {
  data: T
  timestamp: number
  ttl: number // Time to live in milliseconds
}

class CacheManager {
  private cache: Map<string, CacheEntry<any>> = new Map()
  private readonly DEFAULT_TTL = 5 * 60 * 1000 // 5 minutes

  get<T>(key: string): T | null {
    const entry = this.cache.get(key)
    if (!entry) return null

    const now = Date.now()
    if (now - entry.timestamp > entry.ttl) {
      this.cache.delete(key)
      return null
    }

    return entry.data
  }

  set<T>(key: string, data: T, ttl: number = this.DEFAULT_TTL): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl,
    })
  }

  invalidate(key: string): void {
    this.cache.delete(key)
  }

  invalidateAll(): void {
    this.cache.clear()
  }
}

const cache = new CacheManager()

// Weather service with Open-Meteo integration
export class WeatherService {
  async getCurrentWeather(lat: number, lon: number) {
    const cacheKey = `weather-current-${lat}-${lon}`
    const cached = cache.get(cacheKey)
    if (cached) return cached

    try {
      const response = await weatherAPI.getCurrentWeather(lat, lon)
      cache.set(cacheKey, response.data, 300000) // 5 minutes TTL
      return response.data
    } catch (error) {
      console.error('Error fetching current weather:', error)
      // Return cached data or null
      return null
    }
  }

  async getHourlyForecast(lat: number, lon: number) {
    const cacheKey = `weather-hourly-${lat}-${lon}`
    const cached = cache.get(cacheKey)
    if (cached) return cached

    try {
      const response = await weatherAPI.getHourlyForecast(lat, lon)
      cache.set(cacheKey, response.data, 300000)
      return response.data
    } catch (error) {
      console.error('Error fetching hourly forecast:', error)
      return null
    }
  }

  async getDailyForecast(lat: number, lon: number) {
    const cacheKey = `weather-daily-${lat}-${lon}`
    const cached = cache.get(cacheKey)
    if (cached) return cached

    try {
      const response = await weatherAPI.getDailyForecast(lat, lon)
      cache.set(cacheKey, response.data, 300000)
      return response.data
    } catch (error) {
      console.error('Error fetching daily forecast:', error)
      return null
    }
  }

  async getSnowfallForecast(lat: number, lon: number) {
    const cacheKey = `weather-snowfall-${lat}-${lon}`
    const cached = cache.get(cacheKey)
    if (cached) return cached

    try {
      const response = await weatherAPI.getSnowfallForecast(lat, lon)
      cache.set(cacheKey, response.data, 300000)
      return response.data
    } catch (error) {
      console.error('Error fetching snowfall forecast:', error)
      return null
    }
  }

  // Force refresh (clear cache and fetch fresh data)
  async forceRefresh(lat: number, lon: number) {
    cache.invalidateAll()
    return {
      current: await this.getCurrentWeather(lat, lon),
      hourly: await this.getHourlyForecast(lat, lon),
      daily: await this.getDailyForecast(lat, lon),
    }
  }
}

// Risk service with explainable calculations
export class RiskService {
  async getRiskAssessment(lat: number, lon: number, radius: number = 10) {
    const cacheKey = `risk-${lat}-${lon}-${radius}`
    const cached = cache.get(cacheKey)
    if (cached) return cached

    try {
      const response = await riskAPI.getRiskAssessment(lat, lon, radius)
      cache.set(cacheKey, response.data, 300000)
      return response.data
    } catch (error) {
      console.error('Error fetching risk assessment:', error)
      return null
    }
  }

  async getRiskZones() {
    const cacheKey = 'risk-zones'
    const cached = cache.get(cacheKey)
    if (cached) return cached

    try {
      const response = await riskAPI.getRiskZones()
      cache.set(cacheKey, response.data, 300000)
      return response.data
    } catch (error) {
      console.error('Error fetching risk zones:', error)
      return null
    }
  }

  async getRiskHistory(lat: number, lon: number) {
    const cacheKey = `risk-history-${lat}-${lon}`
    const cached = cache.get(cacheKey)
    if (cached) return cached

    try {
      const response = await riskAPI.getRiskHistory(lat, lon)
      cache.set(cacheKey, response.data, 600000) // 10 minutes TTL for history
      return response.data
    } catch (error) {
      console.error('Error fetching risk history:', error)
      return null
    }
  }

  // Calculate risk score based on weather conditions
  calculateRiskScore(temperature: number, snowfall: number, windSpeed: number, visibility: number): number {
    let score = 0

    // Temperature contribution (0-25 points)
    if (temperature < -15) score += 25
    else if (temperature < -10) score += 20
    else if (temperature < -5) score += 15
    else if (temperature < 0) score += 10

    // Snowfall contribution (0-25 points)
    if (snowfall >= 20) score += 25
    else if (snowfall >= 15) score += 20
    else if (snowfall >= 10) score += 15
    else if (snowfall >= 5) score += 10

    // Wind speed contribution (0-25 points)
    if (windSpeed >= 80) score += 25
    else if (windSpeed >= 60) score += 20
    else if (windSpeed >= 40) score += 15
    else if (windSpeed >= 20) score += 10

    // Visibility contribution (0-25 points)
    if (visibility < 0.5) score += 25
    else if (visibility < 1) score += 20
    else if (visibility < 2) score += 15
    else if (visibility < 5) score += 10

    // Cap at 100
    return Math.min(score, 100)
  }

  getRiskLevel(score: number): string {
    if (score <= 25) return 'LOW'
    if (score <= 50) return 'MODERATE'
    if (score <= 75) return 'HIGH'
    return 'CRITICAL'
  }

  getContributingFactors(temperature: number, snowfall: number, windSpeed: number, visibility: number): string[] {
    const factors: string[] = []

    if (temperature < -10) factors.push(`Extreme cold: ${temperature}°C`)
    if (snowfall >= 10) factors.push(`Heavy snowfall: ${snowfall} cm`)
    if (windSpeed >= 60) factors.push(`High winds: ${windSpeed} km/h`)
    if (visibility < 2) factors.push(`Low visibility: ${visibility} km`)

    return factors
  }
}

// Emergency camps service
export class CampsService {
  async getCamps(lat: number, lon: number, radius: number = 20) {
    const cacheKey = `camps-${lat}-${lon}-${radius}`
    const cached = cache.get(cacheKey)
    if (cached) return cached

    try {
      const response = await campsAPI.getCamps(lat, lon, radius)
      cache.set(cacheKey, response.data, 300000)
      return response.data
    } catch (error) {
      console.error('Error fetching camps:', error)
      return null
    }
  }

  async getCampById(id: string) {
    try {
      const response = await campsAPI.getCampById(id)
      return response.data
    } catch (error) {
      console.error('Error fetching camp:', error)
      return null
    }
  }

  async getCampsByType(type: string) {
    try {
      const response = await campsAPI.getCampsByType(type)
      return response.data
    } catch (error) {
      console.error('Error fetching camps by type:', error)
      return null
    }
  }
}

// Road clearance service
export class RoadsService {
  async getRoadConditions(lat: number, lon: number, radius: number = 15) {
    const cacheKey = `roads-${lat}-${lon}-${radius}`
    const cached = cache.get(cacheKey)
    if (cached) return cached

    try {
      const response = await roadsAPI.getRoadConditions(lat, lon, radius)
      cache.set(cacheKey, response.data, 300000)
      return response.data
    } catch (error) {
      console.error('Error fetching road conditions:', error)
      return null
    }
  }

  async getRoadById(id: string) {
    try {
      const response = await roadsAPI.getRoadById(id)
      return response.data
    } catch (error) {
      console.error('Error fetching road:', error)
      return null
    }
  }

  async createClearanceTask(roadId: string, taskId: string, teamId: string, priority: string) {
    try {
      const response = await roadsAPI.createClearanceTask(roadId, taskId, teamId, priority)
      return response.data
    } catch (error) {
      console.error('Error creating task:', error)
      return null
    }
  }

  async updateTaskStatus(taskId: string, status: string) {
    try {
      const response = await roadsAPI.updateTaskStatus(taskId, status)
      return response.data
    } catch (error) {
      console.error('Error updating task status:', error)
      return null
    }
  }

  async getClearanceTasks() {
    try {
      const response = await roadsAPI.getClearanceTasks()
      return response.data
    } catch (error) {
      console.error('Error fetching tasks:', error)
      return null
    }
  }
}

// Emergency services service
export class ServicesService {
  async getEmergencyServices(lat: number, lon: number, type?: string) {
    const cacheKey = `services-${lat}-${lon}${type ? `-${type}` : ''}`
    const cached = cache.get(cacheKey)
    if (cached) return cached

    try {
      const response = await servicesAPI.getEmergencyServices(lat, lon, type)
      cache.set(cacheKey, response.data, 300000)
      return response.data
    } catch (error) {
      console.error('Error fetching services:', error)
      return null
    }
  }

  async getServiceById(id: string) {
    try {
      const response = await servicesAPI.getServiceById(id)
      return response.data
    } catch (error) {
      console.error('Error fetching service:', error)
      return null
    }
  }
}

// Location service
export class LocationService {
  getLocations() {
    return INDIA_LOCATIONS
  }

  getLocation(name: string) {
    return INDIA_LOCATIONS.find((loc) => loc.name.toLowerCase() === name.toLowerCase())
  }

  getLocationsByState(state: string) {
    return INDIA_LOCATIONS.filter((loc) => loc.state.toLowerCase() === state.toLowerCase())
  }

  getStates() {
    return [...new Set(INDIA_LOCATIONS.map((loc) => loc.state))]
  }
}

// Export instances
export const weatherService = new WeatherService()
export const riskService = new RiskService()
export const campsService = new CampsService()
export const roadsService = new RoadsService()
export const servicesService = new ServicesService()
export const locationService = new LocationService()
