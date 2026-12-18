import React, { useState, useEffect, useCallback } from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { useLocation } from '../contexts/LocationContext'

interface RoadCondition {
  id: string
  name: string
  lat: number
  lon: number
  condition: 'Clear' | 'Snow-covered' | 'Icy' | 'Partially Blocked' | 'Fully Blocked' | 'Clearance in Progress'
  snowAccumulation?: number
  lastReported: string
  priority: 'High' | 'Medium' | 'Low'
}

interface ClearanceTask {
  id: string
  roadId: string
  roadName: string
  status: 'Open' | 'Assigned' | 'In Progress' | 'Completed' | 'Blocked'
  teamId: string
  priority: 'High' | 'Medium' | 'Low'
  assignedTo: string
  startTime?: string
  estimatedCompletion?: string
}

const RoadClearance: React.FC = () => {
  const { location } = useLocation()
  const [roadConditions, setRoadConditions] = useState<RoadCondition[]>([])
  const [tasks, setTasks] = useState<ClearanceTask[]>([])
  const [filter, setFilter] = useState<string>('all')
  const [loading, setLoading] = useState(true)
  const [role, setRole] = useState<'user' | 'admin'>('admin')

  const demoRoadConditions: RoadCondition[] = [
    { id: '1', name: 'Srinagar-Gulmarg Highway (NH-701)', lat: 34.0837, lon: 74.7973, condition: 'Snow-covered', snowAccumulation: 35, lastReported: '2 hours ago', priority: 'High' },
    { id: '2', name: 'Manali-Leh Highway (NH-3)', lat: 32.2392, lon: 77.1967, condition: 'Partially Blocked', snowAccumulation: 45, lastReported: '1 hour ago', priority: 'High' },
    { id: '3', name: 'Jammu-Srinagar Highway (NH-44)', lat: 32.7333, lon: 74.8500, condition: 'Clearance in Progress', snowAccumulation: 15, lastReported: '30 minutes ago', priority: 'High' },
    { id: '4', name: 'Rohtang Pass Road', lat: 32.2767, lon: 77.0589, condition: 'Fully Blocked', snowAccumulation: 50, lastReported: '4 hours ago', priority: 'Critical' },
    { id: '5', name: 'Leh-Kargil Highway (NH-1)', lat: 34.1536, lon: 77.5776, condition: 'Icy', snowAccumulation: 20, lastReported: '1 hour ago', priority: 'Medium' },
  ]

  const demoTasks: ClearanceTask[] = [
    { id: 'T1', roadId: '1', roadName: 'Srinagar-Gulmarg Highway (NH-701)', status: 'Assigned', teamId: 'Team A', priority: 'High', assignedTo: 'Snow Plow Unit 1', startTime: '2 hours ago' },
    { id: 'T2', roadId: '3', roadName: 'Jammu-Srinagar Highway (NH-44)', status: 'In Progress', teamId: 'Team B', priority: 'High', assignedTo: 'Snow Plow Unit 2', startTime: '1 hour ago', estimatedCompletion: '30 min remaining' },
    { id: 'T3', roadId: '4', roadName: 'Rohtang Pass Road', status: 'Open', teamId: 'Team C', priority: 'Critical', assignedTo: 'Snow Plow Unit 3' },
    { id: 'T4', roadId: '5', roadName: 'Leh-Kargil Highway (NH-1)', status: 'Completed', teamId: 'Team D', priority: 'Medium', assignedTo: 'Snow Plow Unit 4', startTime: '4 hours ago', estimatedCompletion: 'Completed' },
    { id: 'T5', roadId: '2', roadName: 'Manali-Leh Highway (NH-3)', status: 'Assigned', teamId: 'Team E', priority: 'High', assignedTo: 'Snow Plow Unit 5' },
  ]

  const fetchRoadData = useCallback(async () => {
    setLoading(true)
    try {
      setRoadConditions(demoRoadConditions)
      setTasks(demoTasks)
    } catch (error) {
      console.error('Failed to fetch road data:', error)
      setRoadConditions(demoRoadConditions)
      setTasks(demoTasks)
    } finally {
      setLoading(false)
    }
  }, [location])

  useEffect(() => {
    fetchRoadData()
  }, [fetchRoadData])

  const filteredRoads = filter === 'all' ? roadConditions : roadConditions.filter(r => r.condition === filter)

  const getConditionColor = (condition: string) => {
    switch (condition) {
      case 'Clear': return 'bg-green-500'
      case 'Snow-covered': return 'bg-cyan-500'
      case 'Icy': return 'bg-blue-500'
      case 'Partially Blocked': return 'bg-yellow-500'
      case 'Fully Blocked': return 'bg-red-500'
      case 'Clearance in Progress': return 'bg-orange-500'
      default: return 'bg-gray-500'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-accent border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-400">Loading Road Clearance Data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
        <div>
          <h1 className="text-3xl font-bold text-white">Road Clearance Management</h1>
          <p className="text-gray-400 mt-1">Monitor road conditions and manage snow-clearance operations in {location.state}</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="relative">
            <select value={role} onChange={(e) => setRole(e.target.value as 'user' | 'admin')} className="bg-navy-dark border border-navy-medium text-white rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-cyan-accent text-sm">
              <option value="user">Public View</option>
              <option value="admin">Administrator</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-4 border border-navy-medium/50">
          <p className="text-gray-400 text-sm">Total Roads Monitored</p>
          <p className="text-2xl font-bold text-white">{roadConditions.length}</p>
        </div>
        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-4 border border-navy-medium/50">
          <p className="text-gray-400 text-sm">Blocked Roads</p>
          <p className="text-2xl font-bold text-red-400">{roadConditions.filter(r => r.condition === 'Fully Blocked').length}</p>
        </div>
        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-4 border border-navy-medium/50">
          <p className="text-gray-400 text-sm">Active Clearance Ops</p>
          <p className="text-2xl font-bold text-orange-400">{tasks.filter(t => t.status === 'In Progress').length}</p>
        </div>
        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-4 border border-navy-medium/50">
          <p className="text-gray-400 text-sm">Completed Today</p>
          <p className="text-2xl font-bold text-green-400">{tasks.filter(t => t.status === 'Completed').length}</p>
        </div>
      </div>

      <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
        <h3 className="text-lg font-semibold text-white mb-4">Road Conditions Map</h3>
        <div className="h-[500px] rounded-lg overflow-hidden relative">
          <MapContainer center={[location.lat, location.lon]} zoom={11} style={{ height: '100%', width: '100%' }} zoomControl={false}>
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {roadConditions.map((road) => (
              <Marker key={road.id} position={[road.lat, road.lon]}>
                <Popup>
                  <div className="text-center">
                    <p className="font-bold text-gray-900">{road.name}</p>
                    <p className="text-sm text-gray-600">{road.condition}</p>
                    {road.snowAccumulation && <p className="text-xs text-cyan-700 mt-1">{road.snowAccumulation} cm snow</p>}
                    <p className="text-xs text-gray-500">Last reported: {road.lastReported}</p>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>

          <div className="absolute bottom-4 left-4 bg-navy-dark/80 backdrop-blur-md p-3 rounded-lg border border-navy-medium">
            <h4 className="text-white text-sm font-semibold mb-2">Road Conditions</h4>
            <div className="space-y-1">
              <div className="flex items-center space-x-2"><div className="w-3 h-3 bg-green-500 rounded-full"></div><span className="text-gray-300 text-xs">Clear</span></div>
              <div className="flex items-center space-x-2"><div className="w-3 h-3 bg-cyan-500 rounded-full"></div><span className="text-gray-300 text-xs">Snow-covered</span></div>
              <div className="flex items-center space-x-2"><div className="w-3 h-3 bg-blue-500 rounded-full"></div><span className="text-gray-300 text-xs">Icy</span></div>
              <div className="flex items-center space-x-2"><div className="w-3 h-3 bg-yellow-500 rounded-full"></div><span className="text-gray-300 text-xs">Partially Blocked</span></div>
              <div className="flex items-center space-x-2"><div className="w-3 h-3 bg-red-500 rounded-full"></div><span className="text-gray-300 text-xs">Fully Blocked</span></div>
              <div className="flex items-center space-x-2"><div className="w-3 h-3 bg-orange-500 rounded-full"></div><span className="text-gray-300 text-xs">Clearance in Progress</span></div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
          <h3 className="text-lg font-semibold text-white mb-4">Road Conditions</h3>
          <div className="space-y-3">
            {filteredRoads.map((road) => (
              <div key={road.id} className="p-4 bg-navy-dark/30 rounded-lg">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-white font-medium">{road.name}</p>
                    <p className="text-gray-400 text-sm">{road.condition}</p>
                    <p className="text-gray-500 text-xs mt-1">Last reported: {road.lastReported}</p>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-xs font-semibold ${road.condition === 'Fully Blocked' ? 'bg-red-900/30 text-red-400' : road.condition === 'Clear' ? 'bg-green-900/30 text-green-400' : 'bg-cyan-900/30 text-cyan-400'}`}>{road.condition}</div>
                </div>
                {road.snowAccumulation && (
                  <div className="mt-3">
                    <p className="text-xs text-gray-400">Snow Accumulation</p>
                    <div className="w-full bg-navy-dark rounded-full h-2 mt-1">
                      <div className="bg-cyan-500 h-2 rounded-full" style={{ width: `${Math.min(road.snowAccumulation / 50 * 100, 100)}%` }}></div>
                    </div>
                  </div>
                )}
                <div className="mt-3">
                  <span className={`text-xs px-2 py-1 rounded ${road.priority === 'High' ? 'bg-red-900/20 text-red-400' : road.priority === 'Medium' ? 'bg-yellow-900/20 text-yellow-400' : 'bg-blue-900/20 text-blue-400'}`}>Priority: {road.priority}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-white">Clearance Tasks</h3>
            <span className="text-gray-400 text-sm">{tasks.filter(t => t.status === 'In Progress').length} Active</span>
          </div>
          <div className="space-y-3">
            {tasks.map((task) => (
              <div key={task.id} className="p-4 bg-navy-dark/30 rounded-lg">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <p className="text-white font-medium">{task.roadName}</p>
                    <p className="text-gray-400 text-sm text-xs mt-1">Team: {task.assignedTo} | Priority: {task.priority}</p>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-xs font-semibold ${task.status === 'Completed' ? 'bg-green-900/30 text-green-400' : task.status === 'In Progress' ? 'bg-orange-900/30 text-orange-400' : task.status === 'Assigned' ? 'bg-blue-900/30 text-blue-400' : 'bg-gray-900/30 text-gray-400'}`}>{task.status}</div>
                </div>
                
                {task.startTime && (
                  <div className="mt-3 flex items-center space-x-4">
                    <div><p className="text-xs text-gray-400">Started</p><p className="text-sm text-gray-300">{task.startTime}</p></div>
                    {task.estimatedCompletion && <div><p className="text-xs text-gray-400">Estimated</p><p className="text-sm text-cyan-300">{task.estimatedCompletion}</p></div>}
                  </div>
                )}

                {role === 'admin' && task.status === 'Open' && (
                  <div className="mt-3 pt-3 border-t border-navy-medium/50">
                    <button className="w-full py-2 bg-cyan-900/30 hover:bg-cyan-900/50 text-cyan-accent rounded-lg text-xs font-medium transition-colors">Assign Team</button>
                  </div>
                )}
                {role === 'admin' && task.status === 'Assigned' && (
                  <div className="mt-3 pt-3 border-t border-navy-medium/50">
                    <button className="w-full py-2 bg-orange-900/30 hover:bg-orange-900/50 text-orange-400 rounded-lg text-xs font-medium transition-colors">Mark as In Progress</button>
                  </div>
                )}
                {role === 'admin' && task.status === 'In Progress' && (
                  <div className="mt-3 pt-3 border-t border-navy-medium/50">
                    <button className="w-full py-2 bg-green-900/30 hover:bg-green-900/50 text-green-400 rounded-lg text-xs font-medium transition-colors">Mark as Completed</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-navy-light/50 backdrop-blur-md rounded-lg p-6 border border-navy-medium/50">
        <h3 className="text-lg font-semibold text-white mb-4">Instructions</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <h4 className="text-cyan-accent font-semibold">For the Public:</h4>
            <ul className="space-y-1 text-sm text-gray-300">
              <li>• Check road conditions before traveling</li>
              <li>• Avoid areas with "Fully Blocked" status</li>
              <li>• Allow extra travel time during snow removal</li>
            </ul>
          </div>
          <div className="space-y-2">
            <h4 className="text-cyan-accent font-semibold">For Administrators:</h4>
            <ul className="space-y-1 text-sm text-gray-300">
              <li>• Create and assign clearance tasks</li>
              <li>• Monitor team progress in real-time</li>
              <li>• Update road condition reports</li>
              <li>• Verify completed operations</li>
            </ul>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-navy-medium/50">
          <p className="text-xs text-gray-500">ℹ️ DEMO DATA: This is demonstration information for the hackathon.</p>
        </div>
      </div>
    </div>
  )
}

export default RoadClearance
