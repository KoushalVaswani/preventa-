
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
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

interface OverpassResponse {
  elements?: OverpassElement[]
  osm3s?: {
    timestamp_osm_base?: string
  }
  remark?: string
}

interface FacilityQueryResult {
  facilities: EmergencyFacility[]
  osmDataUpdatedAt: string | null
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
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
]

const TILE_URL =
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

// Refresh the directory periodically. OpenStreetMap is community data, not a dispatch feed.
const AUTO_REFRESH_INTERVAL = 15 * 60 * 1000
const REQUEST_TIMEOUT_MS = 26000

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
): Promise<FacilityQueryResult> {
  // Restrict the response to named facilities because unnamed records are
  // discarded by normalizeFacilities anyway. nwr covers nodes, ways and relations.
  const query = `
[out:json][timeout:20];
(
  nwr(around:${SEARCH_RADIUS},${latitude},${longitude})["amenity"~"hospital|clinic|doctors|fire_station|police|pharmacy"]["name"];
  nwr(around:${SEARCH_RADIUS},${latitude},${longitude})["emergency"~"shelter|assembly_point|social_facility|rescue_station|rescue"]["name"];
);
out center tags;
`

  const failures: string[] = []

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController()
    let timedOut = false

    const timeout = window.setTimeout(() => {
      timedOut = true
      controller.abort()
    }, REQUEST_TIMEOUT_MS)

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          Accept: 'application/json',
        },
        body: new URLSearchParams({ data: query }).toString(),
        signal: controller.signal,
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}`)
      }

      const data = (await response.json()) as OverpassResponse

      if (data.remark) {
        throw new Error(data.remark)
      }

      if (!Array.isArray(data.elements)) {
        throw new Error('The map provider returned an invalid facility response.')
      }

      return {
        facilities: normalizeFacilities(data.elements, latitude, longitude),
        osmDataUpdatedAt: data.osm3s?.timestamp_osm_base || null,
      }
    } catch (error) {
      const detail = timedOut
        ? `request timed out after ${Math.round(REQUEST_TIMEOUT_MS / 1000)} seconds`
        : error instanceof Error
          ? error.message
          : 'network request failed'

      failures.push(`${new URL(endpoint).hostname}: ${detail}`)
      console.warn(`[PREVENTA] Overpass provider failed: ${endpoint} — ${detail}`)
    } finally {
      window.clearTimeout(timeout)
    }
  }

  throw new Error(
    `All OpenStreetMap data providers are temporarily unavailable. ${failures.join(' · ')}`
  )
}
// ======================================================
// HELPERS
// ======================================================

function getFacilityColor(type: string): string {
  switch (type) {
    case 'Hospital':
      return '#6FA8E8'

    case 'Clinic':
      return '#43D6C1'

    case 'Fire Station':
      return '#F19B69'

    case 'Police':
      return '#A5B4FC'

    case 'Shelter':
      return '#64DDA9'

    case 'Pharmacy':
      return '#B9A7F5'

    default:
      return '#43D6C1'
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
  <article className="min-w-0 rounded-2xl border border-[#30475D] bg-[#14263A] p-5 shadow-sm transition hover:border-[#43D6C1]/60 hover:shadow-lg">
    <div className="flex items-center justify-between gap-3">
      <p className="text-xs font-semibold text-[#AFC2D6]">
        {title}
      </p>

      <span style={{ color }}>
        {icon}
      </span>
    </div>

    <p className="mt-3 text-3xl font-extrabold text-[#F0F6FF]">
      {value}
    </p>

    <p className="mt-1 text-[10px] text-[#91A5BA]">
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

  const [osmDataUpdatedAt, setOsmDataUpdatedAt] =
    useState<string | null>(null)

  const [lastUpdateSummary, setLastUpdateSummary] =
    useState('Waiting for the first directory refresh.')

  const requestSequenceRef = useRef(0)
  const initialLoadCompletedRef = useRef(false)

  const [searchTerm, setSearchTerm] = useState('')

  const [category, setCategory] = useState('all')

  const [selectedFacility, setSelectedFacility] =
    useState<EmergencyFacility | null>(null)

  // ====================================================
  // FETCH FACILITIES
  // ====================================================

  const loadDirectory = useCallback(
    async (manual = false) => {
      const requestId = ++requestSequenceRef.current
      setError(null)

      if (initialLoadCompletedRef.current) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }

      try {
        const result = await requestFacilities(location.lat, location.lon)

        // Ignore a slower response if a newer refresh has already started.
        if (requestId !== requestSequenceRef.current) return

        setFacilities(result.facilities)
        setLastUpdated(new Date().toISOString())
        setOsmDataUpdatedAt(result.osmDataUpdatedAt)
        setLastUpdateSummary(
          result.facilities.length > 0
            ? `${result.facilities.length} named facilities retrieved from OpenStreetMap for ${location.name}.`
            : `The provider responded, but no named facilities were mapped within ${SEARCH_RADIUS / 1000} km of ${location.name}.`
        )

        console.info('[PREVENTA EMERGENCY SERVICES]', {
          location: location.name,
          records: result.facilities.length,
          osmDataUpdatedAt: result.osmDataUpdatedAt,
        })
      } catch (err) {
        if (requestId !== requestSequenceRef.current) return

        console.error('Facility directory refresh failed:', err)
        const message = err instanceof Error
          ? err.message
          : 'Emergency facility data could not be retrieved.'

        setError(message)
        setLastUpdateSummary(
          'The latest refresh failed. Previously loaded results are kept when available.'
        )
      } finally {
        if (requestId === requestSequenceRef.current) {
          initialLoadCompletedRef.current = true
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [location.lat, location.lon, location.name]
  )
  // ====================================================
  // INITIAL LOAD AND LOCATION CHANGES
  // ====================================================

  useEffect(() => {
    setFacilities([])
    setLastUpdated(null)
    setOsmDataUpdatedAt(null)
    setSelectedFacility(null)
    setError(null)
    initialLoadCompletedRef.current = false

    void loadDirectory()

    return () => {
      requestSequenceRef.current += 1
    }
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
    <div className="preventa-emergency-services w-full min-w-0 space-y-5 pb-10">
      <style>{`
        .preventa-emergency-services .leaflet-popup-content-wrapper,
        .preventa-emergency-services .leaflet-popup-tip {
          background: #102337;
          color: #F0F6FF;
          border: 1px solid #30475D;
          box-shadow: 0 12px 30px rgba(0, 0, 0, 0.35);
        }
        .preventa-emergency-services .leaflet-popup-content {
          color: #F0F6FF;
          margin: 12px 14px;
        }
        .preventa-emergency-services .leaflet-popup-content strong {
          color: #F0F6FF;
        }
        .preventa-emergency-services .leaflet-popup-content p {
          color: #B7C6D7;
          margin-top: 4px;
        }
        .preventa-emergency-services .leaflet-popup-close-button {
          color: #91A5BA !important;
        }
        .preventa-emergency-services .leaflet-control-attribution {
          background: rgba(7, 19, 33, 0.82);
          color: #B7C6D7;
        }
        .preventa-emergency-services .leaflet-control-attribution a {
          color: #43D6C1;
        }
      `}</style>

      {/* ==============================================
          PAGE HEADER
          ============================================== */}

      <section className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#F0F6FF] md:text-3xl">
            Emergency Services
          </h1>

          <p className="mt-2 text-sm text-[#B7C6D7]">
            Mapped emergency facilities near {location.name}, {location.state}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadDirectory(true)}
          disabled={loading || refreshing}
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

      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-red-900/60 bg-[#301E2A] p-5 md:flex-row md:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#14263A] text-red-600">
            <AlertCircle size={25} />
          </div>

          <div>
            <h2 className="text-sm font-bold text-[#FFB4B8]">
              India Emergency Response Support System
            </h2>

            <p className="mt-1 text-xs leading-5 text-[#F3A4A8]">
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

      {/* ==============================================
          LIVE DIRECTORY UPDATE STATUS
          ============================================== */}

      <section className="rounded-2xl border border-[#30475D] bg-[#14263A] p-5 shadow-sm">
        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
          <div className="flex items-start gap-3">
            <span className="mt-1 flex h-3 w-3 shrink-0 rounded-full bg-[#43D6C1] shadow-[0_0_12px_rgba(67,214,193,0.7)]" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-[#F0F6FF]">Live Directory Updates</h2>
                <span className="rounded-full border border-[#2C6966] bg-[#123A3D] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#43D6C1]">
                  {loading ? 'Connecting' : refreshing ? 'Refreshing' : error ? 'Last refresh failed' : 'Auto-refresh enabled'}
                </span>
              </div>
              <p className="mt-1 max-w-3xl text-xs leading-5 text-[#AFC2D6]">
                Facility listings are queried from OpenStreetMap and refreshed every 15 minutes. This is community-mapped directory data, not a live emergency dispatch or facility-availability feed.
              </p>
              <p className="mt-2 text-xs text-[#43D6C1]">{lastUpdateSummary}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:min-w-[390px]">
            <div className="rounded-xl border border-[#30475D] bg-[#102337] px-3 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#91A5BA]">Last checked</p>
              <p className="mt-1 text-xs font-semibold text-[#F0F6FF]">{formatDate(lastUpdated)}</p>
            </div>
            <div className="rounded-xl border border-[#30475D] bg-[#102337] px-3 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#91A5BA]">OSM data timestamp</p>
              <p className="mt-1 text-xs font-semibold text-[#F0F6FF]">{formatDate(osmDataUpdatedAt)}</p>
            </div>
          </div>
        </div>

        {error && facilities.length > 0 && (
          <div className="mt-4 rounded-xl border border-[#72552B] bg-[#302A21] px-4 py-3 text-xs leading-5 text-[#F0C36D]">
            The latest refresh could not complete. Your previous results are still displayed. {error}
          </div>
        )}
      </section>

      {/* ==============================================
          FACILITY METRICS
          ============================================== */}

      <section className="grid min-w-0 grid-cols-2 gap-3 xl:grid-cols-4">
        <MetricCard
          title="Mapped Hospitals"
          value={loading ? 0 : hospitalCount}
          icon={<Hospital size={21} />}
          color="#6FA8E8"
        />

        <MetricCard
          title="Mapped Clinics"
          value={loading ? 0 : clinicCount}
          icon={<Building2 size={21} />}
          color="#43D6C1"
        />

        <MetricCard
          title="Fire Stations"
          value={loading ? 0 : fireCount}
          icon={<Flame size={21} />}
          color="#F19B69"
        />

        <MetricCard
          title="Police Facilities"
          value={loading ? 0 : policeCount}
          icon={<Shield size={21} />}
          color="#A5B4FC"
        />
      </section>

      {/* ==============================================
          SEARCH AND FILTERS
          ============================================== */}

      <section className="rounded-2xl border border-[#30475D] bg-[#14263A] p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">

          <div>
            <label className="mb-2 block text-xs font-semibold text-[#B7C6D7]">
              Search facilities
            </label>

            <div className="flex items-center gap-2 rounded-xl border border-[#30475D] bg-[#102337] px-3 py-3">
              <Search
                size={17}
                className="shrink-0 text-[#91A5BA]"
              />

              <input
                type="search"
                value={searchTerm}
                onChange={event =>
                  setSearchTerm(event.target.value)
                }
                placeholder="Search hospital, police, clinic..."
                className="w-full min-w-0 bg-transparent text-sm text-[#F0F6FF] outline-none placeholder:text-[#91A5BA]"
              />

              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  aria-label="Clear search"
                  className="text-[#91A5BA] hover:text-[#43D6C1]"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-[#B7C6D7]">
              Facility category
            </label>

            <select
              value={category}
              onChange={event =>
                setCategory(event.target.value)
              }
              className="w-full rounded-xl border border-[#30475D] bg-[#102337] px-3 py-3 text-sm text-[#F0F6FF] outline-none focus:border-[#43D6C1]"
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

      <section className="overflow-hidden rounded-2xl border border-[#30475D] bg-[#14263A] p-5 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#F0F6FF]">
              Nearby Facility Map
            </h2>

            <p className="mt-1 text-xs text-[#91A5BA]">
              Showing named mapped facilities within 25 km
            </p>
          </div>

          <span className="rounded-lg bg-[#123A3D] px-3 py-2 text-xs font-semibold text-[#43D6C1]">
            {loading ? 'Loading...' : `${filteredFacilities.length} results`}
          </span>
        </div>

        <div className="relative h-[480px] overflow-hidden rounded-xl border border-[#30475D] bg-[#0A1726]">

          <MapContainer
            key={`${location.lat}-${location.lon}`}
            center={[location.lat, location.lon]}
            zoom={12}
            scrollWheelZoom
            style={{
              height: '100%',
              width: '100%',
              background: '#0A1726',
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
                fillColor: '#6FA8E8',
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
            <div className="absolute right-4 top-4 z-[500] rounded-lg bg-[#14263A] px-3 py-2 text-xs font-semibold text-[#43D6C1] shadow">
              <RefreshCw
                size={13}
                className="mr-2 inline animate-spin"
              />
              Loading facilities
            </div>
          )}

          {/* MAP LEGEND */}

          <div className="absolute bottom-4 left-4 z-[400] rounded-xl border border-[#30475D] bg-[#102337]/95 p-4 shadow-lg">
            <p className="mb-3 text-xs font-bold text-[#F0F6FF]">
              Facility Legend
            </p>

            <div className="space-y-2">
              {[
                { name: 'Hospital', color: '#6FA8E8' },
                { name: 'Clinic', color: '#43D6C1' },
                { name: 'Fire Station', color: '#F19B69' },
                { name: 'Police', color: '#A5B4FC' },
                { name: 'Shelter', color: '#64DDA9' },
              ].map(item => (
                <div
                  key={item.name}
                  className="flex items-center gap-2"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: item.color }}
                  />

                  <span className="text-[10px] text-[#B7C6D7]">
                    {item.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* MAP SOURCE */}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] text-[#91A5BA]">
            © OpenStreetMap contributors
          </p>

          <p className="text-[10px] text-[#91A5BA]">
            Last updated: {formatDate(lastUpdated)}
          </p>
        </div>
      </section>

      {/* ==============================================
          SELECTED FACILITY DETAILS
          ============================================== */}

      {selectedFacility && (
        <section className="rounded-2xl border border-[#30475D] bg-[#14263A] p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                style={{
                  background: '#123A3D',
                  color: getFacilityColor(selectedFacility.type),
                }}
              >
                <FacilityIcon
                  type={selectedFacility.type}
                  size={22}
                />
              </div>

              <div className="min-w-0">
                <h2 className="break-words text-lg font-bold text-[#F0F6FF]">
                  {selectedFacility.name}
                </h2>

                <p className="mt-1 text-xs text-[#AFC2D6]">
                  {selectedFacility.type}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedFacility(null)}
              aria-label="Close facility details"
              className="rounded-lg p-2 text-[#91A5BA] hover:bg-[#1C344B]"
            >
              <X size={19} />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <p className="text-[10px] font-semibold uppercase text-[#91A5BA]">
                Address
              </p>

              <p className="mt-1 text-sm text-[#F0F6FF]">
                {selectedFacility.address}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase text-[#91A5BA]">
                Distance
              </p>

              <p className="mt-1 text-sm font-semibold text-[#F0F6FF]">
                {selectedFacility.distance.toFixed(2)} km
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase text-[#91A5BA]">
                Phone
              </p>

              <p className="mt-1 text-sm text-[#F0F6FF]">
                {selectedFacility.phone || 'Not recorded'}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase text-[#91A5BA]">
                Opening Hours
              </p>

              <p className="mt-1 text-sm text-[#F0F6FF]">
                {selectedFacility.openingHours || 'Not recorded'}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase text-[#91A5BA]">
                Operator
              </p>

              <p className="mt-1 text-sm text-[#F0F6FF]">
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
              className="inline-flex items-center gap-2 rounded-xl border border-[#30475D] px-4 py-3 text-xs font-bold text-[#43D6C1]"
            >
              <Navigation size={15} />
              Get Directions
            </a>

            {selectedFacility.website && (
              <a
                href={selectedFacility.website.startsWith('http') ? selectedFacility.website : `https://${selectedFacility.website}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-[#30475D] px-4 py-3 text-xs font-bold text-[#43D6C1]"
              >
                Official Website
                <ExternalLink size={14} />
              </a>
            )}

            <a
              href={`https://www.openstreetmap.org/${selectedFacility.osmType}/${selectedFacility.osmId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-[#30475D] px-4 py-3 text-xs font-bold text-[#43D6C1]"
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

      <section className="rounded-2xl border border-[#30475D] bg-[#14263A] p-5 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#F0F6FF]">
              Emergency Facility Directory
            </h2>

            <p className="mt-1 text-xs text-[#AFC2D6]">
              Facilities ordered by distance from {location.name}
            </p>
          </div>

          <span className="rounded-lg bg-[#123A3D] px-3 py-2 text-xs font-semibold text-[#43D6C1]">
            {filteredFacilities.length} facilities
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-[180px] items-center justify-center">
            <RefreshCw
              className="animate-spin text-[#43D6C1]"
              size={26}
            />
          </div>
        ) : error && facilities.length === 0 ? (
          <div className="rounded-xl border border-red-900/60 bg-[#301E2A] p-5">
            <div className="flex items-center gap-3">
              <AlertCircle
                className="shrink-0 text-red-600"
                size={22}
              />

              <div>
                <h3 className="text-sm font-bold text-red-200">
                  Facility directory unavailable
                </h3>

                <p className="mt-1 text-xs leading-5 text-red-300">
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
          <div className="rounded-xl border border-dashed border-[#30475D] bg-[#102337] p-8 text-center">
            <Building2
              size={27}
              className="mx-auto text-[#91A5BA]"
            />

            <h3 className="mt-3 text-sm font-bold text-[#F0F6FF]">
              No matching facilities found
            </h3>

            <p className="mt-2 text-xs text-[#AFC2D6]">
              No named facilities were returned by OpenStreetMap
              for this location and selected category.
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
                    ? 'border-[#43D6C1] bg-[#123A3D]'
                    : 'border-[#30475D] bg-[#14263A] hover:border-[#43D6C1] hover:bg-[#102337]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        background: '#123A3D',
                        color: getFacilityColor(facility.type),
                      }}
                    >
                      <FacilityIcon type={facility.type} />
                    </div>

                    <div className="min-w-0">
                      <h3 className="break-words text-sm font-bold text-[#F0F6FF]">
                        {facility.name}
                      </h3>

                      <span className="mt-1 inline-block text-[10px] font-semibold text-[#43D6C1]">
                        {facility.type}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold text-[#F0F6FF]">
                      {facility.distance.toFixed(1)} km
                    </p>

                    <p className="text-[10px] text-[#91A5BA]">
                      away
                    </p>
                  </div>
                </div>

                <p className="mt-4 line-clamp-2 text-xs leading-5 text-[#B7C6D7]">
                  {facility.address}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#30475D] pt-3">
                  <span className="text-[10px] text-[#91A5BA]">
                    OSM {facility.osmType} · {facility.osmId}
                  </span>

                  <span className="text-[10px] font-semibold text-[#43D6C1]">
                    View Details →
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#30475D] py-4">
        <div className="flex items-center gap-2 text-xs text-[#AFC2D6]">
          <CheckCircle2
            size={14}
            className="text-[#43D6C1]"
          />

          OpenStreetMap community data
        </div>

        <div className="flex items-center gap-2 text-xs text-[#91A5BA]">
          <Clock size={13} />

          Last retrieved: {formatDate(lastUpdated)}
        </div>
      </footer>

    </div>
  )
}

export default EmergencyServices
