
import React from 'react'
import {
  Thermometer,
  Cloud,
  Wind,
  Droplets,
  Eye,
  Snowflake,
} from 'lucide-react'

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
  const conditionColors: Record<string, string> = {
    Clear: 'text-amber-600',
    Cloudy: 'text-slate-600',
    Snowy: 'text-sky-700',
    Blizzard: 'text-red-700',
    Fog: 'text-slate-500',
    Freezing: 'text-blue-700',
  }

  const metricItems = [
    {
      title: 'Temperature',
      value: `${Number(data.temperature).toFixed(1)}°C`,
      icon: <Thermometer size={18} />,
      color: 'text-orange-600',
      background: 'bg-orange-50',
    },
    {
      title: 'Condition',
      value: data.condition,
      icon: <Cloud size={18} />,
      color: conditionColors[data.condition] || 'text-[#087F83]',
      background: 'bg-sky-50',
    },
    {
      title: 'Wind Speed',
      value: `${data.windSpeed} km/h`,
      detail: data.windDirection,
      icon: <Wind size={18} />,
      color: 'text-[#087F83]',
      background: 'bg-teal-50',
    },
    {
      title: 'Humidity',
      value: `${data.humidity}%`,
      icon: <Droplets size={18} />,
      color: 'text-blue-700',
      background: 'bg-blue-50',
    },
    {
      title: 'Visibility',
      value: `${data.visibility} km`,
      icon: <Eye size={18} />,
      color: 'text-[#356FAD]',
      background: 'bg-sky-50',
    },
  ]

  return (
    <article className="rounded-2xl border border-[#D8E4EC] bg-white p-6 shadow-sm">
      <h3 className="mb-5 text-lg font-bold text-[#19343B]">
        Current Weather Conditions
      </h3>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {metricItems.map(item => (
          <div
            key={item.title}
            className="rounded-xl border border-[#E3EAF0] bg-[#F7FAFC] p-4"
          >
            <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-lg ${item.background} ${item.color}`}>
              {item.icon}
            </div>

            <p className="text-xs font-medium text-[#647B89]">
              {item.title}
            </p>

            <p className={`mt-1 break-words text-lg font-bold ${item.color}`}>
              {item.value}
            </p>

            {item.detail && (
              <p className="mt-1 text-xs text-[#718691]">
                Direction: {item.detail}
              </p>
            )}
          </div>
        ))}
      </div>

      {(data.snowAccumulation != null || data.snowRate != null) && (
        <div className="mt-4 rounded-xl border border-[#DCE7EE] bg-[#F0F8F7] p-4">
          <div className="flex items-center gap-2">
            <Snowflake size={18} className="text-[#087F83]" />
            <h4 className="text-sm font-bold text-[#19343B]">
              Snow Information
            </h4>
          </div>

          <div className="mt-3 flex flex-wrap gap-5">
            {data.snowAccumulation != null && (
              <p className="text-sm text-[#526A78]">
                Accumulation:{' '}
                <strong className="text-[#087F83]">
                  {data.snowAccumulation} cm
                </strong>
              </p>
            )}

            {data.snowRate != null && (
              <p className="text-sm text-[#526A78]">
                Snow rate:{' '}
                <strong className="text-[#087F83]">
                  {data.snowRate} cm/h
                </strong>
              </p>
            )}
          </div>
        </div>
      )}
    </article>
  )
}

export default WeatherCard
