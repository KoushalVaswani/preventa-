import React, { useState, useEffect, useCallback } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Tooltip, Circle, LayerGroup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { useLocation } from '../contexts/LocationContext'
import { weatherAPI } from '../services/api'

interface Incident {
  id: string
  category: string
  severity: 'critical' | 'high' | 'moderate' | 'low'
  lat: number
  lon: number
  locationName: string
  district: string
  state: string
  description: string
  reportedTime: string
  verificationStatus: 'reported' | 'under_review' | 'verified' | 'assigned' | 'in_progress' | 'resolved' | 'rejected'
  assignedTeam: string | null
  status: string
  reporter: string
  source: string
  photos?: string[]
}

interface ResponseTeam {
  id: string
  name: string
  type: string
  members: number
  status: 'available' | 'busy' | 'on_way' | 'inactive'
  location: { lat: number; lon: number }
  coverageArea: string
  lastUpdate: string
}

interface Facility {
  id: string
  name: string
  type: string
  lat: number
  lon: number
  distance: number
  verified: boolean
}

const EmergencyCommandCentre: React.FC = () => {
  const { location } = useLocation()
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [responseTeams, setResponseTeams] = useState<ResponseTeam[]>([])
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null)
  const [selectedTeam, setSelectedTeam] = useState<ResponseTeam | null>(null)
  const [loading, setLoading] = useState(true)
  const [operationMode, setOperationMode] = useState<'normal' | 'disaster' | 'demo'>('normal')
  const [filterType, setFilterType] = useState<string>('all')
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [activeLayers, setActiveLayers] = useState<string[]>(['incidents', 'teams', 'facilities'])

  // Mock incident data
  const demoIncidents: Incident[] = [
    {
      id: 'INC001',
      category: 'Heavy Snowfall',
      severity: 'critical',
      lat: 34.0594,
      lon: 74.3000,
      locationName: 'Gulmarg Base Area',
      district: 'Baramulla',
      state: 'Jammu & Kashmir',
      description: 'Heavy snowfall accumulation at Gulmarg base area. Roads partially blocked. Multiple vehicles stranded.',
      reportedTime: '2 hours ago',
      verificationStatus: 'verified',
      assignedTeam: 'Team Alpha',
      status: 'in_progress',
      reporter: 'Gulmarg Administration',
      source: 'Verified Report',
      photos: []
    },
    {
      id: 'INC002',
      category: 'Landslide',
      severity: 'high',
      lat: 32.2767,
      lon: 77.0589,
      locationName: 'Rohtang Pass Road',
      district: 'Kullu',
      state: 'Himachal Pradesh',
      description: 'Landslide reported on Rohtang Pass road. Full road closure. No casualties reported.',
      reportedTime: '3 hours ago',
      verificationStatus: 'verified',
      assignedTeam: 'Team Beta',
      status: 'assigned',
      reporter: 'BRO Helpline',
      source: 'Official Report',
      photos: []
    },
    {
      id: 'INC003',
      category: 'Stranded Vehicles',
      severity: 'moderate',
      lat: 34.1333,
      lon: 75.0500,
      locationName: 'Sonamarg Sector',
      district: 'Ganderbal',
      state: 'Jammu & Kashmir',
      description: 'Multiple vehicles stranded due to snow accumulation on Sonamarg highway.',
      reportedTime: '4 hours ago',
      verificationStatus: 'reported',
      assignedTeam: null,
      status: 'under_review',
      reporter: 'Public Report',
      source: 'Public Helpline',
      photos: []
    },
    {
      id: 'INC004',
      category: 'Medical Emergency',
      severity: 'critical',
      lat: 34.1536,
      lon: 77.5776,
      locationName: 'Leh Government Hospital',
      district: 'Leh',
      state: 'Ladakh',
      description: 'Emergency case at Leh Government Hospital. Patient requires immediate evacuation.',
      reportedTime: '1 hour ago',
      verificationStatus: 'verified',
      assignedTeam: 'Team Gamma',
      status: 'in_progress',
      reporter: 'Hospital Admin',
      source: 'Verified Report',
      photos: []
    },
    {
      id: 'INC005',
      category: 'Road Blockage',
      severity: 'high',
      lat: 30.6058,
      lon: 79.5550,
      locationName: 'Auli Cable Car Road',
      district: 'Chamoli',
      state: 'Uttarakhand',
      description: 'Complete road blockage near Auli due to snow. Ski resort operational.',
      reportedTime: '5 hours ago',
      verificationStatus: 'verified',
      assignedTeam: 'Team Delta',
      status: 'in_progress',
      reporter: 'Auli Administration',
      source: 'Official Report',
      photos: []
    },
    {
      id: 'INC006',
      category: 'Infrastructure Damage',
      severity: 'moderate',
      lat: 32.2392,
      lon: 77.1967,
      locationName: 'Manali Town Area',
      district: 'Kullu',
      state: 'Himachal Pradesh',
      description: 'Partial collapse of old building roof due to snow accumulation. Evacuation in progress.',
      reportedTime: '6 hours ago',
      verificationStatus: 'under_review',
      assignedTeam: null,
      status: 'under_review',
      reporter: 'Manali Municipal Corp',
      source: 'Official Report',
      photos: []
    }
  ]

  const demoTeams: ResponseTeam[] = [
    { id: 'RT001', name: 'Snow Plow Unit 1', type: 'Road Clearance', members: 8, status: 'available', location: { lat: 34.0837, lon: 74.7973 }, coverageArea: 'Srinagar Region', lastUpdate: '30 min ago' },
    { id: 'RT002', name: 'Snow Plow Unit 2', type: 'Road Clearance', members: 6, status: 'busy', location: { lat: 34.0594, lon: 74.3000 }, coverageArea: 'Gulmarg Region', lastUpdate: '15 min ago' },
    { id: 'RT003', name: 'Medical Evacuation Team', type: 'Medical Rescue', members: 4, status: 'available', location: { lat: 34.1536, lon: 77.5776 }, coverageArea: 'Ladakh Region', lastUpdate: '1 hour ago' },
    { id: 'RT004', name: 'Disaster Response Team A', type: 'General Disaster', members: 12, status: 'on_way', location: { lat: 32.2767, lon: 77.0589 }, coverageArea: 'Himachal Pradesh', lastUpdate: '20 min ago' },
    { id: 'RT005', name: 'Emergency Medical Team', type: 'Medical', members: 5, status: 'available', location: { lat: 31.1048, lon: 77.1734 }, coverageArea: 'Shimla Region', lastUpdate: '45 min ago' }
  ]

  const demoFacilities: Facility[] = [
    { id: 'F001', name: 'Srinagar General Hospital', type: 'Hospital', lat: 34.0837, lon: 74.7973, distance: 1.2, verified: true },
    { id: 'F002', name: 'Emergency Response Centre', type: 'Emergency Response', lat: 34.0900, lon: 74.8000, distance: 0.8, verified: true },
    { id: 'F003', name: 'Fire Station Srinagar', type: 'Fire Station', lat: 34.0700, lon: 74.8100, distance: 2.5, verified: true },
    { id: 'F004', name: 'NDRF Unit Srinagar', type: 'NDRF', lat: 34.1000, lon: 74.7800, distance: 3.2, verified: true },
    { id: 'F005', name: 'Leh Government Hospital', type: 'Hospital', lat: 34.1536, lon: 77.5776, distance: 0.5, verified: true }
  ]

  useEffect(() => {
    const fetchIncidents = async () => {
      setLoading(true)
      try {
        setIncidents(demoIncidents)
        setResponseTeams(demoTeams)
      } catch (error) {
        console.error('Failed to fetch data:', error)
        setIncidents(demoIncidents)
        setResponseTeams(demoTeams)
      } finally {
        setLoading(false)
      }
    }
    fetchIncidents()
  }, [location])

  // Filter incidents
  const filteredIncidents = incidents.filter(incident => {
    const matchesType = filterType === 'all' || incident.category.toLowerCase() === filterType.toLowerCase()
    const matchesStatus = filterStatus === 'all' || incident.status === filterStatus
    return matchesType && matchesStatus
  })

  // Statistics
  const totalIncidents = incidents.length
  const criticalIncidents = incidents.filter(i => i.severity === 'critical').length
  const activeOperations = incidents.filter(i => ['assigned', 'in_progress'].includes(i.status)).length
  const availableTeams = responseTeams.filter(t => t.status === 'available').length

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-500'
      case 'high': return 'bg-orange-500'
      case 'moderate': return 'bg-yellow-500'
      default: return 'bg-green-500'
    }
  }

  const getVerificationColor = (status: string) => {
    const colors: Record<string, string> = {
      verified: 'text-green-400',
      reported: 'text-yellow-400',
      under_review: 'text-blue-400',
      assigned: 'text-cyan-400',
      in_progress: 'text-orange-400',
      resolved: 'text-green-400',
      rejected: 'text-gray-400'
    }
    return colors[status] || 'text-gray-400'
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-accent border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-400">Loading Emergency Command Centre...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Top Command Bar */}
      <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-4 border border-navy-medium/50">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
          <div>
            <h1 className="text-2xl font-bold text-white">Emergency Command Centre</h1>
            <div className="flex items-center space-x-6 mt-2">
              <div className="flex items-center space-x-2">
                <span className="text-gray-400 text-sm">State:</span>
                <span className="text-cyan-accent font-semibold">{location.state}</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-gray-400 text-sm">Mode:</span>
                <select
                  value={operationMode}
                  onChange={(e) => setOperationMode(e.target.value as any)}
                  className="bg-navy-dark border border-navy-medium text-white rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-accent"
                >
                  <option value="normal">Normal Monitoring</option>
                  <option value="disaster">Disaster Response</option>
                  <option value="demo">Demonstration Mode</option>
                </select>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-gray-400 text-sm">Sync:</span>
                <div className="flex items-center space-x-1">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                  <span className="text-green-400 text-sm font-medium">LIVE</span>
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-3">
              <div className="text-center">
                <p className="text-xs text-gray-400">Active Incidents</p>
                <p className="text-xl font-bold text-white">{totalIncidents}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-gray-400">Critical</p>
                <p className="text-xl font-bold text-red-400">{criticalIncidents}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-gray-400">Active Ops</p>
                <p className="text-xl font-bold text-orange-400">{activeOperations}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-gray-400">Available Teams</p>
                <p className="text-xl font-bold text-green-400">{availableTeams}</p>
              </div>
            </div>
            <button className="px-4 py-2 bg-cyan-900/30 hover:bg-cyan-900/50 text-cyan-accent rounded-lg text-sm font-medium">
              Refresh Data
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT - Incident Queue */}
        <div className="lg:col-span-3">
          <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-4 border border-navy-medium/50 h-[650px] flex flex-col">
            <h3 className="text-lg font-semibold text-white mb-4">Incident Queue</h3>
            
            {/* Filters */}
            <div className="flex space-x-2 mb-4">
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="flex-1 bg-navy-dark border border-navy-medium text-white rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-accent"
              >
                <option value="all">All Types</option>
                <option value="Heavy Snowfall">Heavy Snowfall</option>
                <option value="Landslide">Landslide</option>
                <option value="Stranded Vehicles">Stranded Vehicles</option>
                <option value="Medical Emergency">Medical Emergency</option>
                <option value="Road Blockage">Road Blockage</option>
                <option value="Infrastructure Damage">Infrastructure Damage</option>
              </select>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="flex-1 bg-navy-dark border border-navy-medium text-white rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-accent"
              >
                <option value="all">All Status</option>
                <option value="verified">Verified</option>
                <option value="under_review">Under Review</option>
                <option value="assigned">Assigned</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>

            {/* Incident List */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-2">
              {filteredIncidents.map((incident) => (
                <div
                  key={incident.id}
                  onClick={() => setSelectedIncident(incident)}
                  className={`p-4 rounded-lg border transition-all cursor-pointer ${
                    selectedIncident?.id === incident.id
                      ? 'bg-cyan-900/30 border-cyan-accent'
                      : 'bg-navy-dark/30 border-navy-medium hover:border-cyan-accent/50'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <span className={`w-3 h-3 rounded-full ${getSeverityColor(incident.severity)}`}></span>
                      <span className="text-white font-medium text-sm">{incident.id}</span>
                    </div>
                    <span className={`text-xs font-medium ${getVerificationColor(incident.verificationStatus)}`}>
                      {incident.verificationStatus.replace('_', ' ')}
                    </span>
                  </div>
                  <div>
                    <h4 className="text-white font-semibold text-sm">{incident.category}</h4>
                    <p className="text-gray-400 text-xs mt-1">{incident.locationName}</p>
                    <p className="text-gray-500 text-xs mt-1">{incident.reportedTime}</p>
                  </div>
                  {incident.assignedTeam && (
                    <div className="mt-2 flex items-center space-x-2">
                      <div className="w-2 h-2 bg-cyan-500 rounded-full animate-pulse"></div>
                      <span className="text-cyan-accent text-xs">{incident.assignedTeam}</span>
                    </div>
                  )}
                </div>
              ))}
              {filteredIncidents.length === 0 && (
                <div className="text-center py-8 text-gray-500 text-sm">
                  No incidents found
                </div>
              )}
            </div>
          </div>
        </div>

        {/* CENTER - Map */}
        <div className="lg:col-span-6">
          <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-4 border border-navy-medium/50 h-[650px] flex flex-col">
            <h3 className="text-lg font-semibold text-white mb-4">Emergency GIS Map</h3>
            <div className="flex-1 rounded-lg overflow-hidden relative">
              <MapContainer center={[location.lat, location.lon]} zoom={10} style={{ height: '100%', width: '100%' }} zoomControl={false}>
                <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                
                {/* Incidents Layer */}
                {activeLayers.includes('incidents') && incidents.map((incident) => (
                  <Marker key={incident.id} position={[incident.lat, incident.lon]} eventListeners={{ click: () => setSelectedIncident(incident) }}>
                    <Tooltip direction="top" opacity={1}>
                      <div className="text-center">
                        <p className="font-bold text-gray-900">{incident.id}</p>
                        <p className="text-xs text-gray-600">{incident.category}</p>
                      </div>
                    </Tooltip>
                    <Popup>
                      <div className="text-center max-w-xs">
                        <h4 className="font-bold text-gray-900 mb-2">{incident.id} - {incident.category}</h4>
                        <p className="text-sm text-gray-600 mb-2">{incident.locationName}</p>
                        <p className="text-xs text-gray-500 mb-2">{incident.description}</p>
                        <div className="space-y-1 text-xs">
                          <p><span className="font-medium">Status:</span> {incident.status.replace('_', ' ')}</p>
                          {incident.assignedTeam && <p><span className="font-medium">Team:</span> {incident.assignedTeam}</p>}
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                ))}

                {/* Response Teams Layer */}
                {activeLayers.includes('teams') && responseTeams.map((team) => (
                  <Marker key={team.id} position={[team.location.lat, team.location.lon]} eventListeners={{ click: () => setSelectedTeam(team) }}>
                    <Tooltip direction="top" opacity={1}>
                      <div className="text-center">
                        <p className="font-bold text-gray-900">{team.name}</p>
                        <p className="text-xs text-gray-600">{team.status.toUpperCase()}</p>
                      </div>
                    </Tooltip>
                  </Marker>
                ))}

                {/* Facilities Layer */}
                {activeLayers.includes('facilities') && demoFacilities.map((facility) => (
                  <Marker key={facility.id} position={[facility.lat, facility.lon]}>
                    <Tooltip direction="top" opacity={1}>
                      <div className="text-center">
                        <p className="font-bold text-gray-900">{facility.name}</p>
                        <p className="text-xs text-gray-600">{facility.type}</p>
                      </div>
                    </Tooltip>
                  </Marker>
                ))}
              </MapContainer>

              {/* Layer Controls */}
              <div className="absolute top-4 right-4 bg-navy-dark/80 backdrop-blur-md p-3 rounded-lg border border-navy-medium">
                <h4 className="text-white text-sm font-semibold mb-2">Map Layers</h4>
                <div className="space-y-2">
                  {[
                    { id: 'incidents', label: 'Incidents', color: 'text-red-400' },
                    { id: 'teams', label: 'Response Teams', color: 'text-cyan-400' },
                    { id: 'facilities', label: 'Emergency Facilities', color: 'text-green-400' },
                  ].map((layer) => (
                    <button
                      key={layer.id}
                      onClick={() => setActiveLayers(prev => prev.includes(layer.id) ? prev.filter(l => l !== layer.id) : [...prev, layer.id])}
                      className={`flex items-center space-x-2 text-xs ${activeLayers.includes(layer.id) ? 'text-gray-200' : 'text-gray-500'}`}
                    >
                      <div className={`w-2 h-2 rounded-full ${activeLayers.includes(layer.id) ? layer.color : 'bg-gray-700'}`}></div>
                      <span>{layer.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT - Incident Details & Response */}
        <div className="lg:col-span-3">
          {selectedIncident ? (
            <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-4 border border-navy-medium/50 h-[650px] flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">Incident Details</h3>
                <button
                  onClick={() => setSelectedIncident(null)}
                  className="text-gray-400 hover:text-white"
                >
                  Close
                </button>
              </div>

              {/* Status Badge */}
              <div className="flex items-center space-x-2 mb-4">
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  selectedIncident.severity === 'critical' ? 'bg-red-900/30 text-red-400 border border-red-700' :
                  selectedIncident.severity === 'high' ? 'bg-orange-900/30 text-orange-400 border border-orange-700' :
                  'bg-yellow-900/30 text-yellow-400 border border-yellow-700'
                }`}>
                  {selectedIncident.severity.toUpperCase()}
                </span>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  selectedIncident.verificationStatus === 'verified' ? 'bg-green-900/30 text-green-400 border border-green-700' :
                  selectedIncident.verificationStatus === 'under_review' ? 'bg-blue-900/30 text-blue-400 border border-blue-700' :
                  'bg-yellow-900/30 text-yellow-400 border border-yellow-700'
                }`}>
                  {selectedIncident.verificationStatus.replace('_', ' ')}
                </span>
              </div>

              {/* Tabs */}
              <div className="flex space-x-2 mb-4 border-b border-navy-medium/50">
                {['TRIAGE', 'RESPONSE', 'DETAILS', 'HISTORY'].map((tab) => (
                  <button
                    key={tab}
                    className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                      tab === 'TRIAGE' ? 'bg-cyan-900/30 text-cyan-accent border-t border-cyan-accent' : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                <div>
                  <h4 className="text-white font-medium text-sm mb-2">Description</h4>
                  <p className="text-gray-300 text-sm leading-relaxed">{selectedIncident.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-gray-400 text-xs">Location</p>
                    <p className="text-white text-sm">{selectedIncident.locationName}</p>
                    <p className="text-gray-400 text-xs">{selectedIncident.district}, {selectedIncident.state}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs">Reported</p>
                    <p className="text-white text-sm">{selectedIncident.reportedTime}</p>
                    <p className="text-gray-400 text-xs">{selectedIncident.source}</p>
                  </div>
                </div>

                <div>
                  <h4 className="text-white font-medium text-sm mb-2">AI Risk Assessment</h4>
                  <div className="p-3 bg-navy-dark/30 rounded-lg text-sm space-y-1">
                    <p>Severity: <span className="text-red-400 font-semibold">{selectedIncident.severity.toUpperCase()}</span></p>
                    <p>Recommended: <span className="text-cyan-400">Immediate response required</span></p>
                    <p>Verified: <span className="text-green-400">{selectedIncident.verificationStatus === 'verified' ? 'Yes' : 'Pending'}</span></p>
                  </div>
                </div>

                {selectedIncident.assignedTeam && (
                  <div>
                    <h4 className="text-white font-medium text-sm mb-2">Response Team</h4>
                    <div className="p-3 bg-cyan-900/20 rounded-lg border border-cyan-900/50">
                      <p className="text-cyan-accent font-medium">{selectedIncident.assignedTeam}</p>
                      <p className="text-xs text-gray-400 mt-1">Status: Active</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="mt-4 pt-4 border-t border-navy-medium/50 space-y-2">
                <button className="w-full py-2 bg-green-900/30 hover:bg-green-900/50 text-green-400 rounded-lg text-sm font-medium">
                  Verify Incident
                </button>
                <button className="w-full py-2 bg-cyan-900/30 hover:bg-cyan-900/50 text-cyan-accent rounded-lg text-sm font-medium">
                  Assign Response Team
                </button>
                <button className="w-full py-2 bg-orange-900/30 hover:bg-orange-900/50 text-orange-400 rounded-lg text-sm font-medium">
                  Update Status
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-8 border border-navy-medium/50 flex items-center justify-center h-[650px]">
              <div className="text-center">
                <div className="w-16 h-16 bg-navy-dark rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <p className="text-gray-400">Select an incident from the queue to view details</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default EmergencyCommandCentre
