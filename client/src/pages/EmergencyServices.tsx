
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
} from 'react-leaflet'

import 'leaflet/dist/leaflet.css'

import {
  Activity,
  Building2,
  Hospital,
  Flame,
  Shield,
  Tent,
  MapPin,
  Phone,
  Search,
  RefreshCw,
  ExternalLink,
  Navigation,
  Clock,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react'

import { useLocation } from '../contexts/LocationContext'

// ======================================================
// TYPES
// ======================================================

interface EmergencyFacility {
  id: string
  name: string
  type: string
  latitude: number
  longitude: number
  distance: number
  address: string
  phone: string
  website: string
  operator: string
  openingHours: string
  osmType: string
  osmId: number
}

interface OverpassElement {
  type: string
  id: number
  lat?: number
  lon?: number
  center?: {
    lat: number
    lon: number
  }
  tags?: Record<string, string>
}

// ======================================================
// CONFIGURATION
// ======================================================

const SEARCH_RADIUS = 25000

const OVERPASS_ENDPOINTS = [
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass-api.de/api/interpreter',
]

const TILE_URL =
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

const AUTO_REFRESH_INTERVAL = 6 * 60 * 60 * 1000

// ======================================================
// DISTANCE CALCULATION
// ======================================================

function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRadians = (value: number) =>
    (value * Math.PI) / 180

  const dLat = toRadians(lat2 - lat1)
  const dLon = toRadians(lon2 - lon1)

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
    Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) ** 2

  return (
    6371 *
    2 *
    Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    )
  )
}

// ======================================================
// FACILITY CLASSIFICATION
// ======================================================

function classifyFacility(
  tags: Record<string, string>
): string {
  const amenity = tags.amenity || ''
  const healthcare = tags.healthcare || ''
  const emergency = tags.emergency || ''

  if (
    amenity === 'hospital' ||
    healthcare === 'hospital'
  ) {
    return 'Hospital'
  }

  if (
    amenity === 'clinic' ||
    amenity === 'doctors' ||
    healthcare === 'clinic'
  ) {
    return 'Clinic'
  }

  if (amenity === 'fire_station') {
    return 'Fire Station'
  }

  if (amenity === 'police') {
    return 'Police'
  }

  if (amenity === 'pharmacy') {
    return 'Pharmacy'
  }

  if (
    emergency === 'shelter' ||
    emergency === 'assembly_point' ||
    emergency === 'social_facility'
  ) {
    return 'Shelter'
  }

  if (
    emergency === 'rescue_station' ||
    emergency === 'rescue'
  ) {
    return 'Rescue Facility'
  }

  return 'Emergency Facility'
}

// ======================================================
// OVERPASS NORMALIZATION
// ======================================================

function normalizeFacilities(
  elements: OverpassElement[],
  centreLat: number,
  centreLon: number
): EmergencyFacility[] {
  const facilities: EmergencyFacility[] = []

  for (const element of elements) {
    const tags = element.tags || {}

    const name =
      tags.name ||
      tags['name:en'] ||
      tags.operator ||
      ''

    if (!name.trim()) continue

    const latitude = Number(
      element.lat ?? element.center?.lat
    )

    const longitude = Number(
      element.lon ?? element.center?.lon
    )

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    ) {
      continue
    }

    const distance = calculateDistance(
      centreLat,
      centreLon,
      latitude,
      longitude
    )

    if (distance > SEARCH_RADIUS / 1000) {
      continue
    }

    const addressParts = [
      tags['addr:housenumber'],
      tags['addr:street'],
      tags['addr:suburb'],
      tags['addr:city'],
      tags['addr:district'],
      tags['addr:state'],
    ].filter(Boolean)

    facilities.push({
      id: `${element.type}-${element.id}`,
      name,
      type: classifyFacility(tags),
      latitude,
      longitude,
      distance,
      address: addressParts.length
        ? addressParts.join(', ')
        : 'Address not recorded in OpenStreetMap',
      phone: tags.phone || tags['contact:phone'] || '',
      website:
        tags.website ||
        tags['contact:website'] ||
        '',
      operator: tags.operator || '',
      openingHours: tags.opening_hours || '',
      osmType: element.type,
      osmId: element.id,
    })
  }

  const unique = new Map<string, EmergencyFacility>()

  facilities.forEach(facility => {
    unique.set(facility.id, facility)
  })

  return Array.from(unique.values()).sort(
    (a, b) => a.distance - b.distance
  )
}

