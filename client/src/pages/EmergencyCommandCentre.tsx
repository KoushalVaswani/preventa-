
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
  Activity,
  AlertTriangle,
  Building2,
  Clock,
  Database,
  ExternalLink,
  Flame,
  Hospital,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
  Search,
  Shield,
  Tent,
  X,
  CheckCircle2,
  Globe,
  Info,
  Layers,
  LocateFixed,
} from 'lucide-react'

import { useLocation } from '../contexts/LocationContext'

import {
  getGdacsEvents,
  getOsmFacilities,
} from '../lib/publicData'

import type {
  DisasterEvent,
  EmergencyFacility,
  PublicDataResult,
} from '../lib/publicData'

// ======================================================
// TYPES
// ======================================================

type SelectedRecord =
  | {
      type: 'event'
      data: DisasterEvent
    }
  | {
      type: 'facility'
      data: EmergencyFacility
    }
  | null

type MapLayer = 'all' | 'events' | 'facilities'

type AlertFilter =
  | 'all'
  | 'critical'
  | 'high'
  | 'moderate'
  | 'unknown'

// ======================================================
// CONFIGURATION
// ======================================================

const MAP_TILE_URL =
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

const REFRESH_INTERVAL = 15 * 60 * 1000

const COLORS = {
  primary: '#19343B',
  secondary: '#526A78',
  muted: '#82969A',
  teal: '#087F83',
  red: '#C62828',
  orange: '#D97745',
  amber: '#D99A26',
  green: '#168C63',
  blue: '#356FAD',
}

// ======================================================
// FORMAT HELPERS
// ======================================================

function formatDate(value: string): string {
  if (!value) return 'Not available'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatRelativeTime(value: string): string {
  if (!value) return 'Time unavailable'

  const time = new Date(value).getTime()

  if (!Number.isFinite(time)) {
    return 'Time unavailable'
  }

  const difference = Date.now() - time

  if (difference < 0) return 'Upcoming'

  const minutes = Math.floor(difference / 60000)

  if (minutes < 1) return 'Just now'

  if (minutes < 60) {
    return `${minutes} minutes ago`
  }

  const hours = Math.floor(minutes / 60)

  if (hours < 24) {
    return `${hours} hours ago`
  }

  return `${Math.floor(hours / 24)} days ago`
}

function getSeverityColor(severity: string): string {
  switch (severity) {
    case 'critical':
      return COLORS.red

    case 'high':
      return COLORS.orange

    case 'moderate':
      return COLORS.amber

    default:
      return COLORS.muted
  }
}

function getSeverityBackground(severity: string): string {
  switch (severity) {
    case 'critical':
      return '#FCE8E8'

    case 'high':
      return '#FFF0E5'

    case 'moderate':
      return '#FFF5D9'

    default:
      return '#EDF1F2'
  }
}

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

function getFacilityIcon(type: string) {
  switch (type) {
    case 'Hospital':
      return <Hospital size={19} />

    case 'Clinic':
      return <Building2 size={19} />

    case 'Fire Station':
      return <Flame size={19} />

    case 'Police':
      return <Shield size={19} />

    case 'Shelter':
      return <Tent size={19} />

    default:
      return <MapPin size={19} />
  }
}

// ======================================================
// REUSABLE PANEL
// ======================================================

const Panel: React.FC<{
  children: React.ReactNode
  className?: string
}> = ({
  children,
  className = '',
}) => {
  return (
    <section
      className={`min-w-0 rounded-2xl border border-[#D8E4EC] bg-white shadow-sm ${className}`}
    >
      {children}
    </section>
  )
}

// ======================================================
// PANEL TITLE
// ======================================================

const PanelTitle: React.FC<{
  title: string
  description?: string
  icon?: React.ReactNode
  right?: React.ReactNode
}> = ({
  title,
  description,
  icon,
  right,
}) => {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        {icon && (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E9F6F4] text-[#087F83]">
            {icon}
          </div>
        )}

        <div className="min-w-0">
          <h2 className="text-base font-bold text-[#19343B]">
            {title}
          </h2>

          {description && (
            <p className="mt-1 text-xs leading-5 text-[#718691]">
              {description}
            </p>
          )}
        </div>
      </div>

      {right}
    </div>
  )
}

// ======================================================
// METRIC CARD
// ======================================================

const MetricCard: React.FC<{
  title: string
  value: string | number
  description: string
  icon: React.ReactNode
  color: string
}> = ({
  title,
  value,
  description,
  icon,
  color,
}) => {
  return (
    <article className="min-w-0 rounded-2xl border border-[#D8E4EC] bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-[#647B89]">
          {title}
        </p>

        <span style={{ color }}>
          {icon}
        </span>
      </div>

      <p className="mt-3 text-3xl font-extrabold text-[#19343B]">
        {value}
      </p>

      <p className="mt-1 text-[10px] leading-4 text-[#82969A]">
        {description}
      </p>
    </article>
  )
}

// ======================================================
// SOURCE STATUS
// ======================================================

type SourceResult =
  | PublicDataResult<DisasterEvent>
  | PublicDataResult<EmergencyFacility>
  | null

