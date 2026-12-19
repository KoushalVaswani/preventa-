
import React, { useEffect, useMemo, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { useLocation } from '../contexts/LocationContext'

// ============================================================
// TYPES
// ============================================================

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

type CampFilter =
  | 'all'
  | 'warming center'
  | 'relief camp'
  | 'emergency shelter'
  | 'rescue center'

// ============================================================
// DEMONSTRATION DATA
// ============================================================

const DEMO_CAMPS: Camp[] = [
  {
    id: '1',
    name: 'Srinagar Warming Center',
    type: 'Warming Center',
    lat: 34.0837,
    lon: 74.7973,
    address: 'Sher-i-Kashmir International Conference Centre',
    contact: '+91-194-2500100',
    capacity: 150,
    available: 45,
    medicalFacilities: true,
    foodWater: true,
    accessibility: 'Fully Accessible',
    distance: 0.5,
  },
  {
    id: '2',
    name: 'Gulmarg Relief Camp',
    type: 'Relief Camp',
    lat: 34.0594,
    lon: 74.3,
    address: 'Gulmarg Ski Resort',
    contact: '+91-194-2500100',
    capacity: 200,
    available: 80,
    medicalFacilities: true,
    foodWater: true,
    accessibility: 'Wheelchair Accessible',
    distance: 1.2,
  },
  {
    id: '3',
    name: 'Manali Emergency Shelter',
    type: 'Emergency Shelter',
    lat: 32.2392,
    lon: 77.1967,
    address: 'Manali Bus Stand Complex',
    contact: '+91-190-2622000',
    capacity: 100,
    available: 25,
    medicalFacilities: false,
    foodWater: true,
    accessibility: 'Limited Accessibility',
    distance: 0.8,
  },
  {
    id: '4',
    name: 'Leh Rescue Center',
    type: 'Rescue Center',
    lat: 34.1536,
    lon: 77.5776,
    address: 'Leh Hospital Compound',
    contact: '+91-1982-250001',
    capacity: 75,
    available: 15,
    medicalFacilities: true,
    foodWater: true,
    accessibility: 'Fully Accessible',
    distance: 2.1,
  },
  {
    id: '5',
    name: 'Shimla Community Center',
    type: 'Warming Center',
    lat: 31.1048,
    lon: 77.1734,
    address: 'Shimla Town Hall',
    contact: '+91-177-2802000',
    capacity: 120,
    available: 30,
    medicalFacilities: false,
    foodWater: true,
    accessibility: 'Wheelchair Accessible',
    distance: 1.5,
  },
]

// ============================================================
// THEME — MATCHES EMERGENCY SHELTER INTELLIGENCE
// ============================================================

const THEME = {
  page: '#071321',
  panel: '#14263A',
  card: '#102337',
  cardHover: '#1C344B',
  border: '#30475D',
  borderStrong: '#3D5872',
  heading: '#F0F6FF',
  text: '#DCE8F5',
  secondary: '#B7C6D7',
  muted: '#AFC2D6',
  teal: '#43D6C1',
  tealSoft: '#103B43',
  green: '#64DDA9',
  amber: '#F0C36D',
  red: '#FF999E',
  blue: '#89C5FF',
}

const FILTER_OPTIONS: {
  value: CampFilter
  label: string
}[] = [
  { value: 'all', label: 'All Types' },
  { value: 'warming center', label: 'Warming Center' },
  { value: 'relief camp', label: 'Relief Camp' },
  { value: 'emergency shelter', label: 'Emergency Shelter' },
  { value: 'rescue center', label: 'Rescue Center' },
]

const getCampIcon = (type: string) => {
  switch (type) {
    case 'Emergency Shelter': return '🏠'
    case 'Relief Camp': return '⛺'
    case 'Rescue Center': return '🚑'
    case 'Warming Center': return '🔥'
    default: return '📍'
  }
}

// ============================================================
// REUSABLE KPI CARD
// ============================================================

interface MetricCardProps {
  label: string
  value: string | number
  accent?: string
  detail?: string
}

const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  accent,
  detail,
}) => (
  <div
    className="ec-panel min-w-0 rounded-xl border p-4"
    style={{
      background: THEME.panel,
      borderColor: THEME.border,
    }}
  >
    <p className="ec-muted text-xs font-semibold tracking-wide">
      {label}
    </p>

    <p
      className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums"
      style={{ color: accent || THEME.heading }}
    >
      {value}
    </p>

    {detail && (
      <p className="ec-muted mt-1 text-xs">
        {detail}
      </p>
    )}
  </div>
)

