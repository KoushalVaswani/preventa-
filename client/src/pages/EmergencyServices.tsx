import React, { useState, useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { useLocation } from '../contexts/LocationContext'
import { LocationSelector } from '../components/LocationSelector'

interface Service {
  id: string
  name: string
  type: string
  lat: number
  lon: number
  address: string
  contact: string
  availability: string
  distance: number
}

const EmergencyServices: React.FC = () => {
  const { location } = useLocation()
  const [services, setServices] = useState<Service[]>([])
  const [filter, setFilter] = useState<string>('all')
  const [loading, setLoading] = useState(true)

  const demoServices: Service[] = [
    { id: '1', name: 'Srinagar General Hospital', type: 'Hospital', lat: 34.0837, lon: 74.7973, address: 'Shaikhoo Kot, Srinagar', contact: '+91-194-2450000', availability: 'Fully Operational', distance: 0.5 },
    { id: '2', name: 'Emergency Response Centre Srinagar', type: 'Emergency Response', lat: 34.0900, lon: 74.8000, address: 'Residency Road, Srinagar', contact: '+91-194-2500000', availability: '24/7 Available', distance: 1.2 },
    { id: '3', name: 'Manali Medical Centre', type: 'Medical Center', lat: 32.2392, lon: 77.1967, address: 'Old Market, Manali', contact: '+91-190-2622000', availability: 'Limited Hours', distance: 0.8 },
    { id: '4', name: 'Fire Station Leh', type: 'Fire & Rescue', lat: 34.1536, lon: 77.5776, address: 'Leh Market', contact: '+91-1982-250001', availability: '24/7 Available', distance: 2.1 },
    { id: '5', name: 'Road Rescue Team Jammu', type: 'Search & Rescue', lat: 32.7333, lon: 74.8500, address: 'Jammu Airport Area', contact: '+91-191-2440000', availability: 'On Standby', distance: 0.7 },
  ]

  useEffect(() => {
    const fetchServices = async () => {
      setLoading(true)
      try {
        setServices(demoServices.map(service => ({ ...service, distance: Math.random() * 5 + 0.5 })))
      } catch (error) {
        console.error('Failed to fetch services:', error)
        setServices(demoServices.map(service => ({ ...service, distance: Math.random() * 5 + 0.5 })))
      } finally {
        setLoading(false)
      }
    }
    fetchServices()
  }, [location])

  const filteredServices = filter === 'all' ? services : services.filter(s => s.type.toLowerCase() === filter.toLowerCase())

  const getServiceIcon = (type: string) => {
    switch (type) {
      case 'Hospital': return '🏥'
      case 'Emergency Response': return '🚨'
      case 'Medical Center': return '⚕️'
      case 'Fire & Rescue': return '🚒'
      case 'Search & Rescue': return '🏔️'
      case 'Police': return '👮'
      case 'Disaster Management': return '⚠️'
      default: return '📍'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-accent border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-400">Loading Emergency Services...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
        <div>
          <h1 className="text-3xl font-bold text-white">Emergency Services Directory</h1>
          <p className="text-gray-400 mt-1">Find hospitals, emergency response, and critical services in {location.state}</p>
        </div>

      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {['Hospital', 'Emergency Response', 'Medical Center', 'Fire & Rescue', 'Search & Rescue'].map((type) => (
          <div key={type} className="bg-navy-light/50 backdrop-blur-md rounded-lg p-4 border border-navy-medium/50">
            <p className="text-gray-400 text-sm">{type}</p>
            <p className="text-2xl font-bold text-white">{services.filter(s => s.type === type).length}</p>
          </div>
        ))}
      </div>

      <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
        <h3 className="text-lg font-semibold text-white mb-4">Emergency Services Map</h3>
        <div className="h-[500px] rounded-lg overflow-hidden relative">
          <MapContainer center={[location.lat, location.lon]} zoom={11} style={{ height: '100%', width: '100%' }} zoomControl={false}>
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {services.map((service) => (
              <Marker key={service.id} position={[service.lat, service.lon]}>
                <Popup>
                  <div className="text-center">
                    <p className="text-xl font-bold text-gray-900">{service.name}</p>
                    <p className="text-sm text-gray-600">{service.type}</p>
                    <p className="text-xs text-gray-500 mt-1">Distance: {service.distance.toFixed(1)} km</p>
                    <p className="text-xs text-green-600 font-medium mt-1">{service.availability}</p>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>

          <div className="absolute top-4 right-4 bg-navy-dark/80 backdrop-blur-md p-3 rounded-lg border border-navy-medium">
            <h4 className="text-white text-sm font-semibold mb-2">Filter by Type</h4>
            <div className="flex flex-col gap-2">
              {['all', 'hospital', 'emergency response', 'medical center', 'fire & rescue', 'search & rescue', 'police', 'disaster management'].map((type) => (
                <button key={type} onClick={() => setFilter(type)} className={`px-3 py-1.5 rounded text-xs text-left transition-colors ${filter === type ? 'bg-cyan-900/50 text-cyan-accent' : 'hover:bg-navy-light text-gray-300'}`}>
                  {type === 'all' ? 'All Services' : type.charAt(0).toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredServices.map((service) => (
          <div key={service.id} className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50 hover:border-cyan-accent/50 transition-colors">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-white flex items-center space-x-2">
                  <span className="text-2xl">{getServiceIcon(service.type)}</span>
                  <span>{service.name}</span>
                </h3>
                <span className="inline-block px-2 py-1 bg-navy-dark/50 rounded-full text-xs text-gray-300 mt-2">{service.type}</span>
              </div>
              <div className="text-right">
                <p className="text-white font-semibold">{service.distance.toFixed(1)} km</p>
                <p className="text-xs text-gray-400">away</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4">
              <div><p className="text-gray-400 text-xs">Address</p><p className="text-gray-300 text-sm">{service.address}</p></div>
              <div><p className="text-gray-400 text-xs">Contact</p><p className="text-gray-300 text-sm">{service.contact}</p></div>
            </div>

            <div className="mt-4">
              <div className={`px-3 py-1 rounded-full text-xs font-medium ${service.availability.includes('24/7') || service.availability.includes('Fully') ? 'bg-green-900/30 text-green-400' : 'bg-yellow-900/30 text-yellow-400'}`}>{service.availability}</div>
            </div>

            <div className="mt-4 pt-4 border-t border-navy-medium/50">
              <div className="flex items-center space-x-2">
                <button className="w-full py-2 bg-cyan-900/30 hover:bg-cyan-900/50 text-cyan-accent rounded-lg text-sm font-medium transition-colors">Get Directions</button>
                <button className="w-full py-2 bg-green-900/30 hover:bg-green-900/50 text-green-400 rounded-lg text-sm font-medium transition-colors">Call Now</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
        <h3 className="text-lg font-semibold text-white mb-4">Emergency Contacts</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { name: 'Emergency Services', number: '100', description: 'Police, Fire, Medical emergencies' },
            { name: 'Snow Removal Hotline', number: '+91-194-2500100', description: 'Report snow emergencies' },
            { name: 'Weather Emergency', number: '+91-194-2500100', description: 'Weather warnings and alerts' },
            { name: 'Road Conditions', number: '+91-191-2440000', description: 'Current road status' },
            { name: 'Emergency Shelters', number: '+91-194-2500100', description: 'Shelter availability' },
            { name: 'Electric Outage', number: '+91-191-2440000', description: 'Power outages and restoration' },
          ].map((contact, idx) => (
            <div key={idx} className="flex items-center justify-between p-4 bg-navy-dark/30 rounded-lg">
              <div><p className="text-white font-semibold">{contact.name}</p><p className="text-gray-400 text-xs">{contact.description}</p></div>
              <div className="text-right"><p className="text-2xl font-bold text-cyan-accent">{contact.number}</p></div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
        <h3 className="text-lg font-semibold text-white mb-4">Emergency Preparedness</h3>
        <div className="space-y-2 text-sm text-gray-300">
          <p>⚠️ In case of emergency, always call 100 first.</p>
          <p> ℹ️ Keep this app updated with your current location for accurate service distances.</p>
          <p>⚡ During extreme weather, avoid non-essential travel and stay informed.</p>
        </div>
      </div>
    </div>
  )
}

export default EmergencyServices