const SourceStatus: React.FC<{
  loading: boolean
  result: SourceResult
  error: string | null
}> = ({
  loading,
  result,
  error,
}) => {
  let label = 'Not retrieved'
  let style = 'bg-gray-100 text-gray-600'

  if (loading) {
    label = 'Connecting'
    style = 'bg-blue-50 text-blue-700'
  } else if (error && !result) {
    label = 'Unavailable'
    style = 'bg-red-50 text-red-700'
  } else if (result?.stale) {
    label = 'Cached data'
    style = 'bg-amber-50 text-amber-800'
  } else if (result) {
    label = 'Retrieved'
    style = 'bg-emerald-50 text-emerald-700'
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold ${style}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  )
}

// ======================================================
// EMPTY STATE
// ======================================================

const EmptyState: React.FC<{
  title: string
  description: string
  icon?: React.ReactNode
}> = ({
  title,
  description,
  icon,
}) => {
  return (
    <div className="flex min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-[#D8E4EC] bg-[#F7FAFC] p-7 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E9F6F4] text-[#087F83]">
        {icon || <Info size={23} />}
      </div>

      <h3 className="mt-3 text-sm font-bold text-[#19343B]">
        {title}
      </h3>

      <p className="mt-2 max-w-md text-xs leading-5 text-[#718691]">
        {description}
      </p>
    </div>
  )
}

// ======================================================
// MAIN EMERGENCY COMMAND CENTRE
// ======================================================

