import axios from 'axios'

const OPEN_METEO_BASE_URL = 'https://api.open-meteo.com/v1'

const openMeteoApi = axios.create({
  baseURL: OPEN_METEO_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add request interceptor for debugging
openMeteoApi.interceptors.request.use(
  (config) => {
    console.log('API Request:', config.method?.toUpperCase(), config.url)
    return config
  },
  (error) => {
    console.error('API Request Error:', error)
    return Promise.reject(error)
  }
)

// Add response interceptor for debugging
openMeteoApi.interceptors.response.use(
  (response) => {
    console.log('API Response:', response.config.url, response.status)
    return response
  },
  (error) => {
    console.error('API Response Error:', error.response?.data || error.message)
    return Promise.reject(error)
  }
)

// Weather API using Open-Meteo
export const weatherAPI = {
  getCurrentWeather: async (lat: number, lon: number) => {
    try {
      const response = await openMeteoApi.get('/forecast', {
        params: {
          latitude: lat,
          longitude: lon,
          current: 'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,precipitation,rain,snowfall,visibility',
          timezone: 'Asia/Kolkata',
        },
      })
      return {
        data: {
          temperature: response.data.current.temperature_2m,
          humidity: response.data.current.relative_humidity_2m,
          windSpeed: response.data.current.wind_speed_10m,
          windDirection: response.data.current.wind_direction_10m,
          visibility: response.data.current.visibility || 10,
          condition: getWeatherCondition(response.data.current.weather_code),
          snowfall: response.data.current.snowfall || 0,
          rain: response.data.current.rain || 0,
          precipitation: response.data.current.precipitation || 0,
          weatherCode: response.data.current.weather_code,
          lastUpdated: new Date().toISOString(),
          dataSource: 'Open-Meteo API',
        },
        fromCache: false,
      }
    } catch (error) {
      console.error('Open-Meteo API Error:', error)
      throw error
    }
  },

  getHourlyForecast: async (lat: number, lon: number) => {
    try {
      const response = await openMeteoApi.get('/forecast', {
        params: {
          latitude: lat,
          longitude: lon,
          hourly: 'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,precipitation,rain,snowfall',
          timezone: 'Asia/Kolkata',
          forecast_days: 3,
        },
      })
      
      const hourly = response.data.hourly
      const hours = hourly.time.slice(0, 48) // 48 hours
      
      return {
        data: {
          hourly: hours.map((time: string, idx: number) => ({
            time: time,
            temperature: hourly.temperature_2m[idx],
            snowfall: hourly.snowfall[idx],
            rain: hourly.rain[idx],
            precipitation: hourly.precipitation[idx],
            windSpeed: hourly.wind_speed_10m[idx],
            humidity: hourly.relative_humidity_2m[idx],
            weatherCode: hourly.weather_code[idx],
          })),
          lastUpdated: new Date().toISOString(),
          dataSource: 'Open-Meteo API',
        },
        fromCache: false,
      }
    } catch (error) {
      console.error('Open-Meteo Hourly API Error:', error)
      throw error
    }
  },

  getDailyForecast: async (lat: number, lon: number) => {
    try {
      const response = await openMeteoApi.get('/forecast', {
        params: {
          latitude: lat,
          longitude: lon,
          daily: 'temperature_2m_max,temperature_2m_min,snowfall_sum,precipitation_sum,weather_code,wind_speed_10m_max',
          timezone: 'Asia/Kolkata',
          forecast_days: 7,
        },
      })
      
      const daily = response.data.daily
      const days = daily.time.slice(0, 7)
      
      const conditions = {
        0: 'Clear', 1: 'Partly Cloudy', 2: 'Cloudy', 3: 'Overcast',
        45: 'Fog', 48: 'Depositing Fog', 51: 'Light Drizzle', 53: 'Moderate Drizzle',
        55: 'Dense Drizzle', 61: 'Slight Rain', 63: 'Moderate Rain', 65: 'Heavy Rain',
        66: 'Freezing Rain', 67: 'Heavy Freezing Rain', 71: 'Slight Snow', 73: 'Moderate Snow',
        75: 'Heavy Snow', 77: 'Snow Grains', 80: 'Slight Rain Showers', 81: 'Moderate Rain Showers',
        82: 'Violent Rain Showers', 85: 'Slight Snow Showers', 86: 'Heavy Snow Showers', 95: 'Thunderstorm',
        96: 'Thunderstorm with Hail', 99: 'Thunderstorm with Heavy Hail',
      }
      
      return {
        data: {
          daily: days.map((day: string, idx: number) => ({
            day: new Date(day).toLocaleDateString('en-IN', { weekday: 'short' }),
            maxTemp: Math.round(daily.temperature_2m_max[idx]),
            minTemp: Math.round(daily.temperature_2m_min[idx]),
            snowfall: Math.round(daily.snowfall_sum[idx]),
            precipitation: Math.round(daily.precipitation_sum[idx]),
            windSpeed: Math.round(daily.wind_speed_10m_max[idx]),
            condition: conditions[daily.weather_code[idx]] || 'Clear',
          })),
          lastUpdated: new Date().toISOString(),
          dataSource: 'Open-Meteo API',
        },
        fromCache: false,
      }
    } catch (error) {
      console.error('Open-Meteo Daily API Error:', error)
      throw error
    }
  },

  getSnowfallForecast: async (lat: number, lon: number) => {
    try {
      const response = await openMeteoApi.get('/forecast', {
        params: {
          latitude: lat,
          longitude: lon,
          hourly: 'snowfall',
          timezone: 'Asia/Kolkata',
          forecast_days: 3,
        },
      })
      
      const hourly = response.data.hourly
      const snowfallData = hourly.snowfall.slice(0, 24)
      const total24h = snowfallData.reduce((a: number, b: number) => a + b, 0)
      const total7d = hourly.snowfall.slice(0, 168).reduce((a: number, b: number) => a + b, 0)
      
      return {
        data: {
          forecast: {
            next24h: `${Math.round(total24h)} cm expected`,
            next7d: `${Math.round(total7d)} cm expected`,
          },
          lastUpdated: new Date().toISOString(),
          dataSource: 'Open-Meteo API',
        },
        fromCache: false,
      }
    } catch (error) {
      console.error('Open-Meteo Snowfall API Error:', error)
      throw error
    }
  },
}

// Utility function to convert weather code to condition
function getWeatherCondition(code: number): string {
  const codes: Record<number, string> = {
    0: 'Clear',
    1: 'Partly Cloudy',
    2: 'Cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Depositing Fog',
    51: 'Light Drizzle',
    53: 'Moderate Drizzle',
    55: 'Dense Drizzle',
    56: 'Freezing Drizzle',
    57: 'Dense Freezing Drizzle',
    61: 'Slight Rain',
    63: 'Moderate Rain',
    65: 'Heavy Rain',
    66: 'Freezing Rain',
    67: 'Heavy Freezing Rain',
    71: 'Slight Snow',
    73: 'Moderate Snow',
    75: 'Heavy Snow',
    77: 'Snow Grains',
    80: 'Slight Rain Showers',
    81: 'Moderate Rain Showers',
    82: 'Violent Rain Showers',
    85: 'Slight Snow Showers',
    86: 'Heavy Snow Showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with Hail',
    99: 'Thunderstorm with Heavy Hail',
  }
  return codes[code] || 'Unknown'
}

export default openMeteoApi