// ============================================================
// MAIN COMPONENT
// ============================================================

const EmergencyCamps: React.FC = () => {
  const { location } = useLocation()

  const [camps, setCamps] = useState<Camp[]>([])
  const [filter, setFilter] = useState<CampFilter>('all')
  const [loading, setLoading] = useState(true)
  const [selectedCamp, setSelectedCamp] = useState<Camp | null>(null)

  // Load the original sample camp records.
  // The supplied component did not contain a live camp API.

  useEffect(() => {
    setLoading(true)
    setCamps(DEMO_CAMPS)
    setLoading(false)
  }, [])

  const filteredCamps = useMemo(() => {
    if (filter === 'all') return camps

    return camps.filter(
      camp => camp.type.toLowerCase() === filter
    )
  }, [camps, filter])

  // ========================================================
  // CALCULATIONS
  // ========================================================

  const totalAvailable = camps.reduce(
    (sum, camp) => sum + camp.available,
    0
  )

  const medicalCampCount = camps.filter(
    camp => camp.medicalFacilities
  ).length

  const totalCapacity = camps.reduce(
    (sum, camp) => sum + camp.capacity,
    0
  )

  const occupiedCapacity = totalCapacity - totalAvailable

  const closestCamp = camps.length > 0
    ? camps.reduce(
        (closest, camp) =>
          camp.distance < closest.distance ? camp : closest
      )
    : null

  const mapLat = Number(location?.lat)
  const mapLon = Number(location?.lon)

  const mapCenter: [number, number] = [
    Number.isFinite(mapLat) ? mapLat : 34.0837,
    Number.isFinite(mapLon) ? mapLon : 74.7973,
  ]

  const getAvailability = (camp: Camp) => {
    if (camp.available <= 0) {
      return {
        label: 'FULL',
        color: THEME.red,
        background: '#42252D',
        border: '#80414A',
      }
    }

    if (camp.available / camp.capacity <= 0.2) {
      return {
        label: 'LIMITED',
        color: THEME.amber,
        background: '#40331D',
        border: '#80632F',
      }
    }

    return {
      label: 'AVAILABLE',
      color: THEME.green,
      background: '#123A32',
      border: '#28664F',
    }
  }

  // ========================================================
  // LOADING STATE
  // ========================================================

  if (loading) {
    return (
      <div
        className="flex min-h-64 items-center justify-center rounded-2xl"
        style={{
          background: THEME.page,
          color: THEME.heading,
        }}
      >
        <div className="text-center">
          <div
            className="mx-auto h-12 w-12 animate-spin rounded-full border-4"
            style={{
              borderColor: `${THEME.teal} transparent ${THEME.teal} ${THEME.teal}`,
            }}
          />

          <p className="ec-muted mt-4 text-sm">
            Loading relief camp demonstration records...
          </p>
        </div>
      </div>
    )
  }

  // ========================================================
  // MAIN RENDER
  // ========================================================

  return (
    <div
      className="preventa-emergency-camps min-w-0 space-y-6 rounded-2xl p-4 md:p-6"
      style={{
        background: THEME.page,
        color: THEME.heading,
      }}
    >

      {/* ====================================================
          SCOPED DARK THEME
      ==================================================== */}

      <style>{`
        .preventa-emergency-camps,
        .preventa-emergency-camps * {
          box-sizing: border-box;
        }

        .preventa-emergency-camps {
          background: ${THEME.page} !important;
          color: ${THEME.heading} !important;
        }

        .preventa-emergency-camps .ec-panel {
          background: ${THEME.panel} !important;
          border: 1px solid ${THEME.border} !important;
          color: ${THEME.heading} !important;
          box-shadow: 0 8px 24px rgba(0,0,0,.16);
        }

        .preventa-emergency-camps .ec-inner {
          background: ${THEME.card} !important;
          border: 1px solid ${THEME.border} !important;
          color: ${THEME.text} !important;
        }

        .preventa-emergency-camps .ec-heading {
          color: ${THEME.heading} !important;
          opacity: 1 !important;
          text-shadow: none !important;
        }

        .preventa-emergency-camps .ec-text {
          color: ${THEME.text} !important;
          opacity: 1 !important;
        }

        .preventa-emergency-camps .ec-muted {
          color: ${THEME.muted} !important;
          opacity: 1 !important;
        }

        .preventa-emergency-camps .ec-field {
          width: 100%;
          min-height: 42px;
          padding: 9px 12px;
          color: ${THEME.heading} !important;
          background: #0D1C2D !important;
          border: 1px solid ${THEME.borderStrong} !important;
          border-radius: 9px;
          outline: none;
        }

        .preventa-emergency-camps .ec-field:focus {
          border-color: ${THEME.teal} !important;
          box-shadow: 0 0 0 3px rgba(67,214,193,.13);
        }

        .preventa-emergency-camps .ec-field option {
          color: ${THEME.heading};
          background: ${THEME.panel};
        }

        .preventa-emergency-camps .ec-filter-button {
          display: flex;
          width: 100%;
          align-items: center;
          gap: 9px;
          padding: 9px 11px;
          border: 1px solid transparent;
          border-radius: 8px;
          text-align: left;
          color: ${THEME.secondary} !important;
          background: transparent !important;
          font-size: 12px;
          font-weight: 600;
          transition: .16s ease;
        }

        .preventa-emergency-camps .ec-filter-button:hover {
          background: ${THEME.cardHover} !important;
          color: ${THEME.heading} !important;
        }

        .preventa-emergency-camps .ec-filter-button[aria-pressed="true"] {
          background: ${THEME.tealSoft} !important;
          border-color: #28666F !important;
          color: ${THEME.teal} !important;
        }

        .preventa-emergency-camps .ec-camp-card {
          background: ${THEME.card} !important;
          color: ${THEME.heading} !important;
          border: 1px solid ${THEME.border} !important;
          border-radius: 12px;
          transition:
            background .18s ease,
            border-color .18s ease,
            transform .18s ease;
        }

        .preventa-emergency-camps .ec-camp-card:hover {
          background: ${THEME.cardHover} !important;
          border-color: ${THEME.teal} !important;
          transform: translateY(-1px);
        }

        .preventa-emergency-camps .ec-progress-track {
          height: 9px;
          overflow: hidden;
          border-radius: 999px;
          background: #263B50;
        }

        .preventa-emergency-camps .leaflet-container {
          height: 100%;
          width: 100%;
          border-radius: 11px;
          background: #0A1726;
          font-family: Inter, system-ui, sans-serif;
        }

        /* Keep the geographical map light */
        .preventa-emergency-camps .leaflet-tile {
          filter: none !important;
        }

        /* Dark popup surfaces */
        .preventa-emergency-camps .leaflet-popup-content-wrapper,
        .preventa-emergency-camps .leaflet-popup-tip {
          background: ${THEME.panel} !important;
          color: ${THEME.heading} !important;
          border: 1px solid ${THEME.border} !important;
          box-shadow: 0 8px 24px rgba(0,0,0,.3);
        }

        .preventa-emergency-camps .leaflet-popup-content {
          color: ${THEME.text} !important;
          margin: 13px 15px;
        }

        .preventa-emergency-camps .leaflet-popup-content p,
        .preventa-emergency-camps .leaflet-popup-content span {
          color: ${THEME.secondary} !important;
        }

        .preventa-emergency-camps .leaflet-bar a {
          color: ${THEME.teal} !important;
          background: ${THEME.panel} !important;
          border-color: ${THEME.border} !important;
        }

        .preventa-emergency-camps .leaflet-bar a:hover {
          color: ${THEME.heading} !important;
          background: ${THEME.cardHover} !important;
        }

        .preventa-emergency-camps .leaflet-control-attribution {
          color: #334155 !important;
          background: rgba(255,255,255,.86) !important;
        }

        .preventa-emergency-camps .leaflet-control-attribution a {
          color: #075985 !important;
        }

        .preventa-emergency-camps .ec-scroll {
          scrollbar-width: thin;
          scrollbar-color: #38536C #0D1C2D;
        }

        .preventa-emergency-camps .ec-scroll::-webkit-scrollbar {
          width: 7px;
        }

        .preventa-emergency-camps .ec-scroll::-webkit-scrollbar-track {
          background: #0D1C2D;
        }

        .preventa-emergency-camps .ec-scroll::-webkit-scrollbar-thumb {
          background: #38536C;
          border-radius: 20px;
        }

        @media (max-width: 640px) {
          .preventa-emergency-camps {
            padding: 12px !important;
          }
        }
      `}</style>

      {/* ====================================================
          PAGE HEADER
      ==================================================== */}

      <header className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <div className="min-w-0">
          <h1 className="ec-heading text-2xl font-extrabold tracking-tight md:text-3xl">
            Emergency Camps &amp; Shelters
          </h1>

          <p className="ec-muted mt-1 text-sm">
            Find warming centres, relief camps and emergency
            shelters near {location?.name || 'the selected location'},
            {' '}{location?.state || ''}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-lg border px-3 py-2 text-[10px] font-extrabold tracking-wider"
            style={{
              color: THEME.amber,
              background: '#40331D',
              borderColor: '#80632F',
            }}
          >
            DEMO DATA
          </span>

          <span className="ec-muted text-xs">
            Sample camp records · not a live feed
          </span>
        </div>
      </header>

      {/* ====================================================
          SUMMARY METRICS
      ==================================================== */}

      <section
        aria-label="Relief camp summary"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <MetricCard
          label="Total Camps"
          value={camps.length}
          detail="Sample camp records"
        />

        <MetricCard
          label="Available Capacity"
          value={totalAvailable.toLocaleString('en-IN')}
          accent={THEME.green}
          detail="Places marked available in sample data"
        />

        <MetricCard
          label="Medical Facilities"
          value={medicalCampCount}
          accent={THEME.teal}
          detail="Camps listing medical facilities"
        />

        <MetricCard
          label="Nearest Camp"
          value={closestCamp ? `${closestCamp.distance.toFixed(1)} km` : '—'}
          accent={THEME.blue}
          detail={closestCamp?.name || 'No camp records'}
        />
      </section>

      {/* ====================================================
          EMERGENCY CAMPS MAP
      ==================================================== */}

      <section className="ec-panel rounded-xl p-4 md:p-5">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="ec-heading text-lg font-bold">
              Emergency Camps Map
            </h2>

            <p className="ec-muted mt-1 text-xs">
              Map centred on {location?.name || 'the selected location'}
              {' '}· {filteredCamps.length} camp markers
            </p>
          </div>

          <span
            className="rounded-md border px-2.5 py-1 text-[10px] font-bold"
            style={{
              color: THEME.teal,
              background: THEME.tealSoft,
              borderColor: '#28666F',
            }}
          >
            OPENSTREETMAP
          </span>
        </div>

        <div
          className="relative h-[440px] overflow-hidden rounded-xl border md:h-[520px]"
          style={{
            borderColor: THEME.border,
            background: '#0A1726',
          }}
        >
          <MapContainer
            center={mapCenter}
            zoom={8}
            scrollWheelZoom
            style={{
              height: '100%',
              width: '100%',
            }}
            zoomControl
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {filteredCamps.map((camp) => {
              const status = getAvailability(camp)

              return (
                <Marker
                  key={camp.id}
                  position={[camp.lat, camp.lon]}
                >
                  <Popup>
                    <div style={{ minWidth: 190, color: THEME.text }}>
                      <h3
                        style={{
                          color: THEME.heading,
                          fontWeight: 800,
                          fontSize: 14,
                          marginBottom: 6,
                        }}
                      >
                        {getCampIcon(camp.type)} {camp.name}
                      </h3>

                      <p
                        style={{
                          color: THEME.secondary,
                          fontSize: 12,
                          marginBottom: 5,
                        }}
                      >
                        {camp.type}
                      </p>

                      <p
                        style={{
                          color: THEME.secondary,
                          fontSize: 12,
                          marginBottom: 5,
                        }}
                      >
                        Available:{' '}
                        <strong style={{ color: THEME.heading }}>
                          {camp.available}/{camp.capacity}
                        </strong>
                      </p>

                      <p
                        style={{
                          color: THEME.secondary,
                          fontSize: 12,
                          marginBottom: 8,
                        }}
                      >
                        Sample distance: {camp.distance.toFixed(1)} km
                      </p>

                      <span
                        style={{
                          display: 'inline-block',
                          padding: '4px 7px',
                          borderRadius: 6,
                          color: status.color,
                          background: status.background,
                          border: `1px solid ${status.border}`,
                          fontSize: 10,
                          fontWeight: 800,
                        }}
                      >
                        {status.label}
                      </span>
                    </div>
                  </Popup>
                </Marker>
              )
            })}
          </MapContainer>

          {/* MAP FILTER OVERLAY */}

          <div
            className="absolute right-3 top-3 z-[500] w-[190px] rounded-xl border p-3 shadow-xl sm:right-4 sm:top-4"
            style={{
              background: 'rgba(9,23,39,.97)',
              borderColor: THEME.border,
              backdropFilter: 'blur(12px)',
            }}
          >
            <h3 className="ec-heading mb-2 text-xs font-extrabold">
              Filter by Type
            </h3>

            <div className="flex flex-col gap-1">
              {FILTER_OPTIONS.map((option) => (
                <button
                  type="button"
                  key={option.value}
                  aria-pressed={filter === option.value}
                  onClick={() => setFilter(option.value)}
                  className="ec-filter-button"
                >
                  <span className="w-5 text-center">
                    {option.value === 'all'
                      ? '⌖'
                      : getCampIcon(option.label === 'All Types' ? '' : option.label)}
                  </span>

                  <span>{option.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* MAP KEY */}

          <div
            className="pointer-events-none absolute bottom-3 left-3 z-[500] rounded-xl border p-3 shadow-xl"
            style={{
              background: 'rgba(9,23,39,.96)',
              borderColor: THEME.border,
            }}
          >
            <p className="ec-heading mb-2 text-[11px] font-extrabold">
              Camp Types
            </p>

            <div className="space-y-1.5">
              {[
                ['🏠', 'Emergency Shelter'],
                ['⛺', 'Relief Camp'],
                ['🚑', 'Rescue Center'],
                ['🔥', 'Warming Center'],
              ].map(([icon, label]) => (
                <div key={label} className="flex items-center gap-2">
                  <span className="text-xs">{icon}</span>

                  <span
                    className="text-[10px]"
                    style={{ color: THEME.secondary }}
                  >
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="ec-muted mt-3 text-[10px]">
          Map tiles © OpenStreetMap contributors. Camp markers and
          capacity figures are demonstration records.
        </p>
      </section>

      {/* ====================================================
          CAMP DIRECTORY
      ==================================================== */}

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="ec-heading text-xl font-bold">
              Camp Directory
            </h2>

            <p className="ec-muted mt-1 text-xs">
              Select a camp to view its listed facilities and capacity.
            </p>
          </div>

          <label className="flex items-center gap-2">
            <span className="ec-muted text-xs font-semibold">
              Type
            </span>

            <select
              className="ec-field min-w-[170px] text-xs"
              value={filter}
              onChange={(event) =>
                setFilter(event.target.value as CampFilter)
              }
            >
              {FILTER_OPTIONS.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {filteredCamps.length > 0 ? (
          <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
            {filteredCamps.map((camp) => {
              const status = getAvailability(camp)

              const availabilityPercent =
                camp.capacity > 0
                  ? Math.max(
                      0,
                      Math.min(100, (camp.available / camp.capacity) * 100)
                    )
                  : 0

              return (
                <article
                  key={camp.id}
                  className="ec-camp-card min-w-0 p-5 md:p-6"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-2xl"
                        style={{ background: THEME.tealSoft }}
                      >
                        {getCampIcon(camp.type)}
                      </span>

                      <div className="min-w-0">
                        <h3 className="ec-heading break-words text-base font-extrabold leading-6">
                          {camp.name}
                        </h3>

                        <span
                          className="mt-1 inline-flex rounded-md border px-2 py-1 text-[10px] font-semibold"
                          style={{
                            color: THEME.blue,
                            background: '#192F49',
                            borderColor: '#355575',
                          }}
                        >
                          {camp.type}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="ec-heading text-sm font-extrabold tabular-nums">
                        {camp.distance.toFixed(1)} km
                      </p>

                      <p className="ec-muted text-[10px]">
                        sample distance
                      </p>
                    </div>
                  </div>

                  {/* ADDRESS AND CONTACT */}

                  <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="ec-inner min-w-0 rounded-lg p-3">
                      <p className="ec-muted text-[10px] font-bold uppercase tracking-wider">
                        Address
                      </p>

                      <p className="ec-text mt-1 break-words text-xs leading-5">
                        {camp.address}
                      </p>
                    </div>

                    <div className="ec-inner min-w-0 rounded-lg p-3">
                      <p className="ec-muted text-[10px] font-bold uppercase tracking-wider">
                        Contact listed in sample
                      </p>

                      <p className="ec-text mt-1 break-words text-xs leading-5">
                        {camp.contact}
                      </p>
                    </div>
                  </div>

                  {/* CAPACITY */}

                  <div
                    className="mt-4 rounded-lg border p-3"
                    style={{
                      background: THEME.card,
                      borderColor: THEME.border,
                    }}
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="ec-muted text-xs font-semibold">
                        Available capacity
                      </span>

                      <span
                        className="text-sm font-extrabold tabular-nums"
                        style={{ color: THEME.teal }}
                      >
                        {camp.available} / {camp.capacity}
                      </span>
                    </div>

                    <div className="ec-progress-track">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${availabilityPercent}%`,
                          background:
                            availabilityPercent <= 20
                              ? THEME.red
                              : availabilityPercent <= 40
                                ? THEME.amber
                                : THEME.teal,
                        }}
                      />
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span
                        className="text-[10px]"
                        style={{ color: THEME.secondary }}
                      >
                        {Math.round(availabilityPercent)}% of capacity available
                      </span>

                      <span
                        className="rounded-md border px-2 py-1 text-[9px] font-extrabold"
                        style={{
                          color: status.color,
                          background: status.background,
                          borderColor: status.border,
                        }}
                      >
                        {status.label}
                      </span>
                    </div>
                  </div>

                  {/* FACILITIES */}

                  <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div
                      className="flex items-center gap-2 rounded-lg border px-3 py-2"
                      style={{
                        background: camp.medicalFacilities ? '#123A32' : '#263344',
                        borderColor: camp.medicalFacilities ? '#28664F' : THEME.border,
                      }}
                    >
                      <span style={{
                        color: camp.medicalFacilities ? THEME.green : THEME.muted,
                      }}>
                        {camp.medicalFacilities ? '✓' : '—'}
                      </span>

                      <span
                        className="text-xs font-semibold"
                        style={{
                          color: camp.medicalFacilities ? '#8BE2B8' : THEME.secondary,
                        }}
                      >
                        Medical facilities
                      </span>
                    </div>

                    <div
                      className="flex items-center gap-2 rounded-lg border px-3 py-2"
                      style={{
                        background: camp.foodWater ? '#123A32' : '#263344',
                        borderColor: camp.foodWater ? '#28664F' : THEME.border,
                      }}
                    >
                      <span style={{
                        color: camp.foodWater ? THEME.green : THEME.muted,
                      }}>
                        {camp.foodWater ? '✓' : '—'}
                      </span>

                      <span
                        className="text-xs font-semibold"
                        style={{
                          color: camp.foodWater ? '#8BE2B8' : THEME.secondary,
                        }}
                      >
                        Food &amp; water
                      </span>
                    </div>
                  </div>

                  {/* ACCESSIBILITY */}

                  <div className="mt-3 flex items-center gap-2">
                    <span
                      className="text-xs"
                      style={{
                        color:
                          camp.accessibility.includes('Fully') ||
                          camp.accessibility.includes('Wheelchair')
                            ? THEME.green
                            : THEME.amber,
                      }}
                    >
                      ●
                    </span>

                    <span className="ec-muted text-xs">
                      {camp.accessibility}
                    </span>
                  </div>

                  {/* DEMO NOTICE */}

                  <div
                    className="mt-4 border-t pt-3"
                    style={{ borderColor: THEME.border }}
                  >
                    <p
                      className="text-[10px] font-medium leading-5"
                      style={{ color: THEME.amber }}
                    >
                      DEMO DATA — Camp details, contacts, distances
                      and capacity are sample information, not
                      confirmed live availability.
                    </p>
                  </div>
                </article>
              )
            })}
          </div>
        ) : (
          <div className="ec-panel rounded-xl p-8 text-center">
            <p className="ec-heading text-sm font-bold">
              No camps match this filter
            </p>

            <p className="ec-muted mt-1 text-xs">
              Choose another camp type to see the sample records.
            </p>
          </div>
        )}
      </section>

      {/* ====================================================
          CAPACITY SUMMARY
      ==================================================== */}

      <section className="ec-panel rounded-xl p-5 md:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="ec-heading text-lg font-bold">
              Capacity Summary
            </h2>

            <p className="ec-muted mt-1 text-xs">
              Combined figures calculated from the sample camp records.
            </p>
          </div>

          <span
            className="rounded-md border px-2.5 py-1 text-[10px] font-bold"
            style={{
              color: THEME.amber,
              background: '#40331D',
              borderColor: '#80632F',
            }}
          >
            DEMO CALCULATION
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="ec-inner rounded-lg p-4">
            <p className="ec-muted text-xs">
              Total listed capacity
            </p>

            <p className="ec-heading mt-1 text-2xl font-extrabold tabular-nums">
              {totalCapacity.toLocaleString('en-IN')}
            </p>
          </div>

          <div className="ec-inner rounded-lg p-4">
            <p className="ec-muted text-xs">
              Sample available places
            </p>

            <p
              className="mt-1 text-2xl font-extrabold tabular-nums"
              style={{ color: THEME.green }}
            >
              {totalAvailable.toLocaleString('en-IN')}
            </p>
          </div>

          <div className="ec-inner rounded-lg p-4">
            <p className="ec-muted text-xs">
              Calculated occupied places
            </p>

            <p className="ec-heading mt-1 text-2xl font-extrabold tabular-nums">
              {occupiedCapacity.toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      </section>

      {/* FOOTER */}

      <footer
        className="flex flex-col justify-between gap-2 border-t pt-4 sm:flex-row sm:items-center"
        style={{ borderColor: THEME.border }}
      >
        <p className="ec-muted text-[11px]">
          PREVENTA · Emergency Camps &amp; Shelters
        </p>

        <p className="ec-muted text-[11px]">
          Sample camp dataset · Map © OpenStreetMap contributors
        </p>
      </footer>
    </div>
  )
}

export default EmergencyCamps
