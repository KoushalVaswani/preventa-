import React, { useState, useEffect, useCallback } from 'react'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { useLocation } from '../contexts/LocationContext'
import { weatherAPI, WeatherData as WeatherDataType } from '../services/api'
import KpiCard from '../components/KpiCard'
import WeatherCard from '../components/WeatherCard'
import LiveClock from '../components/LiveClock'
import { fetchComprehensiveWeather, ProviderStatus } from '../services/providerManager'

interface WeatherData extends WeatherDataType {
  apparentTemperature?: number
  cloudCover?: number
  pressure?: number
  isDay?: boolean
  sunrise?: string
  sunset?: string
  windGusts?: number
  minTemperature?: number
  maxTemperature?: number
  maxWindSpeed?: number
  dominantWindDirection?: string
}

interface ProviderStatus {
  name: string
  status: 'connected' | 'error' | 'unavailable' | 'unknown'
  lastSuccessfulFetch: string | null
  dataTimestamp: string | null
  errorMessage: string | null
}

interface RiskZone {
  id: string
  name: string
  lat: number
  lon: number
  riskScore: number
  riskLevel: string
  lastUpdated: string
}

const Dashboard: React.FC = () => {
  const { location } = useLocation()
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null)
  const [providerStatus, setProviderStatus] = useState<ProviderStatus[]>([])
  const [riskZones, setRiskZones] = useState<RiskZone[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const hourlyForecastData = [
    { time: '00:00', snowfall: 0, temperature: -5, windSpeed: 15 },
    { time: '04:00', snowfall: 0, temperature: -6, windSpeed: 18 },
    { time: '08:00', snowfall: 5, temperature: -4, windSpeed: 22 },
    { time: '12:00', snowfall: 7, temperature: -3, windSpeed: 25 },
    { time: '16:00', snowfall: 6, temperature: -4, windSpeed: 20 },
    { time: '20:00', snowfall: 4, temperature: -5, windSpeed: 17 },
    { time: '24:00', snowfall: 2, temperature: -6, windSpeed: 14 },
  ]

  const fetchWeatherData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const weatherRes = await weatherAPI.getCurrentWeather(location.lat, location.lon)
      setWeatherData({
        temperature: weatherRes.data.temperature,
        windSpeed: weatherRes.data.windSpeed,
        windDirection: weatherRes.data.windDirection ? `${weatherRes.data.windDirection}°` : 'NW',
        humidity: weatherRes.data.humidity,
        visibility: weatherRes.data.visibility,
        condition: weatherRes.data.condition,
        snowfall: weatherRes.data.snowfall,
        rain: weatherRes.data.rain,
        precipitation: weatherRes.data.precipitation,
        weatherCode: weatherRes.data.weatherCode,
        lastUpdated: weatherRes.data.lastUpdated,
        dataSource: weatherRes.data.dataSource,
      })
      setLastUpdated(new Date().toLocaleTimeString('en-IN', { hour12: false }))
      setError(null)
    } catch (err) {
      console.error('Failed to fetch weather:', err)
      setError('Weather API unavailable. Showing cached data.')
    } finally {
      setLoading(false)
    }
  }, [location])

  const fetchRiskZones = useCallback(async () => {
    try {
      // Using mock data for risk zones since backend is not available
      setRiskZones([
        { id: '1', name: 'Gulmarg Region', lat: 34.0594, lon: 74.3000, riskScore: 85, riskLevel: 'CRITICAL', lastUpdated: '1 hour ago' },
        { id: '2', name: 'Drass Valley', lat: 34.3500, lon: 75.9167, riskScore: 82, riskLevel: 'CRITICAL', lastUpdated: '1 hour ago' },
        { id: '3', name: 'Rohtang Pass', lat: 32.2767, lon: 77.0589, riskScore: 78, riskLevel: 'HIGH', lastUpdated: '2 hours ago' },
      ])
    } catch (err) {
      setRiskZones([])
    }
  }, [])

  useEffect(() => {
    fetchWeatherData()
    fetchRiskZones()
  }, [fetchWeatherData, fetchRiskZones])

  // Auto-refresh every 5 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      if (!isRefreshing) {
        fetchWeatherData()
      }
    }, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [fetchWeatherData, isRefreshing])

  // Provider health check every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      // Check provider status (simulated - in production would check actual API health)
      setProviderStatus([
        {
          name: 'Open-Meteo',
          status: 'connected',
          lastSuccessfulFetch: weatherData?.lastUpdated || null,
          dataTimestamp: weatherData?.lastUpdated || null,
          errorMessage: null
        },
        {
          name: 'India Meteorological Department',
          status: 'unknown',
          lastSuccessfulFetch: null,
          dataTimestamp: null,
          errorMessage: 'Authentication required. Access limited.'
        }
      ])
    }, 30 * 1000)
    return () => clearInterval(interval)
  }, [weatherData?.lastUpdated])

  const handleRefresh = () => {
    setIsRefreshing(true)
    fetchWeatherData().finally(() => setIsRefreshing(false))
  }

  if (loading && !weatherData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-accent border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-400">Loading PREVENTA Intelligence...</p>
        </div>
      </div>
    )
  }

  const showStaleData = !loading && !error && !weatherData?.lastUpdated

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
        <div className="flex-1">
          <div className="flex items-center space-x-4 mb-2">
            <h1 className="text-3xl font-bold text-white">Winter Intelligence Dashboard</h1>
            <LiveClock />
          </div>
          <p className="text-gray-400 text-sm">
            Real-time weather, risk analysis, and emergency response data for {location.name}, {location.state}
          </p>
        </div>
        <div className="flex items-center space-x-4 flex-shrink-0">
          {/* Provider Status */}
          <div className="hidden lg:flex items-center space-x-2 px-3 py-1.5 bg-navy-dark rounded-lg border border-navy-medium">
            <div className="flex items-center space-x-1.5">
              <div className={`w-2 h-2 rounded-full ${providerStatus.find(p => p.name === 'Open-Meteo')?.status === 'connected' ? 'bg-green-500' : 'bg-gray-500'}`}></div>
              <span className="text-xs text-gray-400">Open-Meteo</span>
            </div>
            <div className="w-px h-4 bg-navy-light"></div>
            <div className="flex items-center space-x-1.5">
              <div className={`w-2 h-2 rounded-full ${providerStatus.find(p => p.name === 'India Meteorological Department')?.status === 'connected' ? 'bg-green-500' : 'bg-yellow-500'}`}></div>
              <span className="text-xs text-gray-400">IMD</span>
            </div>
          </div>
          <div className={`flex items-center space-x-2 px-4 py-2 rounded-lg ${error ? 'bg-red-900/30' : 'bg-green-900/30'}`}>
            <div className={`w-2 h-2 rounded-full ${error ? 'bg-red-500' : 'bg-green-500'} ${!error && !isRefreshing ? 'animate-pulse' : ''}`}></div>
            <span className={`text-xs ${error ? 'text-red-400' : 'text-green-400'}`}>
              {error ? 'API ERROR' : lastUpdated ? `LIVE: ${lastUpdated}` : 'STALE DATA'}
            </span>
          </div>
          {isRefreshing && <div className="w-4 h-4 border-2 border-cyan-accent border-t-transparent rounded-full animate-spin"></div>}
          <button onClick={handleRefresh} className="px-4 py-2 bg-cyan-900/30 hover:bg-cyan-900/50 text-cyan-accent border border-cyan-accent/50 rounded-lg text-sm font-medium transition-all">
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-700/50 rounded-lg p-4">
          <p className="text-red-400 font-medium">{error}</p>
          <p className="text-sm text-gray-400 mt-1">Weather API is unavailable. Data may be stale.</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <KpiCard
          title="Critical Risk Zones"
          value={riskZones.filter(z => z.riskScore >= 76).length}
          trend={riskZones.filter(z => z.riskScore >= 76).length > 0 ? 'up' : 'neutral'}
          trendValue={riskZones.filter(z => z.riskScore >= 76).length > 0 ? '2' : '0'}
          color="red"
          icon={<svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>}
        />
        <KpiCard
          title="Blocked Roads"
          value={12}
          trend="up"
          trendValue="3"
          color="orange"
          icon={<svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>}
        />
        <KpiCard
          title="Available Emergency Camps"
          value={45}
          trend="neutral"
          color="green"
          icon={<svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>}
        />
        <KpiCard
          title="Active Clearance Ops"
          value={8}
          trend="up"
          trendValue="2"
          color="cyan"
          icon={<svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>}
        />
        <KpiCard
          title="Snow Accumulation"
          value={weatherData?.snowfall ?? 0}
          subtitle="cm"
          trend={weatherData?.snowfall && weatherData.snowfall > 20 ? 'up' : 'neutral'}
          trendValue={weatherData?.snowfall ? `${weatherData.snowfall}` : 'N/A'}
          color="ice"
          icon={<svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" /></svg>}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          {weatherData && <WeatherCard data={weatherData} />}
          <div className="mt-4 flex items-center justify-center space-x-2 text-xs text-gray-500">
            <span>Source: Open-Meteo API</span>
            <span>•</span>
            <span>Last: {lastUpdated || 'N/A'}</span>
          </div>
        </div>

        <div className="lg:col-span-2 bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
          <h3 className="text-lg font-semibold text-white mb-4">24-Hour Forecast</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={hourlyForecastData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="time" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip contentStyle={{ backgroundColor: '#112240', border: '1px solid #233554', borderRadius: '8px' }} itemStyle={{ color: '#00bcd4' }} />
              <Legend />
              <Line type="monotone" dataKey="snowfall" name="Snowfall (cm)" stroke="#00bcd4" strokeWidth={2} />
              <Line type="monotone" dataKey="temperature" name="Temp (°C)" stroke="#f44336" strokeWidth={2} />
              <Line type="monotone" dataKey="windSpeed" name="Wind (km/h)" stroke="#ff9800" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
          <h3 className="text-lg font-semibold text-white mb-4">Highest Risk Zones in {location.state}</h3>
          <div className="space-y-4">
            {riskZones.slice(0, 3).map((zone) => (
              <div key={zone.id} className="flex items-center justify-between p-4 bg-navy-dark/30 rounded-lg border-l-4 border-red-500">
                <div>
                  <h4 className="text-white font-medium">{zone.name}</h4>
                  <p className="text-gray-400 text-sm">Last updated: {zone.lastUpdated}</p>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <p className="text-2xl font-bold text-red-400">{zone.riskScore}</p>
                    <p className="text-xs text-gray-400 uppercase">{zone.riskLevel}</p>
                  </div>
                  <div className={`w-3 h-3 rounded-full ${zone.riskScore >= 76 ? 'bg-red-500 animate-pulse' : zone.riskScore >= 51 ? 'bg-orange-500' : 'bg-yellow-500'}`}></div>
                </div>
              </div>
            ))}
          </div>
          <button className="w-full mt-4 py-2 bg-cyan-900/30 hover:bg-cyan-900/50 text-cyan-accent rounded-lg transition-colors text-sm font-medium">
            View All Risk Zones
          </button>
        </div>

        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
          <h3 className="text-lg font-semibold text-white mb-4">Active Clearance Operations</h3>
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="p-4 bg-navy-dark/30 rounded-lg">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-white font-medium">Road {100 + i} - Section {i * 2}-{i * 2 + 1}</p>
                    <p className="text-gray-400 text-sm">Priority: {i <= 2 ? 'High' : 'Medium'}</p>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    i === 1 ? 'bg-green-900/30 text-green-400' :
                    i === 2 ? 'bg-yellow-900/30 text-yellow-400' :
                    'bg-blue-900/30 text-blue-400'
                  }`}>
                    {i === 1 ? 'Completed' : i === 2 ? 'In Progress' : 'Assigned'}
                  </span>
                </div>
                <div className="mt-2">
                  <div className="w-full bg-navy-dark rounded-full h-2">
                    <div className={`h-2 rounded-full ${i === 1 ? 'bg-green-500' : i === 2 ? 'bg-yellow-500' : 'bg-blue-500'}`} style={{ width: `${i * 25}%` }}></div>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    {i === 1 ? 'Clearance completed' : i === 2 ? 'Team #3 actively clearing' : 'Team #2 assigned'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Provider Status & Data Freshness */}
      <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-4 border border-navy-medium/50">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${providerStatus.find(p => p.name === 'Open-Meteo')?.status === 'connected' ? 'bg-green-500 animate-pulse' : 'bg-gray-500'}`}></div>
                <span className="text-sm text-gray-300 font-medium">Open-Meteo</span>
              </div>
              <span className="text-xs text-gray-400">
                {providerStatus.find(p => p.name === 'Open-Meteo')?.lastSuccessfulFetch 
                  ? `Last: ${new Date(providerStatus.find(p => p.name === 'Open-Meteo')!.lastSuccessfulFetch!).toLocaleTimeString('en-IN', { hour12: false })}` 
                  : 'Last: N/A'}
              </span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${providerStatus.find(p => p.name === 'India Meteorological Department')?.status === 'connected' ? 'bg-green-500 animate-pulse' : providerStatus.find(p => p.name === 'India Meteorological Department')?.status === 'unknown' ? 'bg-yellow-500' : 'bg-gray-500'}`}></div>
                <span className="text-sm text-gray-300 font-medium">India Meteorological Department</span>
              </div>
              <span className="text-xs text-gray-400">
                {providerStatus.find(p => p.name === 'India Meteorological Department')?.status === 'connected' 
                  ? 'Connected' 
                  : 'Authentication Required'}
              </span>
            </div>
          </div>
          <div className="flex items-center space-x-4 text-xs">
            <div className="text-right">
              <p className="text-gray-400">Source</p>
              <p className="text-cyan-accent font-medium">{weatherData?.dataSource || 'Open-Meteo API'}</p>
            </div>
            <div className="text-right">
              <p className="text-gray-400">Location</p>
              <p className="text-white font-medium">{location.name} ({location.lat.toFixed(2)}, {location.lon.toFixed(2)})</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
        <h3 className="text-lg font-semibold text-white mb-4">Recent Emergency Alerts for {location.state}</h3>
        <div className="space-y-3">
          {[
            { time: '2 hours ago', level: 'Critical', message: 'Road Blockage Alert: Highway 101 - Section 4-5 completely blocked by snow', location: 'Gulmarg Region' },
            { time: '3 hours ago', level: 'High', message: 'Extreme Wind Advisory: Wind speeds expected to reach 80 km/h with snow', location: 'Drass Valley' },
            { time: '5 hours ago', level: 'Moderate', message: 'Temperature Warning: Wind chill expected to drop below -20°C', location: 'Rohtang Pass' },
          ].map((alert, idx) => (
            <div key={idx} className="flex items-start p-3 bg-navy-dark/30 rounded-lg border-l-4 border-red-500">
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 text-sm">{alert.time}</span>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    alert.level === 'Critical' ? 'bg-red-900/30 text-red-400' :
                    alert.level === 'High' ? 'bg-orange-900/30 text-orange-400' :
                    'bg-yellow-900/30 text-yellow-400'
                  }`}>{alert.level}</span>
                </div>
                <p className="text-gray-300 mt-2">{alert.message}</p>
                <p className="text-cyan-accent text-xs mt-1">Location: {alert.location}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default Dashboard