// ======================================================
// OVERPASS REQUEST
// ======================================================

async function requestFacilities(
  latitude: number,
  longitude: number
): Promise<EmergencyFacility[]> {
  const query = `
[out:json][timeout:30];
(
  node(around:${SEARCH_RADIUS},${latitude},${longitude})["amenity"~"hospital|clinic|doctors|fire_station|police|pharmacy"];
  way(around:${SEARCH_RADIUS},${latitude},${longitude})["amenity"~"hospital|clinic|doctors|fire_station|police|pharmacy"];
  relation(around:${SEARCH_RADIUS},${latitude},${longitude})["amenity"~"hospital|clinic|doctors|fire_station|police|pharmacy"];

  node(around:${SEARCH_RADIUS},${latitude},${longitude})["emergency"~"shelter|assembly_point|social_facility|rescue_station|rescue"];
  way(around:${SEARCH_RADIUS},${latitude},${longitude})["emergency"~"shelter|assembly_point|social_facility|rescue_station|rescue"];
  relation(around:${SEARCH_RADIUS},${latitude},${longitude})["emergency"~"shelter|assembly_point|social_facility|rescue_station|rescue"];
);
out center tags;
`

  let lastError: Error | null = null

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController()

    const timeout = window.setTimeout(
      () => controller.abort(),
      35000
    )

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type':
            'application/x-www-form-urlencoded;charset=UTF-8',
          Accept: 'application/json',
        },
        body: new URLSearchParams({
          data: query,
        }).toString(),
        signal: controller.signal,
      })

      if (!response.ok) {
        throw new Error(
          `OpenStreetMap request failed: HTTP ${response.status}`
        )
      }

      const data = await response.json()

      if (!Array.isArray(data.elements)) {
        throw new Error(
          'OpenStreetMap returned an invalid response.'
        )
      }

      return normalizeFacilities(
        data.elements,
        latitude,
        longitude
      )
    } catch (error) {
      lastError =
        error instanceof Error
          ? error
          : new Error('Facility request failed.')

      console.warn(
        `Overpass endpoint failed: ${endpoint}`,
        lastError
      )
    } finally {
      window.clearTimeout(timeout)
    }
  }

  throw lastError ||
    new Error('All facility data providers are unavailable.')
}

// ======================================================
// HELPERS
// ======================================================

function getFacilityColor(type: string): string {
  switch (type) {
    case 'Hospital':
      return '#356FAD'

    case 'Clinic':
      return '#087F83'

    case 'Fire Station':
      return '#D97745'

    case 'Police':
      return '#6176B9'

    case 'Shelter':
      return '#168C63'

    case 'Pharmacy':
      return '#8173BC'

    default:
      return '#087F83'
  }
}

function FacilityIcon({
  type,
  size = 19,
}: {
  type: string
  size?: number
}) {
  switch (type) {
    case 'Hospital':
      return <Hospital size={size} />

    case 'Clinic':
      return <Building2 size={size} />

    case 'Fire Station':
      return <Flame size={size} />

    case 'Police':
      return <Shield size={size} />

    case 'Shelter':
      return <Tent size={size} />

    default:
      return <MapPin size={size} />
  }
}