const EmergencyCommandCentre: React.FC = () => {
  const { location } = useLocation()

  // ----------------------------------------------------
  // DATA STATE
  // ----------------------------------------------------

  const [events, setEvents] = useState<DisasterEvent[]>([])

  const [facilities, setFacilities] =
    useState<EmergencyFacility[]>([])

  const [eventResult, setEventResult] =
    useState<PublicDataResult<DisasterEvent> | null>(null)

  const [facilityResult, setFacilityResult] =
    useState<PublicDataResult<EmergencyFacility> | null>(null)

  const [eventLoading, setEventLoading] = useState(true)

  const [facilityLoading, setFacilityLoading] = useState(true)

  const [refreshing, setRefreshing] = useState(false)

  const [eventError, setEventError] =
    useState<string | null>(null)

  const [facilityError, setFacilityError] =
    useState<string | null>(null)

  // ----------------------------------------------------
  // FILTER STATE
  // ----------------------------------------------------

  const [searchTerm, setSearchTerm] = useState('')

  const [alertFilter, setAlertFilter] =
    useState<AlertFilter>('all')

  const [facilityFilter, setFacilityFilter] = useState('all')

  const [mapLayer, setMapLayer] =
    useState<MapLayer>('all')

  // ----------------------------------------------------
  // SELECTED RECORD
  // ----------------------------------------------------

  const [selected, setSelected] =
    useState<SelectedRecord>(null)

  // ----------------------------------------------------
  // REQUEST CONTROL
  // ----------------------------------------------------

  const requestSequence = useRef(0)

  // ====================================================
  // FETCH PUBLIC DATA
  // ====================================================

  const loadData = useCallback(
    async (forceRefresh = false) => {
      const requestId = ++requestSequence.current

      setEventError(null)
      setFacilityError(null)

      setEventLoading(true)
      setFacilityLoading(true)

      console.info(
        '[PREVENTA COMMAND CENTRE]',
        {
          location: location.name,
          state: location.state,
          latitude: location.lat,
          longitude: location.lon,
          forceRefresh,
        }
      )

      try {
        const [
          eventResponse,
          facilityResponse,
        ] = await Promise.allSettled([
          getGdacsEvents(
            location.lat,
            location.lon,
            forceRefresh
          ),

          getOsmFacilities(
            location.lat,
            location.lon,
            forceRefresh
          ),
        ])

        if (requestId !== requestSequence.current) {
          return
        }

        // ----------------------------------------------
        // GDACS EVENTS
        // ----------------------------------------------

        if (eventResponse.status === 'fulfilled') {
          const result = eventResponse.value

          setEvents(result.data)
          setEventResult(result)

          console.info(
            '[PREVENTA] GDACS records:',
            result.data.length
          )
        } else {
          const message =
            eventResponse.reason instanceof Error
              ? eventResponse.reason.message
              : 'Unable to retrieve GDACS records.'

          setEventError(message)

          console.error(
            '[PREVENTA] GDACS error:',
            eventResponse.reason
          )
        }

        // ----------------------------------------------
        // OSM FACILITIES
        // ----------------------------------------------

        if (facilityResponse.status === 'fulfilled') {
          const result = facilityResponse.value

          setFacilities(result.data)
          setFacilityResult(result)

          console.info(
            '[PREVENTA] OSM facilities:',
            result.data.length
          )
        } else {
          const message =
            facilityResponse.reason instanceof Error
              ? facilityResponse.reason.message
              : 'Unable to retrieve mapped facilities.'

          setFacilityError(message)

          console.error(
            '[PREVENTA] OSM error:',
            facilityResponse.reason
          )
        }
      } catch (error) {
        console.error(
          '[PREVENTA] Command centre error:',
          error
        )

        setEventError(
          error instanceof Error
            ? error.message
            : 'Unable to load disaster events.'
        )
      } finally {
        if (requestId === requestSequence.current) {
          setEventLoading(false)
          setFacilityLoading(false)
          setRefreshing(false)
        }
      }
    },
    [
      location.lat,
      location.lon,
      location.name,
      location.state,
    ]
  )

  // ====================================================
  // INITIAL LOAD AND LOCATION CHANGE
  // ====================================================

  useEffect(() => {
    setEvents([])
    setFacilities([])

    setEventResult(null)
    setFacilityResult(null)

    setSelected(null)

    setSearchTerm('')
    setAlertFilter('all')
    setFacilityFilter('all')

    setEventLoading(true)
    setFacilityLoading(true)

    setEventError(null)
    setFacilityError(null)

    void loadData(false)

    return () => {
      requestSequence.current += 1
    }
  }, [loadData])

  // ====================================================
  // AUTOMATIC REFRESH
  // ====================================================

  useEffect(() => {
    const timer = window.setInterval(() => {
      void loadData(false)
    }, REFRESH_INTERVAL)

    return () => {
      window.clearInterval(timer)
    }
  }, [loadData])

  // ====================================================
  // MANUAL REFRESH
  // ====================================================

  const handleRefresh = async () => {
    if (refreshing) return

    setRefreshing(true)

    await loadData(true)
  }

  // ====================================================
  // EVENT FILTERING
  // ====================================================

  const filteredEvents = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()

    return events.filter(event => {
      const matchesSeverity =
        alertFilter === 'all' ||
        event.severity === alertFilter

      const matchesSearch =
        !query ||
        event.title.toLowerCase().includes(query) ||
        event.location.toLowerCase().includes(query) ||
        event.country.toLowerCase().includes(query) ||
        event.eventType.toLowerCase().includes(query) ||
        event.id.toLowerCase().includes(query)

      return matchesSeverity && matchesSearch
    })
  }, [
    events,
    alertFilter,
    searchTerm,
  ])

  // ====================================================
  // FACILITY FILTERING
  // ====================================================

  const filteredFacilities = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()

    return facilities.filter(facility => {
      const matchesCategory =
        facilityFilter === 'all' ||
        facility.type === facilityFilter

      const matchesSearch =
        !query ||
        facility.name.toLowerCase().includes(query) ||
        facility.type.toLowerCase().includes(query) ||
        facility.address.toLowerCase().includes(query)

      return matchesCategory && matchesSearch
    })
  }, [
    facilities,
    facilityFilter,
    searchTerm,
  ])

  // ====================================================
  // COUNTS
  // ====================================================

  const criticalCount = events.filter(
    item => item.severity === 'critical'
  ).length

  const highCount = events.filter(
    item => item.severity === 'high'
  ).length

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
  // MAP LAYERS
  // ====================================================

  const visibleEvents =
    mapLayer === 'facilities'
      ? []
      : filteredEvents

  const visibleFacilities =
    mapLayer === 'events'
      ? []
      : filteredFacilities

  // ====================================================
  // RECORD SELECTION
  // ====================================================

  const selectEvent = (event: DisasterEvent) => {
    setSelected({
      type: 'event',
      data: event,
    })

    setMapLayer('events')
  }

  const selectFacility = (
    facility: EmergencyFacility
  ) => {
    setSelected({
      type: 'facility',
      data: facility,
    })

    setMapLayer('facilities')
  }

  const clearSelection = () => {
    setSelected(null)
    setMapLayer('all')
  }

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1800px] space-y-5 pb-10">

      {/* ==============================================
          PAGE HEADER
          ============================================== */}

      <Panel className="p-5 md:p-6">
        <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E9F6F4] text-[#087F83]">
                <Activity size={23} />
              </div>

              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-[#19343B] md:text-2xl">
                  Emergency Command Centre
                </h1>

                <p className="mt-1 text-xs text-[#718691]">
                  Disaster event intelligence and emergency facility mapping
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-2 rounded-lg bg-[#F0F7FC] px-3 py-2 text-xs font-semibold text-[#356FAD]">
                <MapPin size={13} />
                {location.name}, {location.state}
              </span>

              <span className="inline-flex items-center gap-2 rounded-lg bg-[#E9F6F4] px-3 py-2 text-xs font-semibold text-[#087F83]">
                <Globe size={13} />
                Public data integrations
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl bg-[#F7FAFC] px-4 py-2 text-center">
              <p className="text-[10px] font-bold uppercase text-[#718691]">
                GDACS Events
              </p>

              <p className="mt-1 text-xl font-extrabold text-[#19343B]">
                {eventLoading ? '—' : events.length}
              </p>
            </div>

            <div className="rounded-xl bg-[#F7FAFC] px-4 py-2 text-center">
              <p className="text-[10px] font-bold uppercase text-[#718691]">
                Critical
              </p>

              <p className="mt-1 text-xl font-extrabold text-red-600">
                {eventLoading ? '—' : criticalCount}
              </p>
            </div>

            <div className="rounded-xl bg-[#F7FAFC] px-4 py-2 text-center">
              <p className="text-[10px] font-bold uppercase text-[#718691]">
                High
              </p>

              <p className="mt-1 text-xl font-extrabold text-orange-600">
                {eventLoading ? '—' : highCount}
              </p>
            </div>

            <div className="rounded-xl bg-[#F7FAFC] px-4 py-2 text-center">
              <p className="text-[10px] font-bold uppercase text-[#718691]">
                Facilities
              </p>

              <p className="mt-1 text-xl font-extrabold text-[#087F83]">
                {facilityLoading ? '—' : facilities.length}
              </p>
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#087F83] px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#06666B] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={15}
                className={
                  refreshing ? 'animate-spin' : ''
                }
              />

              {refreshing ? 'Refreshing...' : 'Refresh Data'}
            </button>
          </div>
        </div>
      </Panel>

      {/* ==============================================
          DATA PROVIDER STATUS
          ============================================== */}

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">

        {/* GDACS */}

        <Panel className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle
                size={19}
                className="text-red-600"
              />

              <h2 className="text-sm font-bold text-[#19343B]">
                GDACS Disaster Feed
              </h2>
            </div>

            <SourceStatus
              loading={eventLoading}
              result={eventResult}
              error={eventError}
            />
          </div>

          <p className="mt-3 text-xs leading-5 text-[#647B89]">
            Published global disaster events from the previous
            30 days, filtered to a 750 km radius of the selected location.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7EEF3] pt-3">
            <span className="text-[10px] text-[#82969A]">
              Last retrieval
            </span>

            <span className="text-[10px] font-semibold text-[#526A78]">
              {eventResult
                ? formatDate(eventResult.fetchedAt)
                : 'Not available'}
            </span>
          </div>

          {eventResult && (
            <p className="mt-2 break-all text-[10px] text-[#087F83]">
              {eventResult.source}
            </p>
          )}

          {eventError && (
            <div className="mt-3 rounded-lg bg-red-50 p-3">
              <p className="text-xs leading-5 text-red-700">
                {eventError}
              </p>
            </div>
          )}
        </Panel>

        {/* OSM */}

        <Panel className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Building2
                size={19}
                className="text-[#087F83]"
              />

              <h2 className="text-sm font-bold text-[#19343B]">
                OpenStreetMap Facilities
              </h2>
            </div>

            <SourceStatus
              loading={facilityLoading}
              result={facilityResult}
              error={facilityError}
            />
          </div>

          <p className="mt-3 text-xs leading-5 text-[#647B89]">
            Community-mapped hospitals, clinics, pharmacies,
            fire stations, police facilities and shelters within 25 km.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7EEF3] pt-3">
            <span className="text-[10px] text-[#82969A]">
              Last retrieval
            </span>

            <span className="text-[10px] font-semibold text-[#526A78]">
              {facilityResult
                ? formatDate(facilityResult.fetchedAt)
                : 'Not available'}
            </span>
          </div>

          {facilityResult && (
            <p className="mt-2 break-all text-[10px] text-[#087F83]">
              {facilityResult.source}
            </p>
          )}

          {facilityError && (
            <div className="mt-3 rounded-lg bg-red-50 p-3">
              <p className="text-xs leading-5 text-red-700">
                {facilityError}
              </p>
            </div>
          )}
        </Panel>
      </section>

      {/* ==============================================
          OVERVIEW METRICS
          ============================================== */}

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <MetricCard
          title="Total Disaster Events"
          value={eventLoading ? '—' : events.length}
          description="GDACS records returned"
          icon={<Activity size={20} />}
          color="#356FAD"
        />

        <MetricCard
          title="Critical Alerts"
          value={eventLoading ? '—' : criticalCount}
          description="GDACS red alert records"
          icon={<AlertTriangle size={20} />}
          color="#C62828"
        />

        <MetricCard
          title="Mapped Hospitals"
          value={facilityLoading ? '—' : hospitalCount}
          description="OpenStreetMap records"
          icon={<Hospital size={20} />}
          color="#356FAD"
        />

        <MetricCard
          title="Mapped Facilities"
          value={facilityLoading ? '—' : facilities.length}
          description={`${clinicCount} clinics · ${fireCount} fire stations · ${policeCount} police facilities`}
          icon={<Building2 size={20} />}
          color="#087F83"
        />
      </section>

      {/* ==============================================
          SEARCH AND FILTERS
          ============================================== */}

      <Panel className="p-5">
        <div className="mb-4">
          <h2 className="text-base font-bold text-[#19343B]">
            Search and Filters
          </h2>

          <p className="mt-1 text-xs text-[#82969A]">
            Search published events and mapped emergency facilities.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">

          <div>
            <label className="mb-2 block text-xs font-semibold text-[#526A78]">
              Search records
            </label>

            <div className="flex items-center gap-2 rounded-xl border border-[#D8E4EC] bg-[#F7FAFC] px-3 py-3">
              <Search
                size={16}
                className="shrink-0 text-[#82969A]"
              />

              <input
                type="search"
                value={searchTerm}
                onChange={event =>
                  setSearchTerm(event.target.value)
                }
                placeholder="Search events, facilities, locations..."
                className="w-full min-w-0 bg-transparent text-sm text-[#19343B] outline-none placeholder:text-[#82969A]"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-[#526A78]">
              Disaster severity
            </label>

            <select
              value={alertFilter}
              onChange={event =>
                setAlertFilter(
                  event.target.value as AlertFilter
                )
              }
              className="w-full rounded-xl border border-[#D8E4EC] bg-[#F7FAFC] px-3 py-3 text-sm text-[#19343B] outline-none"
            >
              <option value="all">All alert levels</option>
              <option value="critical">Red — Critical</option>
              <option value="high">Orange — High</option>
              <option value="moderate">Green</option>
              <option value="unknown">Unknown</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-[#526A78]">
              Facility category
            </label>

            <select
              value={facilityFilter}
              onChange={event =>
                setFacilityFilter(event.target.value)
              }
              className="w-full rounded-xl border border-[#D8E4EC] bg-[#F7FAFC] px-3 py-3 text-sm text-[#19343B] outline-none"
            >
              <option value="all">All facilities</option>
              <option value="Hospital">Hospitals</option>
              <option value="Clinic">Clinics</option>
              <option value="Fire Station">Fire Stations</option>
              <option value="Police">Police</option>
              <option value="Pharmacy">Pharmacies</option>
              <option value="Shelter">Shelters</option>
              <option value="Emergency Assembly Point">
                Assembly Points
              </option>
              <option value="Rescue Facility">
                Rescue Facilities
              </option>
              <option value="Emergency Facility">
                Other Facilities
              </option>
            </select>
          </div>
        </div>
      </Panel>

      {/* ==============================================
          EMERGENCY GIS MAP
          ============================================== */}

      <Panel className="overflow-hidden">

        <div className="p-5">
          <PanelTitle
            title="Emergency GIS Map"
            description={`Disaster events and mapped facilities around ${location.name}, ${location.state}`}
            icon={<LocateFixed size={20} />}
            right={
              <span className="rounded-lg bg-[#E9F6F4] px-3 py-2 text-xs font-semibold text-[#087F83]">
                {visibleEvents.length + visibleFacilities.length} map records
              </span>
            }
          />
        </div>

        {/* LAYER CONTROLS */}

        <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[#E7EEF3] bg-[#F7FAFC] px-5 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <Layers
              size={16}
              className="text-[#82969A]"
            />

            {[
              {
                value: 'all',
                label: 'All layers',
              },
              {
                value: 'events',
                label: 'GDACS Events',
              },
              {
                value: 'facilities',
                label: 'Facilities',
              },
            ].map(item => (
              <button
                type="button"
                key={item.value}
                onClick={() =>
                  setMapLayer(item.value as MapLayer)
                }
                className={`rounded-lg border px-3 py-2 text-[11px] font-semibold transition ${
                  mapLayer === item.value
                    ? 'border-[#087F83] bg-[#E9F6F4] text-[#087F83]'
                    : 'border-[#D8E4EC] bg-white text-[#647B89] hover:bg-[#EDF5F8]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <span className="text-[10px] text-[#82969A]">
            {location.lat.toFixed(4)}, {location.lon.toFixed(4)}
          </span>
        </div>

        {/* LEAFLET MAP */}

        <div className="h-[470px] w-full bg-[#EDF4F8]">
          <MapContainer
            key={`${location.lat}-${location.lon}`}
            center={[location.lat, location.lon]}
            zoom={8}
            scrollWheelZoom
            style={{
              height: '100%',
              width: '100%',
              background: '#EDF4F8',
            }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
              url={MAP_TILE_URL}
              maxZoom={19}
            />

            {/* SELECTED LOCATION */}

            <CircleMarker
              center={[location.lat, location.lon]}
              radius={9}
              pathOptions={{
                color: '#FFFFFF',
                weight: 3,
                fillColor: COLORS.blue,
                fillOpacity: 0.95,
              }}
            >
              <Popup>
                <strong>{location.name}</strong>
                <br />
                Selected location
              </Popup>
            </CircleMarker>

            {/* GDACS EVENTS */}

            {visibleEvents.map(event => (
              <CircleMarker
                key={`event-${event.id}`}
                center={[
                  event.latitude,
                  event.longitude,
                ]}
                radius={8}
                pathOptions={{
                  color: '#FFFFFF',
                  weight: 2,
                  fillColor: getSeverityColor(event.severity),
                  fillOpacity: 0.95,
                }}
                eventHandlers={{
                  click: () => selectEvent(event),
                }}
              >
                <Popup>
                  <strong>{event.eventType}</strong>

                  <p className="mt-1 text-xs">
                    {event.title}
                  </p>

                  <p className="mt-1 text-xs">
                    {event.country}
                  </p>

                  <p className="mt-1 text-xs font-semibold">
                    {event.alertLevel} alert
                  </p>
                </Popup>
              </CircleMarker>
            ))}

            {/* OPENSTREETMAP FACILITIES */}

            {visibleFacilities.map(facility => (
              <CircleMarker
                key={`facility-${facility.id}`}
                center={[
                  facility.latitude,
                  facility.longitude,
                ]}
                radius={6}
                pathOptions={{
                  color: '#FFFFFF',
                  weight: 2,
                  fillColor: getFacilityColor(facility.type),
                  fillOpacity: 0.95,
                }}
                eventHandlers={{
                  click: () => selectFacility(facility),
                }}
              >
                <Popup>
                  <strong>{facility.name}</strong>

                  <p className="mt-1 text-xs">
                    {facility.type}
                  </p>

                  <p className="mt-1 text-xs">
                    {facility.distance.toFixed(1)} km away
                  </p>
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>

        {/* MAP LEGEND */}

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-[#E7EEF3] px-5 py-4">
          {[
            {
              label: 'GDACS Critical',
              color: COLORS.red,
            },
            {
              label: 'GDACS High',
              color: COLORS.orange,
            },
            {
              label: 'GDACS Moderate',
              color: COLORS.amber,
            },
            {
              label: 'Mapped Facilities',
              color: COLORS.teal,
            },
            {
              label: 'Selected Location',
              color: COLORS.blue,
            },
          ].map(item => (
            <div
              key={item.label}
              className="flex items-center gap-2"
            >
              <span
                className="h-3 w-3 rounded-full"
                style={{ background: item.color }}
              />

              <span className="text-[10px] text-[#647B89]">
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </Panel>

      {/* ==============================================
          SELECTED RECORD DETAILS
          ============================================== */}

      {selected && (
        <Panel className="overflow-hidden">

          <div className="flex items-center justify-between gap-3 border-b border-[#E7EEF3] p-5">
            <PanelTitle
              title={
                selected.type === 'event'
                  ? 'Disaster Event Details'
                  : 'Emergency Facility Details'
              }
              description="Information from the selected public source record"
              icon={
                selected.type === 'event'
                  ? <AlertTriangle size={20} />
                  : <Building2 size={20} />
              }
            />

            <button
              type="button"
              onClick={clearSelection}
              aria-label="Close details"
              className="rounded-lg p-2 text-[#718691] hover:bg-[#F1F6F9] hover:text-[#087F83]"
            >
              <X size={19} />
            </button>
          </div>

          <div className="p-5">

            {/* EVENT DETAILS */}

            {selected.type === 'event' && (
              <div className="space-y-4">

                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-lg font-bold text-[#19343B]">
                    {selected.data.title}
                  </h3>

                  <span
                    className="rounded-full px-3 py-1.5 text-[10px] font-bold"
                    style={{
                      color: getSeverityColor(
                        selected.data.severity
                      ),
                      background: getSeverityBackground(
                        selected.data.severity
                      ),
                    }}
                  >
                    {selected.data.alertLevel} alert
                  </span>
                </div>

                <p className="text-sm leading-6 text-[#526A78]">
                  {selected.data.description}
                </p>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {[
                    {
                      label: 'Event Type',
                      value: selected.data.eventType,
                    },
                    {
                      label: 'Country',
                      value: selected.data.country,
                    },
                    {
                      label: 'Event Date',
                      value: formatDate(selected.data.eventDate),
                    },
                    {
                      label: 'Coordinates',
                      value: `${selected.data.latitude.toFixed(5)}, ${selected.data.longitude.toFixed(5)}`,
                    },
                    {
                      label: 'Event ID',
                      value: selected.data.id,
                    },
                    {
                      label: 'Alert Level',
                      value: selected.data.alertLevel,
                    },
                  ].map(item => (
                    <div
                      key={item.label}
                      className="min-w-0 rounded-xl border border-[#E3EAF0] bg-[#F7FAFC] p-4"
                    >
                      <p className="text-[10px] font-semibold uppercase text-[#82969A]">
                        {item.label}
                      </p>

                      <p className="mt-2 break-words text-sm font-semibold text-[#19343B]">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>

                {selected.data.sourceUrl && (
                  <a
                    href={selected.data.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#087F83] px-4 py-3 text-xs font-bold text-white hover:bg-[#06666B]"
                  >
                    Open Official Event Record
                    <ExternalLink size={14} />
                  </a>
                )}
              </div>
            )}

            {/* FACILITY DETAILS */}

            {selected.type === 'facility' && (
              <div className="space-y-4">

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        color: getFacilityColor(
                          selected.data.type
                        ),
                        background: '#E9F6F4',
                      }}
                    >
                      {getFacilityIcon(selected.data.type)}
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-[#19343B]">
                        {selected.data.name}
                      </h3>

                      <p className="mt-1 text-xs text-[#718691]">
                        {selected.data.type}
                      </p>
                    </div>
                  </div>

                  <span className="text-sm font-bold text-[#087F83]">
                    {selected.data.distance.toFixed(1)} km away
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {[
                    {
                      label: 'Address',
                      value: selected.data.address,
                    },
                    {
                      label: 'Operator',
                      value: selected.data.operator || 'Not recorded',
                    },
                    {
                      label: 'Phone',
                      value: selected.data.phone || 'Not recorded',
                    },
                    {
                      label: 'Opening Hours',
                      value: selected.data.openingHours || 'Not recorded',
                    },
                    {
                      label: 'Coordinates',
                      value: `${selected.data.latitude.toFixed(5)}, ${selected.data.longitude.toFixed(5)}`,
                    },
                    {
                      label: 'OSM Record',
                      value: `${selected.data.osmType}/${selected.data.osmId}`,
                    },
                  ].map(item => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-[#E3EAF0] bg-[#F7FAFC] p-4"
                    >
                      <p className="text-[10px] font-semibold uppercase text-[#82969A]">
                        {item.label}
                      </p>

                      <p className="mt-2 break-words text-sm font-semibold text-[#19343B]">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-3">

                  {selected.data.phone && (
                    <a
                      href={`tel:${selected.data.phone.replace(/[^\d+]/g, '')}`}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#087F83] px-4 py-3 text-xs font-bold text-white hover:bg-[#06666B]"
                    >
                      <Phone size={14} />
                      Call Listed Number
                    </a>
                  )}

                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${selected.data.latitude},${selected.data.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-[#D8E4EC] bg-white px-4 py-3 text-xs font-bold text-[#087F83]"
                  >
                    <Navigation size={14} />
                    Get Directions
                  </a>

                  {selected.data.website && (
                    <a
                      href={selected.data.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl border border-[#D8E4EC] bg-white px-4 py-3 text-xs font-bold text-[#087F83]"
                    >
                      Open Website
                      <ExternalLink size={13} />
                    </a>
                  )}

                  <a
                    href={`https://www.openstreetmap.org/${selected.data.osmType}/${selected.data.osmId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-[#D8E4EC] bg-white px-4 py-3 text-xs font-bold text-[#087F83]"
                  >
                    View OSM Record
                    <ExternalLink size={13} />
                  </a>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-xs leading-5 text-amber-900">
                    This is a community-mapped facility record.
                    Current staffing, operating status, bed capacity
                    and emergency availability are not established
                    by this geographic record.
                  </p>
                </div>
              </div>
            )}
          </div>
        </Panel>
      )}

      {/* ==============================================
          DISASTER EVENT DIRECTORY
          ============================================== */}

      <Panel className="overflow-hidden">
        <div className="p-5">
          <PanelTitle
            title="Disaster Event Directory"
            description="Published disaster events returned by GDACS"
            icon={<AlertTriangle size={20} />}
            right={
              <span className="rounded-lg bg-[#E9F6F4] px-3 py-2 text-xs font-semibold text-[#087F83]">
                {filteredEvents.length} records
              </span>
            }
          />
        </div>

        <div className="border-t border-[#E7EEF3]">

          {eventLoading ? (
            <div className="p-10 text-center">
              <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#DDF3F0] border-t-[#087F83]" />

              <p className="mt-3 text-sm font-semibold text-[#19343B]">
                Retrieving GDACS events
              </p>
            </div>
          ) : eventError && !eventResult ? (
            <div className="p-5">
              <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                <p className="text-sm font-semibold text-red-800">
                  GDACS connection unavailable
                </p>

                <p className="mt-2 text-xs leading-5 text-red-700">
                  {eventError}
                </p>
              </div>
            </div>
          ) : filteredEvents.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={<CheckCircle2 size={23} />}
                title="No matching disaster events"
                description="No matching published records were returned for the selected search area, date range and filters. This does not establish that there are no local incidents."
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 p-4 lg:grid-cols-2">
              {filteredEvents.slice(0, 40).map(event => {
                const active =
                  selected?.type === 'event' &&
                  selected.data.id === event.id

                return (
                  <button
                    type="button"
                    key={event.id}
                    onClick={() => selectEvent(event)}
                    aria-pressed={active}
                    className={`min-w-0 rounded-xl border p-4 text-left transition ${
                      active
                        ? 'border-[#087F83] bg-[#E9F6F4]'
                        : 'border-[#E3EAF0] bg-[#F8FAFC] hover:border-[#A6D5CE] hover:bg-[#F0F8F7]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className="rounded-full px-3 py-1 text-[10px] font-bold"
                        style={{
                          color: getSeverityColor(event.severity),
                          background: getSeverityBackground(event.severity),
                        }}
                      >
                        {event.alertLevel} ALERT
                      </span>

                      <span className="text-[10px] text-[#82969A]">
                        {formatRelativeTime(event.eventDate)}
                      </span>
                    </div>

                    <h3 className="mt-3 break-words text-sm font-bold text-[#19343B]">
                      {event.eventType}
                    </h3>

                    <p className="mt-1 break-words text-xs text-[#526A78]">
                      {event.title}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E3EAF0] pt-3">
                      <span className="flex items-center gap-1.5 text-[10px] text-[#718691]">
                        <MapPin size={12} />
                        {event.country}
                      </span>

                      <span className="text-[10px] font-medium text-[#087F83]">
                        View details →
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </Panel>

      {/* ==============================================
          EMERGENCY FACILITY DIRECTORY
          ============================================== */}

      <Panel className="overflow-hidden">
        <div className="p-5">
          <PanelTitle
            title="Emergency Facility Directory"
            description={`Mapped public facilities within 25 km of ${location.name}`}
            icon={<Building2 size={20} />}
            right={
              <span className="rounded-lg bg-[#E9F6F4] px-3 py-2 text-xs font-semibold text-[#087F83]">
                {filteredFacilities.length} records
              </span>
            }
          />
        </div>

        <div className="border-t border-[#E7EEF3]">

          {facilityLoading ? (
            <div className="p-10 text-center">
              <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#DDF3F0] border-t-[#087F83]" />

              <p className="mt-3 text-sm font-semibold text-[#19343B]">
                Retrieving mapped facilities
              </p>
            </div>
          ) : facilityError && !facilityResult ? (
            <div className="p-5">
              <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                <p className="text-sm font-semibold text-red-800">
                  Facility data unavailable
                </p>

                <p className="mt-2 text-xs leading-5 text-red-700">
                  {facilityError}
                </p>

                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="mt-4 rounded-lg bg-[#087F83] px-4 py-2 text-xs font-semibold text-white"
                >
                  Retry
                </button>
              </div>
            </div>
          ) : filteredFacilities.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={<Building2 size={23} />}
                title="No named matching facilities"
                description="No matching named facility records were returned by OpenStreetMap for the selected area and category. This does not mean facilities do not exist."
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 p-4 lg:grid-cols-2 xl:grid-cols-3">
              {filteredFacilities.slice(0, 60).map(facility => {
                const active =
                  selected?.type === 'facility' &&
                  selected.data.id === facility.id

                return (
                  <button
                    type="button"
                    key={facility.id}
                    onClick={() => selectFacility(facility)}
                    aria-pressed={active}
                    className={`min-w-0 rounded-xl border p-4 text-left transition ${
                      active
                        ? 'border-[#087F83] bg-[#E9F6F4]'
                        : 'border-[#E3EAF0] bg-[#F8FAFC] hover:border-[#A6D5CE] hover:bg-[#F0F8F7]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                          style={{
                            background: '#E9F6F4',
                            color: getFacilityColor(facility.type),
                          }}
                        >
                          {getFacilityIcon(facility.type)}
                        </span>

                        <div className="min-w-0">
                          <h3 className="break-words text-sm font-bold text-[#19343B]">
                            {facility.name}
                          </h3>

                          <p className="mt-1 text-[10px] text-[#718691]">
                            {facility.type}
                          </p>
                        </div>
                      </div>

                      <span className="shrink-0 text-xs font-bold text-[#19343B]">
                        {facility.distance.toFixed(1)} km
                      </span>
                    </div>

                    <p className="mt-4 line-clamp-2 text-xs leading-5 text-[#647B89]">
                      {facility.address}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E3EAF0] pt-3">
                      <span className="text-[10px] text-[#82969A]">
                        OSM {facility.osmType}/{facility.osmId}
                      </span>

                      <span className="text-[10px] font-semibold text-[#087F83]">
                        View details →
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </Panel>

      {/* ==============================================
          DATA SOURCES
          ============================================== */}

      <Panel className="p-5">
        <PanelTitle
          title="Data Sources"
          description="Origin and retrieval details of displayed information"
          icon={<Database size={20} />}
        />

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">

          {/* GDACS SOURCE */}

          <div className="rounded-xl border border-[#E3EAF0] bg-[#F7FAFC] p-4">
            <h3 className="text-sm font-bold text-[#19343B]">
              Global Disaster Alert and Coordination System
            </h3>

            <p className="mt-2 text-xs leading-5 text-[#647B89]">
              GDACS provides published global disaster-event
              records. Events are retrieved for the selected
              search radius and previous 30 days.
            </p>

            <a
              href="https://www.gdacs.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#087F83]"
            >
              GDACS source
              <ExternalLink size={12} />
            </a>

            <p className="mt-3 text-[10px] text-[#82969A]">
              Retrieved:{' '}
              {eventResult
                ? formatDate(eventResult.fetchedAt)
                : 'Not available'}
            </p>
          </div>

          {/* OSM SOURCE */}

          <div className="rounded-xl border border-[#E3EAF0] bg-[#F7FAFC] p-4">
            <h3 className="text-sm font-bold text-[#19343B]">
              OpenStreetMap
            </h3>

            <p className="mt-2 text-xs leading-5 text-[#647B89]">
              Community-mapped geographic records. Names,
              addresses, phone numbers and opening hours are
              displayed only when supplied by the underlying map records.
            </p>

            <a
              href="https://www.openstreetmap.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#087F83]"
            >
              OpenStreetMap source
              <ExternalLink size={12} />
            </a>

            <p className="mt-3 text-[10px] text-[#82969A]">
              Retrieved:{' '}
              {facilityResult
                ? formatDate(facilityResult.fetchedAt)
                : 'Not available'}
            </p>
          </div>
        </div>

        {/* REFRESH AND LOCATION */}

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">

          <div className="rounded-xl border border-[#E3EAF0] bg-white p-4">
            <p className="text-xs font-bold text-[#19343B]">
              Data Refresh
            </p>

            <div className="mt-3 flex items-center gap-2">
              <Clock
                size={15}
                className="text-[#087F83]"
              />

              <p className="text-xs text-[#647B89]">
                Automatic refresh check every 15 minutes
              </p>
            </div>

            <p className="mt-2 text-[10px] leading-5 text-[#82969A]">
              Provider cache intervals still apply. A refresh
              check does not guarantee new upstream records.
            </p>
          </div>

          <div className="rounded-xl border border-[#E3EAF0] bg-white p-4">
            <p className="text-xs font-bold text-[#19343B]">
              Selected Geographic Area
            </p>

            <div className="mt-3 flex items-center gap-2">
              <MapPin
                size={15}
                className="text-[#087F83]"
              />

              <p className="text-xs text-[#647B89]">
                {location.name}, {location.state}
              </p>
            </div>

            <p className="mt-2 text-[10px] text-[#82969A]">
              Latitude: {location.lat.toFixed(5)} ·
              Longitude: {location.lon.toFixed(5)}
            </p>
          </div>
        </div>
      </Panel>

      {/* ==============================================
          FOOTER
          ============================================== */}

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D8E4EC] py-4">
        <p className="text-xs text-[#82969A]">
          PREVENTA · Emergency Intelligence
        </p>

        <p className="text-xs text-[#718691]">
          Map © OpenStreetMap contributors · Events © GDACS
        </p>
      </footer>

    </div>
  )
}

export default EmergencyCommandCentre
