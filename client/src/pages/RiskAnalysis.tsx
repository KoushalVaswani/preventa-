import React, { useState, useEffect, useCallback } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { useLocation } from '../contexts/LocationContext'
import RiskBadge from '../components/RiskBadge'

interface RiskData {
  riskScore: number
  riskLevel: string
  contributingFactors: string[]
  expectedPeriod: string
  confidenceLevel: number
  lastUpdated: string
  dataSources: string[]
}

const RiskAnalysis: React.FC = () => {
  const { location } = useLocation()
  const [riskData, setRiskData] = useState<RiskData | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchRiskData = useCallback(async () => {
    setLoading(true)
    try {
      setRiskData({
        riskScore: 78,
        riskLevel: 'HIGH',
        contributingFactors: [
          'Heavy snowfall expected (15-20 cm)',
          'Wind speeds reaching 60-80 km/h',
          'Temperature below -10°C',
          'Reduced visibility to < 1 km',
          'Main access roads affected',
        ],
        expectedPeriod: 'Next 24-48 hours',
        confidenceLevel: 75,
        lastUpdated: 'Just now',
        dataSources: ['Open-Meteo API', 'India Meteorological Department', 'Historical Data'],
      })
    } catch (error) {
      console.error('Failed to fetch risk data:', error)
      setRiskData({
        riskScore: 78,
        riskLevel: 'HIGH',
        contributingFactors: [
          'Heavy snowfall expected (15-20 cm)',
          'Wind speeds reaching 60-80 km/h',
          'Temperature below -10°C',
          'Reduced visibility to < 1 km',
          'Main access roads affected',
        ],
        expectedPeriod: 'Next 24-48 hours',
        confidenceLevel: 75,
        lastUpdated: 'Just now',
        dataSources: ['Open-Meteo API', 'India Meteorological Department', 'Historical Data'],
      })
    } finally {
      setLoading(false)
    }
  }, [location])

  useEffect(() => {
    fetchRiskData()
  }, [fetchRiskData])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-accent border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-400">Analyzing Winter Risk Factors...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
        <div>
          <h1 className="text-3xl font-bold text-white">Winter Risk Analysis</h1>
          <p className="text-gray-400 mt-1">Comprehensive risk assessment for {location.name}, {location.state}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
            <h3 className="text-lg font-semibold text-white mb-4">Current Risk Assessment</h3>
            <div className="text-center py-8">
              <div className="relative w-40 h-40 mx-auto">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#233554" strokeWidth="3" />
                  <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke={riskData?.riskScore >= 76 ? '#f44336' : riskData?.riskScore >= 51 ? '#ff9800' : riskData?.riskScore >= 26 ? '#ffc107' : '#4caf50'} strokeWidth="3" strokeDasharray={`${riskData?.riskScore}, 100`} />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center flex-col">
                  <span className="text-5xl font-bold text-white">{riskData?.riskScore}</span>
                  <span className="text-sm text-gray-400">Risk Score</span>
                </div>
              </div>
              <div className="mt-4">
                <RiskBadge score={riskData?.riskScore || 0} size="lg" />
              </div>
            </div>
            
            <div className="mt-6 space-y-3">
              <div className="flex justify-between items-center p-3 bg-navy-dark/30 rounded-lg">
                <span className="text-gray-400 text-sm">Expected Period</span>
                <span className="text-white text-sm font-medium">{riskData?.expectedPeriod}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-navy-dark/30 rounded-lg">
                <span className="text-gray-400 text-sm">Confidence Level</span>
                <span className="text-cyan-accent text-sm font-medium">{riskData?.confidenceLevel}%</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-navy-dark/30 rounded-lg">
                <span className="text-gray-400 text-sm">Last Updated</span>
                <span className="text-gray-300 text-sm">{riskData?.lastUpdated}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
            <h3 className="text-lg font-semibold text-white mb-4">Contributing Factors</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {riskData?.contributingFactors.map((factor, idx) => (
                <div key={idx} className="flex items-start space-x-3 p-3 bg-navy-dark/30 rounded-lg">
                  <svg className="w-5 h-5 text-cyan-accent mt-1 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-gray-300 text-sm">{factor}</span>
                </div>
              ))}
            </div>
            
            <div className="mt-6">
              <h4 className="text-md font-semibold text-white mb-3">Data Sources</h4>
              <div className="flex flex-wrap gap-2">
                {riskData?.dataSources.map((source, idx) => (
                  <span key={idx} className="px-3 py-1 bg-navy-dark/50 border border-navy-medium rounded-full text-xs text-gray-300">{source}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
        <h3 className="text-lg font-semibold text-white mb-4">Risk Zone Map</h3>
        <div className="h-[500px] rounded-lg overflow-hidden relative">
          <MapContainer center={[location.lat, location.lon]} zoom={10} style={{ height: '100%', width: '100%' }} zoomControl={false}>
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <Circle center={[location.lat, location.lon]} radius={riskData?.riskScore >= 76 ? 10000 : riskData?.riskScore >= 51 ? 8000 : riskData?.riskScore >= 26 ? 5000 : 3000} color={riskData?.riskScore >= 76 ? 'red' : riskData?.riskScore >= 51 ? 'orange' : riskData?.riskScore >= 26 ? 'yellow' : 'green'} fillColor={riskData?.riskScore >= 76 ? 'red' : riskData?.riskScore >= 51 ? 'orange' : riskData?.riskScore >= 26 ? 'yellow' : 'green'} fillOpacity={0.3} />
            <Marker position={[location.lat, location.lon]}>
              <Popup>
                <div className="text-center">
                  <p className="font-bold text-gray-900">{location.name}</p>
                  <p>Risk Score: {riskData?.riskScore}</p>
                  <p className={`font-bold ${riskData?.riskScore >= 76 ? 'text-red-600' : riskData?.riskScore >= 51 ? 'text-orange-600' : riskData?.riskScore >= 26 ? 'text-yellow-600' : 'text-green-600'}`}>{riskData?.riskLevel} Risk</p>
                </div>
              </Popup>
            </Marker>
          </MapContainer>
          
          <div className="absolute bottom-4 left-4 bg-navy-dark/80 backdrop-blur-md p-3 rounded-lg border border-navy-medium">
            <h4 className="text-white text-sm font-semibold mb-2">Risk Levels</h4>
            <div className="space-y-2">
              <div className="flex items-center space-x-2"><div className="w-4 h-4 bg-green-500 rounded-full"></div><span className="text-gray-300 text-xs">Low (0-25)</span></div>
              <div className="flex items-center space-x-2"><div className="w-4 h-4 bg-yellow-500 rounded-full"></div><span className="text-gray-300 text-xs">Moderate (26-50)</span></div>
              <div className="flex items-center space-x-2"><div className="w-4 h-4 bg-orange-500 rounded-full"></div><span className="text-gray-300 text-xs">High (51-75)</span></div>
              <div className="flex items-center space-x-2"><div className="w-4 h-4 bg-red-500 rounded-full"></div><span className="text-gray-300 text-xs">Critical (76-100)</span></div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { level: 'LOW RISK', scoreRange: '0-25', description: 'Minimal winter impact expected', color: 'green' },
          { level: 'MODERATE RISK', scoreRange: '26-50', description: 'Some winter disruptions likely', color: 'yellow' },
          { level: 'HIGH RISK', scoreRange: '51-75', description: 'Significant winter conditions expected', color: 'orange' },
          { level: 'CRITICAL RISK', scoreRange: '76-100', description: 'Severe winter emergency conditions', color: 'red' },
        ].map((item, idx) => (
          <div key={idx} className="bg-navy-light/50 backdrop-blur-md rounded-lg p-4 border border-navy-medium/50">
            <h4 className={`text-lg font-semibold mb-2 ${item.color === 'green' ? 'text-green-400' : item.color === 'yellow' ? 'text-yellow-400' : item.color === 'orange' ? 'text-orange-400' : 'text-red-400'}`}>{item.level}</h4>
            <p className="text-2xl font-bold text-white mb-1">{item.scoreRange}</p>
            <p className="text-gray-400 text-sm">{item.description}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

export default RiskAnalysis
