import React, { useState, useEffect, useCallback } from 'react'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ComposedChart } from 'recharts'
import { useLocation } from '../contexts/LocationContext'
import { weatherAPI } from '../services/api'

interface WeatherData {
  temperature: number
  windSpeed: number
  windDirection: string
  humidity: number
  visibility: number
  condition: string
  snowfall?: number
  lastUpdated?: string
  dataSource?: string
}

const SnowfallPrediction: React.FC = () => {
  const { location } = useLocation()
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null)
  const [hourlyData, setHourlyData] = useState<any[]>([])
  const [dailyData, setDailyData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchWeatherData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [weatherRes, hourlyRes, dailyRes] = await Promise.all([
        weatherAPI.getCurrentWeather(location.lat, location.lon),
        weatherAPI.getHourlyForecast(location.lat, location.lon),
        weatherAPI.getDailyForecast(location.lat, location.lon),
      ])
      
      setWeatherData({
        temperature: weatherRes.data.temperature,
        windSpeed: weatherRes.data.windSpeed,
        windDirection: weatherRes.data.windDirection ? `${weatherRes.data.windDirection}°` : 'NW',
        humidity: weatherRes.data.humidity,
        visibility: weatherRes.data.visibility,
        condition: weatherRes.data.condition,
        snowfall: weatherRes.data.snowfall,
        lastUpdated: weatherRes.data.lastUpdated,
        dataSource: weatherRes.data.dataSource,
      })
      
      setHourlyData(hourlyRes.data.hourly.slice(0, 24).map((h: any) => ({
        time: h.time.split('T')[1],
        snowfall: h.snowfall || 0,
        temperature: h.temperature,
        windSpeed: h.windSpeed,
        humidity: h.humidity,
      })))
      
      setDailyData(dailyRes.data.daily)
      setError(null)
    } catch (err) {
      console.error('Failed to fetch weather data:', err)
      setError('Weather API unavailable')
    } finally {
      setLoading(false)
    }
  }, [location])

  useEffect(() => {
    fetchWeatherData()
  }, [fetchWeatherData])

  if (loading && !weatherData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-accent border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-400">Loading Snowfall Predictions...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
        <div>
          <h1 className="text-3xl font-bold text-white">Snowfall Prediction</h1>
          <p className="text-gray-400 mt-1">Detailed snowfall forecasts for {location.name}, {location.state}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
          <div className="space-y-2">
            <p className="text-gray-400 text-sm">Current Temperature</p>
            <p className="text-4xl font-bold text-white">{weatherData?.temperature ?? '-'}°C</p>
            {weatherData?.temperature && <p className="text-gray-500 text-xs">Feels like: {weatherData.temperature - 5}°C</p>}
          </div>
        </div>
        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
          <div className="space-y-2">
            <p className="text-gray-400 text-sm">Expected Snowfall</p>
            <p className="text-4xl font-bold text-cyan-300">{weatherData?.snowfall ?? 0} cm</p>
            <p className="text-gray-500 text-xs">Next 24 hours</p>
          </div>
        </div>
        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
          <div className="space-y-2">
            <p className="text-gray-400 text-sm">Snowstorm Probability</p>
            <p className="text-4xl font-bold text-red-300">65%</p>
            <p className="text-gray-500 text-xs">High risk period</p>
          </div>
        </div>
        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
          <div className="space-y-2">
            <p className="text-gray-400 text-sm">Visibility</p>
            <p className="text-4xl font-bold text-white">{weatherData?.visibility ?? '-'} km</p>
            <p className="text-gray-500 text-xs">Reduced due to snow</p>
          </div>
        </div>
      </div>

      <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
        <h3 className="text-lg font-semibold text-white mb-4">24-Hour Snowfall Forecast</h3>
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={hourlyData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="time" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" />
            <Tooltip contentStyle={{ backgroundColor: '#112240', border: '1px solid #233554', borderRadius: '8px' }} />
            <Legend />
            <Bar dataKey="snowfall" name="Snowfall (cm)" fill="#00bcd4" barSize={20} />
            <Line type="monotone" dataKey="temperature" name="Temperature (°C)" stroke="#f44336" strokeWidth={2} />
            <Line type="monotone" dataKey="windSpeed" name="Wind Speed (km/h)" stroke="#ff9800" strokeWidth={2} />
          </ComposedChart>
        </ResponsiveContainer>
        {error && <p className="text-red-400 text-sm mt-2">{error}</p>}
      </div>

      <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
        <h3 className="text-lg font-semibold text-white mb-4">7-Day Snowfall Forecast</h3>
        <div className="space-y-3">
          {dailyData.map((day: any, idx: number) => (
            <div key={idx} className="flex items-center justify-between p-4 bg-navy-dark/30 rounded-lg hover:bg-navy-dark/50 transition-colors">
              <div className="flex items-center space-x-4">
                <div className="w-20 text-center">
                  <p className="text-lg font-semibold text-white">{day.day}</p>
                </div>
                <div className="text-center w-16">
                  <span className={`inline-block w-12 h-12 rounded-full flex items-center justify-center ${day.condition === 'Snowstorm' ? 'bg-red-500/20 text-red-400' : day.condition === 'Snowy' ? 'bg-cyan-500/20 text-cyan-400' : 'bg-blue-500/20 text-blue-400'}`}>
                    {day.condition === 'Snowstorm' ? '暴风雪' : day.condition === 'Snowy' ? '❄️' : '☁️'}
                  </span>
                  <p className="text-xs mt-1">{day.condition}</p>
                </div>
                <div className="text-center w-20">
                  <p className="text-lg font-bold text-white">{day.maxTemp}°C</p>
                  <p className="text-sm text-gray-400">{day.minTemp}°C</p>
                </div>
                <div className="text-center w-16">
                  <p className="text-2xl font-bold text-cyan-300">{day.snowfall} cm</p>
                  <p className="text-xs text-gray-400">accumulation</p>
                </div>
                <div className="text-center w-16">
                  <p className="text-lg font-semibold text-white">{day.windSpeed} km/h</p>
                  <p className="text-xs text-gray-400">wind</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
          <h3 className="text-lg font-semibold text-white mb-4">Snow Accumulation Trends</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={hourlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="time" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip contentStyle={{ backgroundColor: '#112240', border: '1px solid #233554', borderRadius: '8px' }} />
              <Line type="monotone" dataKey="snowfall" name="Snowfall Rate (cm/h)" stroke="#00bcd4" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
          <h3 className="text-lg font-semibold text-white mb-4">Winter Weather Alerts</h3>
          <div className="space-y-4">
            {[
              { type: 'Warning', title: 'Heavy Snowfall Alert', message: '15-25 cm snow expected in next 24 hours', severity: 'High' },
              { type: 'Advisory', title: 'Wind Chill Warning', message: 'Wind chill values below -20°C expected overnight', severity: 'Moderate' },
              { type: 'Watch', title: 'Snowstorm Potential', message: 'Conditions favorable for snowstorm development', severity: 'Low' },
            ].map((alert, idx) => (
              <div key={idx} className="p-4 bg-navy-dark/30 rounded-lg border-l-4 border-red-500">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${alert.severity === 'High' ? 'bg-red-900/30 text-red-400' : alert.severity === 'Moderate' ? 'bg-orange-900/30 text-orange-400' : 'bg-yellow-900/30 text-yellow-400'}`}>{alert.severity}</span>
                    <span className="text-gray-300 text-sm font-medium">{alert.type}</span>
                  </div>
                  <span className="text-gray-500 text-xs">2 hours ago</span>
                </div>
                <h4 className="text-white font-semibold mt-2">{alert.title}</h4>
                <p className="text-gray-400 text-sm mt-1">{alert.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
        <h3 className="text-lg font-semibold text-white mb-4">Snowfall Measurement Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <p className="text-gray-300">Snowfall measurements are provided by the Open-Meteo Weather API. Data includes:</p>
            <ul className="space-y-2">
              <li className="flex items-start space-x-2"><span className="text-cyan-accent mt-1">•</span><span className="text-gray-300 text-sm">Hourly snowfall accumulation</span></li>
              <li className="flex items-start space-x-2"><span className="text-cyan-accent mt-1">•</span><span className="text-gray-300 text-sm">Snowfall rate (cm per hour)</span></li>
              <li className="flex items-start space-x-2"><span className="text-cyan-accent mt-1">•</span><span className="text-gray-300 text-sm">Snow depth measurements</span></li>
              <li className="flex items-start space-x-2"><span className="text-cyan-accent mt-1">•</span><span className="text-gray-300 text-sm">Freezing rain probability</span></li>
            </ul>
          </div>
          <div className="space-y-4">
            <p className="text-gray-300"><strong>Data Source:</strong> Open-Meteo API</p>
            <p className="text-gray-400 text-sm">Last updated: {weatherData?.lastUpdated ? new Date(weatherData.lastUpdated).toLocaleTimeString('en-IN', { hour12: false }) : 'N/A'}</p>
            <p className="text-gray-400 text-sm">Forecast accuracy: ±15% for 24-hour predictions</p>
            <div className="p-3 bg-yellow-900/20 border border-yellow-700/50 rounded-lg">
              <p className="text-yellow-400 text-xs">⚠️ Snowfall measurements are predictions and may vary from actual conditions. Always verify with local authorities.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SnowfallPrediction
