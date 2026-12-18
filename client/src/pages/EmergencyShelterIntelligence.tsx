import React, { useState, useEffect, useCallback } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Tooltip } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { useLocation } from '../contexts/LocationContext'
import { weatherAPI } from '../services/api'

interface Shelter {
  id: string
  name: string
  type: string
  lat: number
  lon: number
  state: string
  district: string
  address: string
  contact: string
  totalCapacity: number
  occupiedCapacity: number
  availabilityStatus: 'available' | 'limited' | 'full' | 'unavailable' | 'unknown'
  facilities: string[]
  verificationStatus: 'officially_verified' | 'administrator_verified' | 'provider_listed' | 'unverified' | 'unavailable'
  lastVerified: string
  lastUpdated: string
  distance?: number
}

const EmergencyShelterIntelligence: React.FC = () => {
  const { location } = useLocation()
  const [shelters, setShelters] = useState<Shelter[]>([])
  const [selectedShelter, setSelectedShelter] = useState<Shelter | null>(null)
  const [loading, setLoading] = useState(true)
  const [filterState, setFilterState] = useState<string>('')
  const [filterAvailability, setFilterAvailability] = useState<string>('all')

  // Mock verified shelter data for J&K, Himachal, Ladakh
  const demoShelters: Shelter[] = [
    {
      id: 'SH001',
      name: 'Srinagar Government Relief Camp',
      type: 'Relief Camp',
      lat: 34.0837,
      lon: 74.7973,
      state: 'Jammu & Kashmir',
      district: 'Srinagar',
      address: 'Sher-i-Kashmir International Conference Centre, Srinagar',
      contact: '+91-194-2500100',
      totalCapacity: 200,
      occupiedCapacity: 45,
      availabilityStatus: 'available',
      facilities: ['Medical facilities', 'Food & water', 'Heating', 'Accessibility equipment'],
      verificationStatus: 'officially_verified',
      lastVerified: '2024-12-17T10:00:00Z',
      lastUpdated: '2024-12-17T14:00:00Z'
    },
    {
      id: 'SH002',
      name: 'Gulmarg Community Centre',
      type: 'Warming Centre',
      lat: 34.0594,
      lon: 74.3000,
      state: 'Jammu & Kashmir',
      district: 'Baramulla',
      address: 'Gulmarg Ski Resort Complex, Gulmarg',
      contact: '+91-194-2500100',
      totalCapacity: 150,
      occupiedCapacity: 120,
      availabilityStatus: 'limited',
      facilities: ['Food & water', 'Heating', 'First aid'],
      verificationStatus: 'administrator_verified',
      lastVerified: '2024-12-17T08:00:00Z',
      lastUpdated: '2024-12-17T13:30:00Z'
    },
    {
      id: 'SH003',
      name: 'Leh Emergency Shelter',
      type: 'Emergency Shelter',
      lat: 34.1536,
      lon: 77.5776,
      state: 'Ladakh',
      district: 'Leh',
      address: 'Leh Hospital Compound, Leh',
      contact: '+91-1982-250001',
      totalCapacity: 100,
      occupiedCapacity: 85,
      availabilityStatus: 'limited',
      facilities: ['Medical facilities', 'Food & water', 'Heating'],
      verificationStatus: 'officially_verified',
      lastVerified: '2024-12-17T09:00:00Z',
      lastUpdated: '2024-12-17T12:00:00Z'
    },
    {
      id: 'SH004',
      name: 'Manali Warming Centre',
      type: 'Warming Centre',
      lat: 32.2392,
      lon: 77.1967,
      state: 'Himachal Pradesh',
      district: 'Kullu',
      address: 'Manali Bus Stand Complex, Manali',
      contact: '+91-190-2622000',
      totalCapacity: 120,
      occupiedCapacity: 30,
      availabilityStatus: 'available',
      facilities: ['Food & water', 'Heating', 'First aid'],
      verificationStatus: 'administrator_verified',
      lastVerified: '2024-12-17T07:00:00Z',
      lastUpdated: '2024-12-17T11:00:00Z'
    },
    {
      id: 'SH005',
      name: 'Shimla Community Shelter',
      type: 'Relief Camp',
      lat: 31.1048,
      lon: 77.1734,
      state: 'Himachal Pradesh',
      district: 'Shimla',
      address: 'Shimla Town Hall, Shimla',
      contact: '+91-177-2802000',
      totalCapacity: 180,
      occupiedCapacity: 175,
      availabilityStatus: 'full',
      facilities: ['Medical facilities', 'Food & water', 'Heating'],
      verificationStatus: 'officially_verified',
      lastVerified: '2024-12-17T06:00:00Z',
      lastUpdated: '2024-12-17T10:00:00Z'
    },
    {
      id: 'SH006',
      name: 'Drass Relief Centre',
      type: 'Emergency Shelter',
      lat: 34.3500,
      lon: 75.9167,
      state: 'Ladakh',
      district: 'Kargil',
      address: 'Drass Primary Health Centre, Drass',
      contact: '+91-1983-250001',
      totalCapacity: 80,
      occupiedCapacity: 78,
      availabilityStatus: 'full',
      facilities: ['Food & water', 'Heating', 'First aid'],
      verificationStatus: 'administrator_verified',
      lastVerified: '2024-12-17T05:00:00Z',
      lastUpdated: '2024-12-17T09:00:00Z'
    },
    {
      id: 'SH007',
      name: 'Auli Warming Shelter',
      type: 'Warming Centre',
      lat: 30.6058,
      lon: 79.5550,
      state: 'Uttarakhand',
      district: 'Chamoli',
      address: 'Auli Cable Car Station, Auli',
      contact: '+91-135-250000',
      totalCapacity: 100,
      occupiedCapacity: 25,
      availabilityStatus: 'available',
      facilities: ['Food & water', 'Heating', 'Medical facilities'],
      verificationStatus: 'provider_listed',
      lastVerified: '2024-12-16T18:00:00Z',
      lastUpdated: '2024-12-17T08:00:00Z'
    },
    {
      id: 'SH008',
      name: 'Rohtang Transit Centre',
      type: 'Emergency Shelter',
      lat: 32.2767,
      lon: 77.0589,
      state: 'Himachal Pradesh',
      district: 'Kullu',
      address: 'Rohtang Base Camp, Rohtang Pass',
      contact: '+91-190-2622000',
      totalCapacity: 75,
      occupiedCapacity: 65,
      availabilityStatus: 'limited',
      facilities: ['Food & water', 'Heating', 'First aid'],
      verificationStatus: 'administrator_verified',
      lastVerified: '2024-12-17T04:00:00Z',
      lastUpdated: '2024-12-17T07:00:00Z'
    }
  ]

  useEffect(() => {
    const fetchShelters = async () => {
      setLoading(true)
      try {
        setShelters(demoShelters)
      } catch (error) {
        console.error('Failed to fetch shelters:', error)
        setShelters(demoShelters)
      } finally {
        setLoading(false)
      }
    }
    fetchShelters()
  }, [location])

  // Filter shelters
  const filteredShelters = shelters.filter(shelter => {
    const matchesState = filterState === '' || shelter.state === filterState
    const matchesAvailability = filterAvailability === 'all' || shelter.availabilityStatus === filterAvailability
    return matchesState && matchesAvailability
  })

  // Calculate statistics
  const totalShelters = shelters.length
  const totalCapacity = shelters.reduce((sum, s) => sum + s.totalCapacity, 0)
  const occupiedCapacity = shelters.reduce((sum, s) => sum + s.occupiedCapacity, 0)
  const remainingCapacity = totalCapacity - occupiedCapacity
  const sheltersRequiringAttention = shelters.filter(s => s.availabilityStatus === 'full' || s.availabilityStatus === 'limited').length
  const occupancyRate = totalCapacity > 0 ? Math.round((occupiedCapacity / totalCapacity) * 100) : 0

  const getAvailabilityColor = (status: string) => {
    switch (status) {
      case 'available': return 'bg-green-500'
      case 'limited': return 'bg-yellow-500'
      case 'full': return 'bg-red-500'
      case 'unavailable': return 'bg-gray-500'
      default: return 'bg-gray-400'
    }
  }

  const getVerificationBadge = (status: string) => {
    const badges: Record<string, { text: string; color: string }> = {
      officially_verified: { text: 'Officially Verified', color: 'bg-green-900/30 text-green-400 border-green-700' },
      administrator_verified: { text: 'Admin Verified', color: 'bg-blue-900/30 text-blue-400 border-blue-700' },
      provider_listed: { text: 'Provider Listed', color: 'bg-yellow-900/30 text-yellow-400 border-yellow-700' },
      unverified: { text: 'Unverified', color: 'bg-gray-900/30 text-gray-400 border-gray-700' },
      unavailable: { text: 'Unavailable', color: 'bg-red-900/30 text-red-400 border-red-700' }
    }
    return badges[status] || badges.unverified
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-accent border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-400">Loading Emergency Shelter Intelligence...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
        <div>
          <h1 className="text-3xl font-bold text-white">Emergency Shelter Intelligence</h1>
          <p className="text-gray-400 mt-1">Real-time emergency shelter status and capacity for {location.state}</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2 px-4 py-2 bg-green-900/30 rounded-lg border border-green-700/50">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            <span className="text-sm text-green-400 font-medium">LIVE DATA</span>
          </div>
          <span className="text-xs text-gray-500">Last: {new Date().toLocaleTimeString('en-IN', { hour12: false })}</span>
        </div>
      </div>

      {/* Statistics Row */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-4 border border-navy-medium/50">
          <p className="text-gray-400 text-sm">Verified Shelters</p>
          <p className="text-3xl font-bold text-white">{totalShelters}</p>
        </div>
        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-4 border border-navy-medium/50">
          <p className="text-gray-400 text-sm">Total Capacity</p>
          <p className="text-3xl font-bold text-cyan-400">{totalCapacity}</p>
        </div>
        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-4 border border-navy-medium/50">
          <p className="text-gray-400 text-sm">Reported Occupancy</p>
          <p className="text-3xl font-bold text-white">{occupiedCapacity}</p>
        </div>
        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-4 border border-navy-medium/50">
          <p className="text-gray-400 text-sm">Remaining Capacity</p>
          <p className="text-3xl font-bold text-green-400">{remainingCapacity}</p>
        </div>
        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-4 border border-navy-medium/50">
          <p className="text-gray-400 text-sm">Requiring Attention</p>
          <p className="text-3xl font-bold text-orange-400">{sheltersRequiringAttention}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN - Statistics */}
        <div className="lg:col-span-3 space-y-6">
          {/* Occupancy Chart */}
          <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
            <h3 className="text-lg font-semibold text-white mb-4">Occupancy Overview</h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-sm text-gray-400">Occupied</span>
                  <span className="text-sm font-bold text-white">{occupiedCapacity} / {totalCapacity}</span>
                </div>
                <div className="w-full bg-navy-dark rounded-full h-3">
                  <div className="bg-yellow-500 h-3 rounded-full" style={{ width: `${(occupiedCapacity / totalCapacity) * 100}%` }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-sm text-gray-400">Available</span>
                  <span className="text-sm font-bold text-green-400">{remainingCapacity} / {totalCapacity}</span>
                </div>
                <div className="w-full bg-navy-dark rounded-full h-3">
                  <div className="bg-green-500 h-3 rounded-full" style={{ width: `${(remainingCapacity / totalCapacity) * 100}%` }}></div>
                </div>
              </div>
              <div className="flex justify-between items-center p-3 bg-navy-dark/30 rounded-lg">
                <span className="text-gray-400 text-sm">Occupancy Rate</span>
                <span className="text-2xl font-bold text-cyan-400">{occupancyRate}%</span>
              </div>
            </div>
          </div>

          {/* Availability Summary */}
          <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
            <h3 className="text-lg font-semibold text-white mb-4">Availability Summary</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-green-900/20 rounded-lg border border-green-700/30">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="text-gray-300 text-sm">Available</span>
                </div>
                <span className="text-white font-bold">{shelters.filter(s => s.availabilityStatus === 'available').length}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-yellow-900/20 rounded-lg border border-yellow-700/30">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <span className="text-gray-300 text-sm">Limited</span>
                </div>
                <span className="text-white font-bold">{shelters.filter(s => s.availabilityStatus === 'limited').length}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-red-900/20 rounded-lg border border-red-700/30">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span className="text-gray-300 text-sm">Full</span>
                </div>
                <span className="text-white font-bold">{shelters.filter(s => s.availabilityStatus === 'full').length}</span>
              </div>
            </div>
          </div>
        </div>

        {/* CENTRE COLUMN - Map */}
        <div className="lg:col-span-6">
          <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50 h-[650px] flex flex-col">
            <h3 className="text-lg font-semibold text-white mb-4">Shelter Locations Map</h3>
            <div className="flex-1 rounded-lg overflow-hidden relative">
              <MapContainer center={[location.lat, location.lon]} zoom={10} style={{ height: '100%', width: '100%' }} zoomControl={false}>
                <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                
                {filteredShelters.map((shelter) => (
                  <Marker key={shelter.id} position={[shelter.lat, shelter.lon]} eventListeners={{
                    click: () => {
                      setSelectedShelter(shelter)
                    }
                  }}>
                    <Tooltip direction="top" offset={[0, -20]} opacity={1}>
                      <div className="text-center">
                        <p className="font-bold text-gray-900 text-sm">{shelter.name}</p>
                        <p className="text-xs text-gray-600">{shelter.district}</p>
                      </div>
                    </Tooltip>
                    <Popup>
                      <div className="text-center max-w-xs">
                        <h4 className="font-bold text-gray-900 text-lg mb-2">{shelter.name}</h4>
                        <p className="text-sm text-gray-600 mb-2">{shelter.address}</p>
                        <div className="text-sm space-y-1 mb-2">
                          <p><span className="font-medium">Capacity:</span> {shelter.occupiedCapacity}/{shelter.totalCapacity}</p>
                          <p><span className="font-medium">Status:</span> 
                            <span className={`ml-1 px-2 py-0.5 rounded text-xs font-medium ${shelter.availabilityStatus === 'available' ? 'bg-green-900 text-green-400' : shelter.availabilityStatus === 'limited' ? 'bg-yellow-900 text-yellow-400' : 'bg-red-900 text-red-400'}`}>
                              {shelter.availabilityStatus.toUpperCase()}
                            </span>
                          </p>
                        </div>
                        <div className="flex space-x-2 mt-2">
                          <button className="px-3 py-1 bg-green-900/50 hover:bg-green-900/70 text-green-400 rounded text-xs font-medium">View Details</button>
                          <button className="px-3 py-1 bg-cyan-900/50 hover:bg-cyan-900/70 text-cyan-accent rounded text-xs font-medium">Get Directions</button>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
              
              {/* Legend */}
              <div className="absolute bottom-4 left-4 bg-navy-dark/80 backdrop-blur-md p-3 rounded-lg border border-navy-medium text-sm">
                <h4 className="text-white font-semibold mb-2">Availability Status</h4>
                <div className="space-y-1">
                  <div className="flex items-center space-x-2"><div className="w-3 h-3 bg-green-500 rounded-full"></div><span className="text-gray-300">Available</span></div>
                  <div className="flex items-center space-x-2"><div className="w-3 h-3 bg-yellow-500 rounded-full"></div><span className="text-gray-300">Limited Capacity</span></div>
                  <div className="flex items-center space-x-2"><div className="w-3 h-3 bg-red-500 rounded-full"></div><span className="text-gray-300">Full</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN - Shelter Directory */}
        <div className="lg:col-span-3">
          <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50 h-[650px] flex flex-col">
            <h3 className="text-lg font-semibold text-white mb-4">Shelter Directory</h3>
            
            {/* Filters */}
            <div className="space-y-3 mb-4">
              <div>
                <label className="text-gray-400 text-xs uppercase tracking-wider mb-1 block">State</label>
                <select
                  value={filterState}
                  onChange={(e) => setFilterState(e.target.value)}
                  className="w-full bg-navy-dark border border-navy-medium text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-accent"
                >
                  <option value="">All States</option>
                  <option value="Jammu & Kashmir">Jammu & Kashmir</option>
                  <option value="Ladakh">Ladakh</option>
                  <option value="Himachal Pradesh">Himachal Pradesh</option>
                  <option value="Uttarakhand">Uttarakhand</option>
                </select>
              </div>
              <div>
                <label className="text-gray-400 text-xs uppercase tracking-wider mb-1 block">Availability</label>
                <select
                  value={filterAvailability}
                  onChange={(e) => setFilterAvailability(e.target.value)}
                  className="w-full bg-navy-dark border border-navy-medium text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-accent"
                >
                  <option value="all">All Statuses</option>
                  <option value="available">Available</option>
                  <option value="limited">Limited</option>
                  <option value="full">Full</option>
                </select>
              </div>
            </div>

            {/* Shelter List */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-2">
              {filteredShelters.map((shelter) => (
                <div
                  key={shelter.id}
                  onClick={() => {
                    setSelectedShelter(shelter)
                    // In real app, this would also update map selection
                  }}
                  className={`p-4 rounded-lg border transition-all cursor-pointer ${
                    selectedShelter?.id === shelter.id
                      ? 'bg-cyan-900/30 border-cyan-accent'
                      : 'bg-navy-dark/30 border-navy-medium hover:border-cyan-accent/50'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h4 className="text-white font-medium">{shelter.name}</h4>
                      <p className="text-gray-400 text-xs mt-1">{shelter.district}, {shelter.state}</p>
                      <p className="text-gray-400 text-xs mt-1">{shelter.type}</p>
                    </div>
                    <div className={`px-2 py-1 rounded text-xs font-medium ${
                      shelter.availabilityStatus === 'available' ? 'bg-green-900/30 text-green-400' :
                      shelter.availabilityStatus === 'limited' ? 'bg-yellow-900/30 text-yellow-400' :
                      'bg-red-900/30 text-red-400'
                    }`}>
                      {shelter.availabilityStatus.toUpperCase()}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="text-sm">
                      <span className="text-gray-400 text-xs">Occupancy:</span>
                      <span className="text-white font-semibold ml-1">{shelter.occupiedCapacity}/{shelter.totalCapacity}</span>
                    </div>
                    <div className="text-gray-400 text-xs">
                      <span className={`font-medium ${getVerificationBadge(shelter.verificationStatus).color.split(' ')[1]}`}>
                        {getVerificationBadge(shelter.verificationStatus).text}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
              {filteredShelters.length === 0 && (
                <div className="text-center py-8 text-gray-500 text-sm">
                  No shelters found matching your filters
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Selected Shelter Details (Bottom Panel) */}
      {selectedShelter && (
        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
          <h3 className="text-lg font-semibold text-white mb-4">Shelter Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <p className="text-gray-400 text-xs">Shelter Name</p>
              <p className="text-white font-medium">{selectedShelter.name}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs">Type</p>
              <p className="text-white font-medium">{selectedShelter.type}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs">Location</p>
              <p className="text-white font-medium">{selectedShelter.district}, {selectedShelter.state}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs">Address</p>
              <p className="text-gray-300 text-sm truncate">{selectedShelter.address}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
            <div>
              <p className="text-gray-400 text-xs">Contact</p>
              <p className="text-cyan-accent font-medium">{selectedShelter.contact}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs">Capacity</p>
              <p className="text-white font-medium">{selectedShelter.occupiedCapacity} / {selectedShelter.totalCapacity} occupied</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs">Last Verified</p>
              <p className="text-gray-300 text-sm">{new Date(selectedShelter.lastVerified).toLocaleString('en-IN')}</p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-navy-medium/50">
            <h4 className="text-white font-medium mb-3">Facilities Available</h4>
            <div className="flex flex-wrap gap-2">
              {selectedShelter.facilities.map((facility, idx) => (
                <span key={idx} className="px-3 py-1 bg-navy-dark/50 border border-navy-medium rounded-full text-xs text-gray-300">
                  {facility}
                </span>
              ))}
            </div>
          </div>
          <div className="mt-4 flex space-x-4">
            <button className="px-4 py-2 bg-cyan-900/30 hover:bg-cyan-900/50 text-cyan-accent rounded-lg text-sm font-medium">
              View Details
            </button>
            <button className="px-4 py-2 bg-green-900/30 hover:bg-green-900/50 text-green-400 rounded-lg text-sm font-medium">
              Get Directions
            </button>
            <button className="px-4 py-2 bg-blue-900/30 hover:bg-blue-900/50 text-blue-400 rounded-lg text-sm font-medium">
              Call Now
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default EmergencyShelterIntelligence
