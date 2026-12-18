import React, { useState, useEffect } from 'react'
import { useLocation } from '../contexts/LocationContext'
import { INDIA_LOCATIONS, findLocation, getIndianStates } from '../lib/locations'

export const LocationSelector: React.FC = () => {
  const { location, setLocation, states } = useLocation()
  const [isExpanded, setIsExpanded] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedState, setSelectedState] = useState<string>('')

  const filteredLocations = INDIA_LOCATIONS.filter((loc) => {
    const matchesSearch = loc.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          loc.state.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          loc.district.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesState = selectedState === '' || loc.state === selectedState
    return matchesSearch && matchesState
  })

  const handleLocationSelect = (selectedLocation: typeof INDIA_LOCATIONS[0]) => {
    setLocation(selectedLocation)
    setIsExpanded(false)
    setSearchTerm('')
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center space-x-2 bg-navy-light hover:bg-navy-medium transition-colors px-4 py-2 rounded-lg border border-navy-medium text-sm font-medium text-white"
      >
        <svg className="w-4 h-4 text-cyan-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        <span>{location.name}</span>
        <span className="text-xs text-gray-400">({location.state})</span>
        <svg className={`w-4 h-4 transition-transform ${isExpanded ? 'transform rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      
      {isExpanded && (
        <div className="absolute top-full right-0 mt-2 w-80 bg-navy-dark border border-navy-medium rounded-lg shadow-xl z-50 max-h-[70vh] overflow-y-auto">
          <div className="p-4">
            <div className="mb-4">
              <input
                type="text"
                placeholder="Search locations..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-navy-dark border border-navy-medium text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-accent"
              />
            </div>
            
            <div className="mb-4">
              <label className="text-gray-400 text-xs uppercase tracking-wider mb-2 block">Filter by State</label>
              <select
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                className="w-full bg-navy-dark border border-navy-medium text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-accent"
              >
                <option value="">All States</option>
                {states.map((state) => (
                  <option key={state} value={state}>{state}</option>
                ))}
              </select>
            </div>

            <div className="text-xs text-gray-400 uppercase tracking-wider mb-2">Locations</div>
            <div className="space-y-1">
              {filteredLocations.length > 0 ? (
                filteredLocations.map((loc) => (
                  <button
                    key={loc.name}
                    onClick={() => handleLocationSelect(loc)}
                    className={`w-full text-left px-3 py-2 rounded-md transition-colors ${
                      location.name === loc.name ? 'bg-cyan-900/30 text-cyan-accent' : 'hover:bg-navy-light text-gray-300'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="font-medium">{loc.name}</span>
                        <span className="text-xs text-gray-500 block">{loc.district}</span>
                      </div>
                      <span className="text-xs text-gray-400 whitespace-nowrap">{loc.state}</span>
                    </div>
                  </button>
                ))
              ) : (
                <div className="text-center py-4 text-gray-500 text-sm">No locations found</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
