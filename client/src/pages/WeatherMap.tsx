import React, { useState, useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { useLocation } from '../contexts/LocationContext'
import { LocationSelector } from '../components/LocationSelector'

const WeatherMap: React.FC = () => {
  const { location } = useLocation()
  const [activeLayers, setActiveLayers] = useState<string[]>(['snowfall', 'temperature'])

  const toggleLayer = (layerName: string) => {
    setActiveLayers(prev => 
      prev.includes(layerName) 
        ? prev.filter(l => l !== layerName)
        : [...prev, layerName]
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
        <div>
          <h1 className="text-3xl font-bold text-white">Weather Intelligence Map</h1>
          <p className="text-gray-400 mt-1">Interactive map showing current and forecasted winter weather conditions for {location.name}, {location.state}</p>
        </div>

      </div>

      <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-4 border border-navy-medium/50">
        <h3 className="text-lg font-semibold text-white mb-4">Weather Layers</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { name: 'snowfall', label: 'Snowfall Intensity', color: 'bg-cyan-500' },
            { name: 'temperature', label: 'Temperature', color: 'bg-red-500' },
            { name: 'wind', label: 'Wind Speed', color: 'bg-orange-500' },
            { name: 'storm', label: 'Snowstorm Risk', color: 'bg-red-600' },
            { name: 'freezing', label: 'Freezing Conditions', color: 'bg-blue-500' },
          ].map((layer) => (
            <button
              key={layer.name}
              onClick={() => toggleLayer(layer.name)}
              className={`flex items-center space-x-3 px-4 py-3 rounded-lg border transition-all ${
                activeLayers.includes(layer.name)
                  ? 'bg-navy-dark border-cyan-accent'
                  : 'bg-navy-dark/30 border-navy-medium hover:border-navy-light'
              }`}
            >
              <div className={`w-4 h-4 rounded-full ${layer.color} ${activeLayers.includes(layer.name) ? 'animate-pulse' : ''}`}></div>
              <span className={`text-sm font-medium ${activeLayers.includes(layer.name) ? 'text-cyan-accent' : 'text-gray-300'}`}>{layer.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
        <h3 className="text-lg font-semibold text-white mb-4">Interactive Weather Map</h3>
        <div className="h-[600px] rounded-lg overflow-hidden relative">
          <MapContainer center={[location.lat, location.lon]} zoom={10} style={{ height: '100%', width: '100%' }} zoomControl={false}>
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            
            {activeLayers.includes('temperature') && (
              <Circle center={[location.lat, location.lon]} radius={8000} color="#f44336" fillColor="#f44336" fillOpacity={0.2}>
                <Popup><div className="text-center"><p className="font-bold text-gray-900">Temperature Zone</p><p className="text-sm text-gray-600">-8°C to -3°C</p><p className="text-xs text-red-600 mt-1">Critical freezing</p></div></Popup>
              </Circle>
            )}
            {activeLayers.includes('snowfall') && (
              <Circle center={[location.lat, location.lon]} radius={10000} color="#00bcd4" fillColor="#00bcd4" fillOpacity={0.2}>
                <Popup><div className="text-center"><p className="font-bold text-gray-900">Snowfall Zone</p><p className="text-sm text-gray-600">15-25 cm expected</p><p className="text-xs text-cyan-600 mt-1">Heavy snow accumulation</p></div></Popup>
              </Circle>
            )}
            {activeLayers.includes('wind') && (
              <Circle center={[location.lat, location.lon]} radius={12000} color="#ff9800" fillColor="#ff9800" fillOpacity={0.15}>
                <Popup><div className="text-center"><p className="font-bold text-gray-900">High Wind Zone</p><p className="text-sm text-gray-600">60-80 km/h winds</p><p className="text-xs text-orange-600 mt-1">Blizzard conditions possible</p></div></Popup>
              </Circle>
            )}

            <Marker position={[location.lat, location.lon]}>
              <Popup>
                <div className="text-center">
                  <p className="font-bold text-gray-900">{location.name}</p>
                  <p className="text-sm text-gray-600"><strong>Temperature:</strong> -5°C</p>
                  <p className="text-sm text-gray-600"><strong>Snowfall:</strong> 25 cm (accumulated)</p>
                  <p className="text-sm text-gray-600"><strong>Wind:</strong> 18 km/h NW</p>
                </div>
              </Popup>
            </Marker>
          </MapContainer>

          <div className="absolute bottom-4 left-4 bg-navy-dark/80 backdrop-blur-md p-3 rounded-lg border border-navy-medium">
            <h4 className="text-white text-sm font-semibold mb-2">Weather Legend</h4>
            <div className="space-y-2">
              <div className="flex items-center space-x-2"><div className="w-3 h-3 bg-red-500 rounded-full"></div><span className="text-gray-300 text-xs">Temperature Zone</span></div>
              <div className="flex items-center space-x-2"><div className="w-3 h-3 bg-cyan-500 rounded-full"></div><span className="text-gray-300 text-xs">Snowfall Zone</span></div>
              <div className="flex items-center space-x-2"><div className="w-3 h-3 bg-orange-500 rounded-full"></div><span className="text-gray-300 text-xs">Wind Zone</span></div>
              <div className="flex items-center space-x-2"><div className="w-3 h-3 bg-red-600 rounded-full"></div><span className="text-gray-300 text-xs">Snowstorm Risk</span></div>
              <div className="flex items-center space-x-2"><div className="w-3 h-3 bg-blue-500 rounded-full"></div><span className="text-gray-300 text-xs">Freezing Conditions</span></div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {[
          { title: 'Current Conditions', data: [{label:'Temperature',value:'-5°C'},{label:'Wind Speed',value:'18 km/h NW'},{label:'Humidity',value:'75%'},{label:'Visibility',value:'5 km'},{label:'Snow Accumulation',value:'25 cm'}] },
          { title: 'Forecast Highlights', data: [{label:'Next 24h Snowfall',value:'15-20 cm'},{label:'Peak Snowfall',value:'08:00-16:00'},{label:'Wind Gusts',value:'80 km/h'},{label:'Low Visibility',value:'Expected'},{label:'Snowstorm Risk',value:'65%'}] },
          { title: 'Temperature Forecast', data: [{label:'High Today',value:'-3°C'},{label:'Low Tonight',value:'-8°C'},{label:'Wind Chill',value:'-15°C'},{label:'Freezing Rain',value:'20% chance'},{label:'Thaw Expected',value:'Not in 7 days'}] },
        ].map((section, idx) => (
          <div key={idx} className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
            <h3 className="text-lg font-semibold text-white mb-4">{section.title}</h3>
            <div className="space-y-3">
              {section.data.map((item, itemIdx) => (
                <div key={itemIdx} className="flex justify-between items-center p-2 bg-navy-dark/30 rounded-lg">
                  <span className="text-gray-400 text-sm">{item.label}</span>
                  <span className="text-white font-semibold text-sm">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default WeatherMap
