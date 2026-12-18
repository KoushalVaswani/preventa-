import React, { useState, useEffect, useCallback } from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { useLocation } from '../contexts/LocationContext'

interface Camp {
  id: string
  name: string
  type: string
  lat: number
  lon: number
  address: string
  contact: string
  capacity: number
  available: number
  medicalFacilities: boolean
  foodWater: boolean
  accessibility: string
  distance: number
}

const EmergencyCamps: React.FC = () => {
  const { location } = useLocation()
  const [camps, setCamps] = useState<Camp[]>([])
  const [filter, setFilter] = useState<string>('all')
  const [loading, setLoading] = useState(true)

  const demoCamps: Camp[] = [
    { id: '1', name: 'Srinagar Warming Center', type: 'Warming Center', lat: 34.0837, lon: 74.7973, address: 'Sher-i-Kashmir International Conference Centre', contact: '+91-194-2500100', capacity: 150, available: 45, medicalFacilities: true, foodWater: true, accessibility: 'Fully Accessible', distance: 0.5 },
    { id: '2', name: 'Gulmarg Relief Camp', type: 'Relief Camp', lat: 34.0594, lon: 74.3000, address: 'Gulmarg Ski Resort', contact: '+91-194-2500100', capacity: 200, available: 80, medicalFacilities: true, foodWater: true, accessibility: 'Wheelchair Accessible', distance: 1.2 },
    { id: '3', name: 'Manali Emergency Shelter', type: 'Emergency Shelter', lat: 32.2392, lon: 77.1967, address: 'Manali Bus Stand Complex', contact: '+91-190-2622000', capacity: 100, available: 25, medicalFacilities: false, foodWater: true, accessibility: 'Limited Accessibility', distance: 0.8 },
    { id: '4', name: 'Leh Rescue Center', type: 'Rescue Center', lat: 34.1536, lon: 77.5776, address: 'Leh Hospital Compound', contact: '+91-1982-250001', capacity: 75, available: 15, medicalFacilities: true, foodWater: true, accessibility: 'Fully Accessible', distance: 2.1 },
    { id: '5', name: 'Shimla Community Center', type: 'Warming Center', lat: 31.1048, lon: 77.1734, address: 'Shimla Town Hall', contact: '+91-177-2802000', capacity: 120, available: 30, medicalFacilities: false, foodWater: true, accessibility: 'Wheelchair Accessible', distance: 1.5 },
  ]

  const fetchCamps = useCallback(async () => {
    setLoading(true)
    try {
      setCamps(demoCamps.map(camp => ({ ...camp, distance: Math.random() * 5 + 0.5 })))
    } catch (error) {
      console.error('Failed to fetch camps:', error)
      setCamps(demoCamps.map(camp => ({ ...camp, distance: Math.random() * 5 + 0.5 })))
    } finally {
      setLoading(false)
    }
  }, [location])

  useEffect(() => {
    fetchCamps()
  }, [fetchCamps])

  const filteredCamps = filter === 'all' ? camps : camps.filter(camp => camp.type.toLowerCase() === filter.toLowerCase())

  const getCampIcon = (type: string) => {
    switch (type) {
      case 'Emergency Shelter': return '🏠'
      case 'Relief Camp': return '⛺'
      case 'Rescue Center': return '🚑'
      case 'Warming Center': return '🔥'
      default: return '📍'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-accent border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-400">Finding Emergency Camps...</p>
        </div>
      </div>
    )
  }

  const closestCamp = camps.reduce((prev, curr) => (prev.distance < curr.distance ? prev : curr))

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
        <div>
          <h1 className="text-3xl font-bold text-white">Emergency Camps & Shelters</h1>
          <p className="text-gray-400 mt-1">Find emergency shelters, warming centers, and relief camps near {location.name}, {location.state}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-4 border border-navy-medium/50">
          <p className="text-gray-400 text-sm">Total Camps</p>
          <p className="text-2xl font-bold text-white">{camps.length}</p>
        </div>
        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-4 border border-navy-medium/50">
          <p className="text-gray-400 text-sm">Available Capacity</p>
          <p className="text-2xl font-bold text-green-400">{camps.reduce((sum, c) => sum + c.available, 0)}</p>
        </div>
        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-4 border border-navy-medium/50">
          <p className="text-gray-400 text-sm">Medical Facilities</p>
          <p className="text-2xl font-bold text-cyan-400">{camps.filter(c => c.medicalFacilities).length}</p>
        </div>
        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-4 border border-navy-medium/50">
          <p className="text-gray-400 text-sm">Nearest Camp</p>
          <p className="text-2xl font-bold text-white">{closestCamp.distance.toFixed(1)} km</p>
        </div>
      </div>

      <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
        <h3 className="text-lg font-semibold text-white mb-4">Emergency Camps Map</h3>
        <div className="h-[500px] rounded-lg overflow-hidden relative">
          <MapContainer center={[location.lat, location.lon]} zoom={11} style={{ height: '100%', width: '100%' }} zoomControl={false}>
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {camps.map((camp) => (
              <Marker key={camp.id} position={[camp.lat, camp.lon]}>
                <Popup>
                  <div className="text-center">
                    <p className="text-xl font-bold text-gray-900">{camp.name}</p>
                    <p className="text-sm text-gray-600">{camp.type}</p>
                    <p className="text-xs text-gray-500 mt-1">Distance: {camp.distance.toFixed(1)} km</p>
                    <p className="text-xs text-green-600 font-medium mt-1">Available: {camp.available}/{camp.capacity}</p>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
          
          <div className="absolute top-4 right-4 bg-navy-dark/80 backdrop-blur-md p-3 rounded-lg border border-navy-medium">
            <h4 className="text-white text-sm font-semibold mb-2">Filter by Type</h4>
            <div className="flex flex-col gap-2">
              {['all', 'warming center', 'relief camp', 'emergency shelter', 'rescue center'].map((type) => (
                <button key={type} onClick={() => setFilter(type)} className={`px-3 py-1.5 rounded text-xs text-left transition-colors ${filter === type ? 'bg-cyan-900/50 text-cyan-accent' : 'hover:bg-navy-light text-gray-300'}`}>
                  {type === 'all' ? 'All Types' : type.charAt(0).toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredCamps.map((camp) => (
          <div key={camp.id} className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50 hover:border-cyan-accent/50 transition-colors">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-white flex items-center space-x-2">
                  <span className="text-2xl">{getCampIcon(camp.type)}</span>
                  <span>{camp.name}</span>
                </h3>
                <span className="inline-block px-2 py-1 bg-navy-dark/50 rounded-full text-xs text-gray-300 mt-2">{camp.type}</span>
              </div>
              <div className="text-right">
                <p className="text-white font-semibold">{camp.distance.toFixed(1)} km</p>
                <p className="text-xs text-gray-400">away</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4">
              <div><p className="text-gray-400 text-xs">Address</p><p className="text-gray-300 text-sm">{camp.address}</p></div>
              <div><p className="text-gray-400 text-xs">Contact</p><p className="text-gray-300 text-sm">{camp.contact}</p></div>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-gray-400 text-xs">Capacity</p>
                <p className="text-white font-semibold">{camp.available}/{camp.capacity} available</p>
              </div>
              <div className="w-full bg-navy-dark rounded-full h-2">
                <div className="bg-cyan-500 h-2 rounded-full" style={{ width: `${(camp.available / camp.capacity) * 100}%` }}></div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {camp.medicalFacilities && <div className="flex items-center space-x-2 text-green-400"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg><span className="text-xs">Medical</span></div>}
              {camp.foodWater && <div className="flex items-center space-x-2 text-green-400"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg><span className="text-xs">Food & Water</span></div>}
              <div className={`flex items-center space-x-2 ${camp.accessibility.includes('Fully') ? 'text-green-400' : 'text-yellow-400'}`}><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg><span className="text-xs">{camp.accessibility}</span></div>
            </div>

            <div className="mt-4 pt-4 border-t border-navy-medium/50">
              <p className="text-xs text-gray-500">ℹ️ DEMO DATA: This is demonstration information for the hackathon.</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default EmergencyCamps
