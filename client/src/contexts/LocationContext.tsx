// Location context for global location state management
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { INDIA_LOCATIONS, DEFAULT_LOCATION, Location } from '../lib/locations'

interface LocationContextType {
  location: Location
  setLocation: (location: Location) => void
  locations: Location[]
  states: string[]
  findLocation: (name: string) => Location | undefined
  findLocationsByState: (state: string) => Location[]
  isLoading: boolean
  lastUpdated: string | null
}

const LocationContext = createContext<LocationContextType | undefined>(undefined)

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [location, setLocation] = useState<Location>(DEFAULT_LOCATION)
  const [isLoading, setIsLoading] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<string | null>(null)

  const states = [...new Set(INDIA_LOCATIONS.map((loc) => loc.state))]

  const handleLocationChange = useCallback((newLocation: Location) => {
    setIsLoading(true)
    setLocation(newLocation)
    setLastUpdated(new Date().toISOString())
    setIsLoading(false)
  }, [])

  return (
    <LocationContext.Provider
      value={{
        location,
        setLocation: handleLocationChange,
        locations: INDIA_LOCATIONS,
        states,
        findLocation: (name: string) => INDIA_LOCATIONS.find((loc) => loc.name.toLowerCase() === name.toLowerCase()),
        findLocationsByState: (state: string) => INDIA_LOCATIONS.filter((loc) => loc.state.toLowerCase() === state.toLowerCase()),
        isLoading,
        lastUpdated,
      }}
    >
      {children}
    </LocationContext.Provider>
  )
}

export const useLocation = () => {
  const context = useContext(LocationContext)
  if (!context) {
    throw new Error('useLocation must be used within a LocationProvider')
  }
  return context
}

export default LocationContext
