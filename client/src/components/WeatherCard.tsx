import React from 'react'

interface WeatherCondition {
  temperature: number
  windSpeed: number
  windDirection: string
  humidity: number
  visibility: number
  snowAccumulation?: number
  snowRate?: number
  condition: 'Clear' | 'Cloudy' | 'Snowy' | 'Blizzard' | 'Fog' | 'Freezing'
}

const WeatherCard: React.FC<{ data: WeatherCondition }> = ({ data }) => {
  const getConditionColor = (condition: string) => {
    switch (condition) {
      case 'Clear': return 'text-white'
      case 'Cloudy': return 'text-gray-300'
      case 'Snowy': return 'text-cyan-300'
      case 'Blizzard': return 'text-red-300'
      case 'Fog': return 'text-gray-400'
      case 'Freezing': return 'text-blue-300'
      default: return 'text-white'
    }
  }

  return (
    <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
      <h3 className="text-lg font-semibold text-white mb-4">Current Weather Conditions</h3>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="space-y-1">
          <p className="text-gray-400 text-sm">Temperature</p>
          <p className="text-2xl font-bold text-white">{data.temperature}°C</p>
        </div>
        <div className="space-y-1">
          <p className="text-gray-400 text-sm">Condition</p>
          <p className={`text-lg font-semibold ${getConditionColor(data.condition)}`}>{data.condition}</p>
        </div>
        <div className="space-y-1">
          <p className="text-gray-400 text-sm">Wind Speed</p>
          <p className="text-lg font-semibold text-white">{data.windSpeed} km/h {data.windDirection}</p>
        </div>
        <div className="space-y-1">
          <p className="text-gray-400 text-sm">Humidity</p>
          <p className="text-lg font-semibold text-white">{data.humidity}%</p>
        </div>
        <div className="space-y-1">
          <p className="text-gray-400 text-sm">Visibility</p>
          <p className="text-lg font-semibold text-white">{data.visibility} km</p>
        </div>
        {(data.snowAccumulation || data.snowRate) && (
          <div className="space-y-1">
            <p className="text-gray-400 text-sm">Snow</p>
            <p className="text-lg font-semibold text-cyan-300">
              {data.snowAccumulation ? `${data.snowAccumulation} cm` : ''}
              {data.snowRate ? ` (${data.snowRate} cm/h)` : ''}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default WeatherCard