function formatDate(value: string | null): string {
  if (!value) return 'Not available'

  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// ======================================================
// REUSABLE METRIC CARD
// ======================================================

const MetricCard: React.FC<{
  title: string
  value: number
  icon: React.ReactNode
  color: string
}> = ({
  title,
  value,
  icon,
  color,
}) => (
  <article className="min-w-0 rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm transition hover:shadow-md">
    <div className="flex items-center justify-between gap-3">
      <p className="text-xs font-semibold text-[#718691]">
        {title}
      </p>

      <span style={{ color }}>
        {icon}
      </span>
    </div>

    <p className="mt-3 text-3xl font-extrabold text-[#19343B]">
      {value}
    </p>

    <p className="mt-1 text-[10px] text-[#82969A]">
      Community-mapped records
    </p>
  </article>
)

// ======================================================
// MAIN EMERGENCY SERVICES PAGE
// ======================================================

const EmergencyServices: React.FC = () => {
  const { location } = useLocation()

  const [facilities, setFacilities] = useState<EmergencyFacility[]>([])

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const [error, setError] = useState<string | null>(null)

  const [lastUpdated, setLastUpdated] =
    useState<string | null>(null)

  const [searchTerm, setSearchTerm] = useState('')

  const [category, setCategory] = useState('all')

  const [selectedFacility, setSelectedFacility] =
    useState<EmergencyFacility | null>(null)

  // ====================================================
  // FETCH FACILITIES
  // ====================================================

  const loadDirectory = useCallback(
    async (manual = false) => {
      setError(null)

      if (manual) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }

      try {
        const result = await requestFacilities(
          location.lat,
          location.lon
        )

        setFacilities(result)
        setLastUpdated(new Date().toISOString())

        console.info(
          '[PREVENTA EMERGENCY SERVICES]',
          {
            location: location.name,
            records: result.length,
          }
        )
      } catch (err) {
        console.error(
          'Facility directory error:',
          err
        )

        setError(
          err instanceof Error
            ? err.message
            : 'Emergency facility data could not be retrieved.'
        )
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [
      location.lat,
      location.lon,
      location.name,
    ]
  )

  // ====================================================
  // INITIAL LOAD AND LOCATION CHANGES
  // ====================================================

  useEffect(() => {
    setFacilities([])
    setLastUpdated(null)
    setSelectedFacility(null)

    void loadDirectory()

  }, [loadDirectory])

  // ====================================================
  // PERIODIC REFRESH
  // ====================================================

  useEffect(() => {
    const timer = window.setInterval(() => {
      void loadDirectory()
    }, AUTO_REFRESH_INTERVAL)

    return () => window.clearInterval(timer)
  }, [loadDirectory])

  // ====================================================
  // SEARCH AND FILTER
  // ====================================================

  const filteredFacilities = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()

    return facilities.filter(facility => {
      const matchesCategory =
        category === 'all' ||
        facility.type === category

      const matchesSearch =
        !query ||
        facility.name.toLowerCase().includes(query) ||
        facility.type.toLowerCase().includes(query) ||
        facility.address.toLowerCase().includes(query)

      return matchesCategory && matchesSearch
    })
  }, [
    facilities,
    searchTerm,
    category,
  ])

  // ====================================================
  // LIVE COUNTS
  // ====================================================

  const hospitalCount = facilities.filter(
    item => item.type === 'Hospital'
  ).length

  const clinicCount = facilities.filter(
    item => item.type === 'Clinic'
  ).length

  const fireCount = facilities.filter(
    item => item.type === 'Fire Station'
  ).length

  const policeCount = facilities.filter(
    item => item.type === 'Police'
  ).length

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <div className="w-full min-w-0 space-y-5 pb-10">

      {/* ==============================================
          PAGE HEADER
          ============================================== */}

      <section className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#19343B] md:text-3xl">
            Emergency Services
          </h1>

          <p className="mt-2 text-sm text-[#647B89]">
            Mapped emergency facilities near {location.name}, {location.state}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadDirectory(true)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#087F83] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#06666B] disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={refreshing ? 'animate-spin' : ''}
          />

          {refreshing ? 'Refreshing...' : 'Refresh Directory'}
        </button>
      </section>

      {/* ==============================================
          EMERGENCY CALL BANNER
          ============================================== */}

      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-red-200 bg-[#FFF2F2] p-5 md:flex-row md:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-red-600">
            <AlertCircle size={25} />
          </div>

          <div>
            <h2 className="text-sm font-bold text-[#8F2525]">
              India Emergency Response Support System
            </h2>

            <p className="mt-1 text-xs leading-5 text-[#9C4545]">
              For immediate police, fire or medical emergencies,
              dial the nationwide emergency number.
            </p>
          </div>
        </div>

        <a
          href="tel:112"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-red-700"
        >
          <Phone size={18} />
          Call 112
        </a>
      </section>

      {/* THE EMPTY YELLOW WARNING BANNER HAS BEEN REMOVED */}

      {/* ==============================================
          FACILITY METRICS
          ============================================== */}

      <section className="grid min-w-0 grid-cols-2 gap-3 xl:grid-cols-4">
        <MetricCard
          title="Mapped Hospitals"
          value={loading ? 0 : hospitalCount}
          icon={<Hospital size={21} />}
          color="#356FAD"
        />

        <MetricCard
          title="Mapped Clinics"
          value={loading ? 0 : clinicCount}
          icon={<Building2 size={21} />}
          color="#087F83"
        />

        <MetricCard
          title="Fire Stations"
          value={loading ? 0 : fireCount}
          icon={<Flame size={21} />}
          color="#D97745"
        />

        <MetricCard
          title="Police Facilities"
          value={loading ? 0 : policeCount}
          icon={<Shield size={21} />}
          color="#6176B9"
        />
      </section>

      {/* ==============================================
          SEARCH AND FILTERS
          ============================================== */}

      <section className="rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">

          <div>
            <label className="mb-2 block text-xs font-semibold text-[#647B89]">
              Search facilities
            </label>

            <div className="flex items-center gap-2 rounded-xl border border-[#D8E4EC] bg-[#F7FAFC] px-3 py-3">
              <Search
                size={17}
                className="shrink-0 text-[#82969A]"
              />

              <input
                type="search"
                value={searchTerm}
                onChange={event =>
                  setSearchTerm(event.target.value)
                }
                placeholder="Search hospital, police, clinic..."
                className="w-full min-w-0 bg-transparent text-sm text-[#19343B] outline-none placeholder:text-[#82969A]"
              />

              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  aria-label="Clear search"
                  className="text-[#82969A] hover:text-[#087F83]"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-[#647B89]">
              Facility category
            </label>

            <select
              value={category}
              onChange={event =>
                setCategory(event.target.value)
              }
              className="w-full rounded-xl border border-[#D8E4EC] bg-[#F7FAFC] px-3 py-3 text-sm text-[#19343B] outline-none focus:border-[#087F83]"
            >
              <option value="all">All Categories</option>
              <option value="Hospital">Hospitals</option>
              <option value="Clinic">Clinics</option>
              <option value="Fire Station">Fire Stations</option>
              <option value="Police">Police Facilities</option>
              <option value="Pharmacy">Pharmacies</option>
              <option value="Shelter">Shelters</option>
              <option value="Rescue Facility">Rescue Facilities</option>
              <option value="Emergency Facility">Other Facilities</option>
            </select>
          </div>
        </div>
      </section>

      {/* ==============================================
          NEARBY FACILITY MAP
          ============================================== */}

      <section className="overflow-hidden rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#19343B]">
              Nearby Facility Map
            </h2>

            <p className="mt-1 text-xs text-[#82969A]">
              Showing mapped facilities within 25 km
            </p>
          </div>

          <span className="rounded-lg bg-[#E9F6F4] px-3 py-2 text-xs font-semibold text-[#087F83]">
            {loading ? 'Loading...' : `${filteredFacilities.length} results`}
          </span>
        </div>

        <div className="relative h-[480px] overflow-hidden rounded-xl border border-[#D8E4EC] bg-[#EDF4F8]">

          <MapContainer
            key={`${location.lat}-${location.lon}`}
            center={[location.lat, location.lon]}
            zoom={12}
            scrollWheelZoom
            style={{
              height: '100%',
              width: '100%',
              background: '#EDF4F8',
            }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url={TILE_URL}
              maxZoom={19}
            />

            {/* SELECTED LOCATION */}

            <CircleMarker
              center={[location.lat, location.lon]}
              radius={8}
              pathOptions={{
                color: '#FFFFFF',
                weight: 3,
                fillColor: '#356FAD',
                fillOpacity: 1,
              }}
            >
              <Popup>
                <strong>{location.name}</strong>
                <p className="text-xs">
                  Selected location
                </p>
              </Popup>
            </CircleMarker>

            {/* FACILITY MARKERS */}

            {filteredFacilities.map(facility => (
              <CircleMarker
                key={facility.id}
                center={[
                  facility.latitude,
                  facility.longitude,
                ]}
                radius={
                  selectedFacility?.id === facility.id
                    ? 10
                    : 7
                }
                pathOptions={{
                  color: '#FFFFFF',
                  weight: 2,
                  fillColor: getFacilityColor(facility.type),
                  fillOpacity: 0.95,
                }}
                eventHandlers={{
                  click: () => setSelectedFacility(facility),
                }}
              >
                <Popup>
                  <div className="min-w-[170px]">
                    <strong>{facility.name}</strong>

                    <p className="mt-1 text-xs">
                      {facility.type}
                    </p>

                    <p className="mt-1 text-xs">
                      {facility.distance.toFixed(1)} km away
                    </p>
                  </div>
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>

          {/* MAP LOADING */}

          {loading && (
            <div className="absolute right-4 top-4 z-[500] rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[#087F83] shadow">
              <RefreshCw
                size={13}
                className="mr-2 inline animate-spin"
              />
              Loading facilities
            </div>
          )}

          {/* MAP LEGEND */}

          <div className="absolute bottom-4 left-4 z-[400] rounded-xl border border-[#D8E4EC] bg-white/95 p-4 shadow-lg">
            <p className="mb-3 text-xs font-bold text-[#19343B]">
              Facility Legend
            </p>

            <div className="space-y-2">
              {[
                { name: 'Hospital', color: '#356FAD' },
                { name: 'Clinic', color: '#087F83' },
                { name: 'Fire Station', color: '#D97745' },
                { name: 'Police', color: '#6176B9' },
                { name: 'Shelter', color: '#168C63' },
              ].map(item => (
                <div
                  key={item.name}
                  className="flex items-center gap-2"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: item.color }}
                  />

                  <span className="text-[10px] text-[#526A78]">
                    {item.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* MAP SOURCE */}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] text-[#82969A]">
            © OpenStreetMap contributors
          </p>

          <p className="text-[10px] text-[#82969A]">
            Last updated: {formatDate(lastUpdated)}
          </p>
        </div>
      </section>

      {/* ==============================================
          SELECTED FACILITY DETAILS
          ============================================== */}

      {selectedFacility && (
        <section className="rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                style={{
                  background: '#E9F6F4',
                  color: getFacilityColor(selectedFacility.type),
                }}
              >
                <FacilityIcon
                  type={selectedFacility.type}
                  size={22}
                />
              </div>

              <div className="min-w-0">
                <h2 className="break-words text-lg font-bold text-[#19343B]">
                  {selectedFacility.name}
                </h2>

                <p className="mt-1 text-xs text-[#718691]">
                  {selectedFacility.type}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedFacility(null)}
              aria-label="Close facility details"
              className="rounded-lg p-2 text-[#82969A] hover:bg-[#F1F6F9]"
            >
              <X size={19} />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <p className="text-[10px] font-semibold uppercase text-[#82969A]">
                Address
              </p>

              <p className="mt-1 text-sm text-[#19343B]">
                {selectedFacility.address}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase text-[#82969A]">
                Distance
              </p>

              <p className="mt-1 text-sm font-semibold text-[#19343B]">
                {selectedFacility.distance.toFixed(2)} km
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase text-[#82969A]">
                Phone
              </p>

              <p className="mt-1 text-sm text-[#19343B]">
                {selectedFacility.phone || 'Not recorded'}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase text-[#82969A]">
                Opening Hours
              </p>

              <p className="mt-1 text-sm text-[#19343B]">
                {selectedFacility.openingHours || 'Not recorded'}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase text-[#82969A]">
                Operator
              </p>

              <p className="mt-1 text-sm text-[#19343B]">
                {selectedFacility.operator || 'Not recorded'}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            {selectedFacility.phone && (
              <a
                href={`tel:${selectedFacility.phone.replace(/[^\d+]/g, '')}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#087F83] px-4 py-3 text-xs font-bold text-white"
              >
                <Phone size={15} />
                Call Facility
              </a>
            )}

            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${selectedFacility.latitude},${selectedFacility.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-[#D8E4EC] px-4 py-3 text-xs font-bold text-[#087F83]"
            >
              <Navigation size={15} />
              Get Directions
            </a>

            <a
              href={`https://www.openstreetmap.org/${selectedFacility.osmType}/${selectedFacility.osmId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-[#D8E4EC] px-4 py-3 text-xs font-bold text-[#087F83]"
            >
              View OSM Record
              <ExternalLink size={14} />
            </a>
          </div>
        </section>
      )}

      {/* ==============================================
          FACILITY DIRECTORY
          ============================================== */}

      <section className="rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#19343B]">
              Emergency Facility Directory
            </h2>

            <p className="mt-1 text-xs text-[#718691]">
              Facilities ordered by distance from {location.name}
            </p>
          </div>

          <span className="rounded-lg bg-[#E9F6F4] px-3 py-2 text-xs font-semibold text-[#087F83]">
            {filteredFacilities.length} facilities
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-[180px] items-center justify-center">
            <RefreshCw
              className="animate-spin text-[#087F83]"
              size={26}
            />
          </div>
        ) : error && facilities.length === 0 ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5">
            <div className="flex items-center gap-3">
              <AlertCircle
                className="shrink-0 text-red-600"
                size={22}
              />

              <div>
                <h3 className="text-sm font-bold text-red-800">
                  Facility directory unavailable
                </h3>

                <p className="mt-1 text-xs leading-5 text-red-700">
                  {error}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void loadDirectory(true)}
              disabled={refreshing}
              className="mt-4 rounded-lg bg-[#087F83] px-4 py-2 text-xs font-semibold text-white"
            >
              Retry
            </button>
          </div>
        ) : filteredFacilities.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D8E4EC] bg-[#F7FAFC] p-8 text-center">
            <Building2
              size={27}
              className="mx-auto text-[#82969A]"
            />

            <h3 className="mt-3 text-sm font-bold text-[#19343B]">
              No matching facilities found
            </h3>

            <p className="mt-2 text-xs text-[#718691]">
              No matching named facilities were returned
              for this location and category.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredFacilities.slice(0, 60).map(facility => (
              <button
                type="button"
                key={facility.id}
                onClick={() => {
                  setSelectedFacility(facility)
                  window.scrollTo({
                    top: 0,
                    behavior: 'smooth',
                  })
                }}
                className={`min-w-0 rounded-xl border p-5 text-left transition ${
                  selectedFacility?.id === facility.id
                    ? 'border-[#087F83] bg-[#E9F6F4]'
                    : 'border-[#E3EAF0] bg-white hover:border-[#A6D5CE] hover:bg-[#F7FAFC]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        background: '#E9F6F4',
                        color: getFacilityColor(facility.type),
                      }}
                    >
                      <FacilityIcon type={facility.type} />
                    </div>

                    <div className="min-w-0">
                      <h3 className="break-words text-sm font-bold text-[#19343B]">
                        {facility.name}
                      </h3>

                      <span className="mt-1 inline-block text-[10px] font-semibold text-[#087F83]">
                        {facility.type}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold text-[#19343B]">
                      {facility.distance.toFixed(1)} km
                    </p>

                    <p className="text-[10px] text-[#82969A]">
                      away
                    </p>
                  </div>
                </div>

                <p className="mt-4 line-clamp-2 text-xs leading-5 text-[#647B89]">
                  {facility.address}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7EEF3] pt-3">
                  <span className="text-[10px] text-[#82969A]">
                    OSM {facility.osmType} · {facility.osmId}
                  </span>

                  <span className="text-[10px] font-semibold text-[#087F83]">
                    View Details →
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* ==============================================
          DATA SOURCE
          ============================================== */}

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D8E4EC] py-4">
        <div className="flex items-center gap-2 text-xs text-[#718691]">
          <CheckCircle2
            size={14}
            className="text-[#087F83]"
          />

          OpenStreetMap community data
        </div>

        <div className="flex items-center gap-2 text-xs text-[#82969A]">
          <Clock size={13} />

          Last retrieved: {formatDate(lastUpdated)}
        </div>
      </footer>

    </div>
  )
}

export default EmergencyServices
