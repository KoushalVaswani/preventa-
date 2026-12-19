
import React, { useEffect, useMemo, useState } from 'react'
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Tooltip,
} from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { useLocation } from '../contexts/LocationContext'

// ============================================================
// TYPES
// ============================================================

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
  verificationStatus:
    | 'officially_verified'
    | 'administrator_verified'
    | 'provider_listed'
    | 'unverified'
    | 'unavailable'
  lastVerified: string
  lastUpdated: string
}

// ============================================================
// DEMONSTRATION SHELTER RECORDS
// These are seeded sample records, not a live government feed.
// Replace this array with verified API data when connected.
// ============================================================

const DEMO_SHELTERS: Shelter[] = [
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
    lastUpdated: '2024-12-17T14:00:00Z',
  },
  {
    id: 'SH002',
    name: 'Gulmarg Community Centre',
    type: 'Warming Centre',
    lat: 34.0594,
    lon: 74.3,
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
    lastUpdated: '2024-12-17T13:30:00Z',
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
    lastUpdated: '2024-12-17T12:00:00Z',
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
    lastUpdated: '2024-12-17T11:00:00Z',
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
    lastUpdated: '2024-12-17T10:00:00Z',
  },
  {
    id: 'SH006',
    name: 'Drass Relief Centre',
    type: 'Emergency Shelter',
    lat: 34.35,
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
    lastUpdated: '2024-12-17T09:00:00Z',
  },
  {
    id: 'SH007',
    name: 'Auli Warming Shelter',
    type: 'Warming Centre',
    lat: 30.6058,
    lon: 79.555,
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
    lastUpdated: '2024-12-17T08:00:00Z',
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
    lastUpdated: '2024-12-17T07:00:00Z',
  },
]

// ============================================================
// THEME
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

const STATUS_STYLE: Record<
  Shelter['availabilityStatus'],
  { label: string; background: string; color: string; border: string; dot: string }
> = {
  available: {
    label: 'AVAILABLE',
    background: '#123A32',
    color: '#8BE2B8',
    border: '#28664F',
    dot: '#55D6A2',
  },
  limited: {
    label: 'LIMITED',
    background: '#40331D',
    color: '#FFD98A',
    border: '#80632F',
    dot: '#F0C36D',
  },
  full: {
    label: 'FULL',
    background: '#42252D',
    color: '#FFB0B5',
    border: '#80414A',
    dot: '#FF858B',
  },
  unavailable: {
    label: 'UNAVAILABLE',
    background: '#263344',
    color: '#C0CDDA',
    border: '#506176',
    dot: '#91A5BA',
  },
  unknown: {
    label: 'UNKNOWN',
    background: '#263344',
    color: '#C0CDDA',
    border: '#506176',
    dot: '#91A5BA',
  },
}

const VERIFICATION_LABEL: Record<Shelter['verificationStatus'], string> = {
  officially_verified: 'Sample: Officially verified',
  administrator_verified: 'Sample: Admin verified',
  provider_listed: 'Sample: Provider listed',
  unverified: 'Unverified sample',
  unavailable: 'Verification unavailable',
}

// ============================================================
// REUSABLE KPI CARD
// ============================================================

interface KpiCardProps {
  label: string
  value: string | number
  accent?: string
  detail?: string
}

const KpiCard: React.FC<KpiCardProps> = ({ label, value, accent, detail }) => (
  <div
    className="ps-card min-w-0 rounded-xl border p-4"
    style={{ background: THEME.panel, borderColor: THEME.border }}
  >
    <p className="ps-muted text-xs font-medium tracking-wide">{label}</p>
    <p
      className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums"
      style={{ color: accent || THEME.heading }}
    >
      {value}
    </p>
    {detail && <p className="ps-muted mt-1 text-xs">{detail}</p>}
  </div>
)

// ============================================================
// MAIN COMPONENT
// ============================================================

const EmergencyShelterIntelligence: React.FC = () => {
  const { location } = useLocation()

  const [shelters, setShelters] = useState<Shelter[]>([])
  const [selectedShelter, setSelectedShelter] = useState<Shelter | null>(null)
  const [loading, setLoading] = useState(true)
  const [filterState, setFilterState] = useState('')
  const [filterAvailability, setFilterAvailability] = useState('all')
  const [lastLoadedAt] = useState(() => new Date())

  useEffect(() => {
    setLoading(true)
    setShelters(DEMO_SHELTERS)
    setLoading(false)
  }, [])

  const filteredShelters = useMemo(() => {
    return shelters.filter((shelter) => {
      const matchesState = !filterState || shelter.state === filterState
      const matchesAvailability =
        filterAvailability === 'all' || shelter.availabilityStatus === filterAvailability
      return matchesState && matchesAvailability
    })
  }, [shelters, filterState, filterAvailability])

  useEffect(() => {
    if (
      selectedShelter &&
      !filteredShelters.some((shelter) => shelter.id === selectedShelter.id)
    ) {
      setSelectedShelter(null)
    }
  }, [filteredShelters, selectedShelter])

  const totalShelters = shelters.length
  const totalCapacity = shelters.reduce((sum, shelter) => sum + shelter.totalCapacity, 0)
  const occupiedCapacity = shelters.reduce(
    (sum, shelter) => sum + shelter.occupiedCapacity,
    0,
  )
  const remainingCapacity = Math.max(0, totalCapacity - occupiedCapacity)
  const sheltersRequiringAttention = shelters.filter(
    (shelter) => shelter.availabilityStatus === 'full' || shelter.availabilityStatus === 'limited',
  ).length
  const occupancyRate = totalCapacity > 0
    ? Math.round((occupiedCapacity / totalCapacity) * 100)
    : 0
  const availableCount = shelters.filter((shelter) => shelter.availabilityStatus === 'available').length
  const limitedCount = shelters.filter((shelter) => shelter.availabilityStatus === 'limited').length
  const fullCount = shelters.filter((shelter) => shelter.availabilityStatus === 'full').length

  const mapLat = Number(location?.lat)
  const mapLon = Number(location?.lon)
  const mapCenter: [number, number] = [
    Number.isFinite(mapLat) ? mapLat : 34.0837,
    Number.isFinite(mapLon) ? mapLon : 74.7973,
  ]

  const formatRecordDate = (date: string) => {
    const parsed = new Date(date)
    if (Number.isNaN(parsed.getTime())) return 'Not recorded'
    return parsed.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const selectShelter = (shelter: Shelter) => {
    setSelectedShelter(shelter)
  }

  if (loading) {
    return (
      <div
        className="flex min-h-64 items-center justify-center rounded-2xl"
        style={{ background: THEME.page, color: THEME.heading }}
      >
        <div className="text-center">
          <div
            className="mx-auto h-12 w-12 animate-spin rounded-full border-4"
            style={{ borderColor: `${THEME.teal} transparent ${THEME.teal} ${THEME.teal}` }}
          />
          <p className="mt-4 text-sm" style={{ color: THEME.secondary }}>
            Loading shelter demonstration records...
          </p>
        </div>
      </div>
    )
  }

  return (
    <div
      className="preventa-shelter-page min-w-0 space-y-6 rounded-2xl p-4 md:p-6"
      style={{ background: THEME.page, color: THEME.heading }}
    >
      <style>{`
        .preventa-shelter-page,
        .preventa-shelter-page * {
          box-sizing: border-box;
        }
        .preventa-shelter-page {
          color: ${THEME.heading} !important;
          background: ${THEME.page} !important;
        }
        .preventa-shelter-page .ps-card {
          color: ${THEME.heading} !important;
          background: ${THEME.panel} !important;
          border: 1px solid ${THEME.border} !important;
          box-shadow: 0 8px 24px rgba(0,0,0,.16);
        }
        .preventa-shelter-page .ps-inner-card {
          color: ${THEME.text} !important;
          background: ${THEME.card} !important;
          border: 1px solid ${THEME.border} !important;
        }
        .preventa-shelter-page .ps-heading {
          color: ${THEME.heading} !important;
          opacity: 1 !important;
          text-shadow: none !important;
        }
        .preventa-shelter-page .ps-text {
          color: ${THEME.text} !important;
          opacity: 1 !important;
        }
        .preventa-shelter-page .ps-muted {
          color: ${THEME.muted} !important;
          opacity: 1 !important;
        }
        .preventa-shelter-page .ps-teal {
          color: ${THEME.teal} !important;
          opacity: 1 !important;
        }
        .preventa-shelter-page .ps-status {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          white-space: nowrap;
          border: 1px solid;
          border-radius: 7px;
          padding: 5px 8px;
          font-size: 10px;
          line-height: 1.2;
          font-weight: 800;
          letter-spacing: .04em;
        }
        .preventa-shelter-page .ps-field {
          width: 100%;
          min-height: 42px;
          padding: 9px 12px;
          color: ${THEME.heading} !important;
          background: #0D1C2D !important;
          border: 1px solid ${THEME.borderStrong} !important;
          border-radius: 9px;
          outline: none;
        }
        .preventa-shelter-page .ps-field:focus {
          border-color: ${THEME.teal} !important;
          box-shadow: 0 0 0 3px rgba(67,214,193,.13);
        }
        .preventa-shelter-page .ps-field option {
          color: ${THEME.heading};
          background: ${THEME.panel};
        }
        .preventa-shelter-page .ps-directory-item {
          width: 100%;
          text-align: left;
          padding: 14px;
          color: ${THEME.heading} !important;
          background: ${THEME.card} !important;
          border: 1px solid ${THEME.border} !important;
          border-radius: 11px;
          transition: background .18s ease, border-color .18s ease, transform .18s ease;
        }
        .preventa-shelter-page .ps-directory-item:hover {
          background: ${THEME.cardHover} !important;
          border-color: ${THEME.teal} !important;
          transform: translateY(-1px);
        }
        .preventa-shelter-page .ps-directory-item[aria-pressed="true"] {
          background: #103B43 !important;
          border-color: ${THEME.teal} !important;
          box-shadow: 0 0 0 1px rgba(67,214,193,.18);
        }
        .preventa-shelter-page .ps-progress-track {
          height: 10px;
          overflow: hidden;
          border-radius: 999px;
          background: #263B50;
        }
        .preventa-shelter-page .leaflet-container {
          height: 100%;
          width: 100%;
          background: #0A1726;
          border-radius: 11px;
          font-family: Inter, system-ui, sans-serif;
        }
        .preventa-shelter-page .leaflet-tile {
          filter: none !important;
        }
        .preventa-shelter-page .leaflet-popup-content-wrapper,
        .preventa-shelter-page .leaflet-popup-tip {
          color: ${THEME.heading} !important;
          background: ${THEME.panel} !important;
          border: 1px solid ${THEME.border} !important;
          box-shadow: 0 8px 24px rgba(0,0,0,.3);
        }
        .preventa-shelter-page .leaflet-popup-content {
          margin: 13px 15px;
          color: ${THEME.text} !important;
        }
        .preventa-shelter-page .leaflet-popup-content p,
        .preventa-shelter-page .leaflet-popup-content span {
          color: ${THEME.secondary} !important;
        }
        .preventa-shelter-page .leaflet-tooltip {
          color: ${THEME.heading} !important;
          background: ${THEME.panel} !important;
          border: 1px solid ${THEME.border} !important;
          box-shadow: 0 5px 16px rgba(0,0,0,.25);
        }
        .preventa-shelter-page .leaflet-tooltip:before {
          border-top-color: ${THEME.border} !important;
          border-bottom-color: ${THEME.border} !important;
        }
        .preventa-shelter-page .leaflet-bar a {
          color: ${THEME.teal} !important;
          background: ${THEME.panel} !important;
          border-color: ${THEME.border} !important;
        }
        .preventa-shelter-page .leaflet-bar a:hover {
          color: ${THEME.heading} !important;
          background: ${THEME.cardHover} !important;
        }
        .preventa-shelter-page .leaflet-control-attribution {
          color: #334155 !important;
          background: rgba(255,255,255,.86) !important;
        }
        .preventa-shelter-page .leaflet-control-attribution a {
          color: #075985 !important;
        }
        .preventa-shelter-page .ps-scroll::-webkit-scrollbar {
          width: 7px;
        }
        .preventa-shelter-page .ps-scroll::-webkit-scrollbar-track {
          background: #0D1C2D;
          border-radius: 20px;
        }
        .preventa-shelter-page .ps-scroll::-webkit-scrollbar-thumb {
          background: #38536C;
          border-radius: 20px;
        }
        .preventa-shelter-page .ps-scroll {
          scrollbar-color: #38536C #0D1C2D;
          scrollbar-width: thin;
        }
        @media (max-width: 640px) {
          .preventa-shelter-page { padding: 12px !important; }
        }
      `}</style>

      {/* PAGE HEADER */}
      <header className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <div className="min-w-0">
          <h1 className="ps-heading text-2xl font-extrabold tracking-tight md:text-3xl">
            Emergency Shelter Intelligence
          </h1>
          <p className="ps-muted mt-1 text-sm">
            Shelter capacity overview for {location?.state || 'the selected region'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            className="ps-status"
            style={{
              color: THEME.amber,
              background: '#40331D',
              borderColor: '#80632F',
              padding: '8px 12px',
              fontSize: 11,
            }}
          >
            DEMO DATA
          </span>
          <span className="ps-muted text-xs">
            Sample records loaded: {lastLoadedAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
          </span>
        </div>
      </header>

      {/* KPI CARDS */}
      <section aria-label="Shelter capacity statistics" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard label="Verified Shelters" value={totalShelters} detail="Sample shelter records" />
        <KpiCard label="Total Capacity" value={totalCapacity.toLocaleString('en-IN')} accent={THEME.teal} detail="Recorded places" />
        <KpiCard label="Reported Occupancy" value={occupiedCapacity.toLocaleString('en-IN')} detail="Sample occupied places" />
        <KpiCard label="Remaining Capacity" value={remainingCapacity.toLocaleString('en-IN')} accent={THEME.green} detail="Calculated from sample records" />
        <KpiCard label="Requiring Attention" value={sheltersRequiringAttention} accent="#FFAD7A" detail="Limited or full status" />
      </section>

      {/* MAIN THREE-COLUMN LAYOUT */}
      <section className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-12">

        {/* LEFT: OCCUPANCY AND AVAILABILITY */}
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-3">
          <section className="ps-card rounded-xl p-5 md:p-6">
            <div className="mb-5 flex items-center justify-between gap-2">
              <h2 className="ps-heading text-lg font-bold">Occupancy Overview</h2>
              <span className="ps-teal text-xs font-bold">{occupancyRate}%</span>
            </div>

            <div className="space-y-5">
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="ps-muted text-sm">Occupied</span>
                  <span className="ps-heading text-sm font-bold tabular-nums">
                    {occupiedCapacity.toLocaleString('en-IN')} / {totalCapacity.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="ps-progress-track" role="progressbar" aria-label="Occupied capacity" aria-valuenow={occupancyRate} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full rounded-full" style={{ width: `${occupancyRate}%`, background: THEME.amber }} />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="ps-muted text-sm">Available</span>
                  <span className="text-sm font-bold tabular-nums" style={{ color: THEME.green }}>
                    {remainingCapacity.toLocaleString('en-IN')} / {totalCapacity.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="ps-progress-track" role="progressbar" aria-label="Remaining capacity" aria-valuenow={100 - occupancyRate} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full rounded-full" style={{ width: `${100 - occupancyRate}%`, background: THEME.green }} />
                </div>
              </div>

              <div
                className="flex items-center justify-between rounded-lg border p-3"
                style={{ background: THEME.card, borderColor: THEME.border }}
              >
                <span className="ps-muted text-sm">Occupancy Rate</span>
                <span className="text-2xl font-extrabold" style={{ color: THEME.teal }}>
                  {occupancyRate}%
                </span>
              </div>
            </div>
          </section>

          <section className="ps-card rounded-xl p-5 md:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="ps-heading text-lg font-bold">Availability Summary</h2>
              <span className="ps-muted text-xs">{totalShelters} records</span>
            </div>

            <div className="space-y-3">
              {([
                { label: 'Available', count: availableCount, status: 'available' as const },
                { label: 'Limited', count: limitedCount, status: 'limited' as const },
                { label: 'Full', count: fullCount, status: 'full' as const },
              ]).map((item) => {
                const statusStyle = STATUS_STYLE[item.status]
                return (
                  <div
                    key={item.status}
                    className="flex items-center justify-between rounded-lg border p-3"
                    style={{
                      background: statusStyle.background,
                      borderColor: statusStyle.border,
                    }}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="h-3 w-3 rounded-full" style={{ background: statusStyle.dot }} />
                      <span className="text-sm font-medium" style={{ color: statusStyle.color }}>
                        {item.label}
                      </span>
                    </div>
                    <span className="text-base font-extrabold tabular-nums" style={{ color: statusStyle.color }}>
                      {item.count}
                    </span>
                  </div>
                )
              })}
            </div>
          </section>
        </div>

        {/* CENTRE: LIGHT GEOGRAPHICAL MAP IN A DARK FRAME */}
        <div className="min-w-0 lg:col-span-6">
          <section className="ps-card flex h-[520px] min-w-0 flex-col rounded-xl p-4 md:h-[650px] md:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="ps-heading text-lg font-bold">Shelter Locations Map</h2>
                <p className="ps-muted mt-1 text-xs">
                  Geographic view centred on {location?.name || 'the selected location'}
                </p>
              </div>
              <span
                className="rounded-md border px-2.5 py-1 text-[10px] font-bold"
                style={{ color: THEME.teal, background: '#103B43', borderColor: '#28666F' }}
              >
                OPENSTREETMAP
              </span>
            </div>

            <div
              className="relative min-h-0 flex-1 overflow-hidden rounded-xl border"
              style={{ borderColor: THEME.border, background: '#0A1726' }}
            >
              <MapContainer
                center={mapCenter}
                zoom={8}
                scrollWheelZoom
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {filteredShelters.map((shelter) => {
                  const statusStyle = STATUS_STYLE[shelter.availabilityStatus]
                  return (
                    <Marker
                      key={shelter.id}
                      position={[shelter.lat, shelter.lon]}
                      eventHandlers={{ click: () => selectShelter(shelter) }}
                    >
                      <Tooltip direction="top" offset={[0, -18]} opacity={1}>
                        <div className="text-center">
                          <strong>{shelter.name}</strong>
                          <br />
                          <span>{shelter.district}</span>
                        </div>
                      </Tooltip>
                      <Popup>
                        <div style={{ minWidth: 190, color: THEME.text }}>
                          <h3 style={{ color: THEME.heading, fontWeight: 800, fontSize: 14, marginBottom: 6 }}>
                            {shelter.name}
                          </h3>
                          <p style={{ color: THEME.secondary, fontSize: 12, marginBottom: 8 }}>
                            {shelter.district}, {shelter.state}
                          </p>
                          <p style={{ color: THEME.secondary, fontSize: 12, marginBottom: 8 }}>
                            Occupancy: <strong style={{ color: THEME.heading }}>{shelter.occupiedCapacity}/{shelter.totalCapacity}</strong>
                          </p>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '4px 7px',
                              borderRadius: 6,
                              color: statusStyle.color,
                              background: statusStyle.background,
                              border: `1px solid ${statusStyle.border}`,
                              fontSize: 10,
                              fontWeight: 800,
                            }}
                          >
                            {statusStyle.label}
                          </span>
                          <button
                            type="button"
                            onClick={() => selectShelter(shelter)}
                            style={{
                              display: 'block',
                              width: '100%',
                              marginTop: 10,
                              padding: '8px 10px',
                              color: '#071321',
                              background: THEME.teal,
                              border: 0,
                              borderRadius: 7,
                              fontSize: 11,
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            View shelter details
                          </button>
                        </div>
                      </Popup>
                    </Marker>
                  )
                })}
              </MapContainer>

              {/* MAP LEGEND */}
              <div
                className="pointer-events-none absolute bottom-4 left-4 z-[500] rounded-xl border p-3 shadow-xl"
                style={{ background: 'rgba(9,23,39,.96)', borderColor: THEME.border }}
              >
                <p className="mb-2 text-xs font-extrabold" style={{ color: THEME.heading }}>
                  Availability Status
                </p>
                <div className="space-y-1.5">
                  {(['available', 'limited', 'full'] as const).map((status) => (
                    <div key={status} className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_STYLE[status].dot }} />
                      <span className="text-[11px]" style={{ color: THEME.secondary }}>
                        {status === 'limited' ? 'Limited capacity' : STATUS_STYLE[status].label.charAt(0) + STATUS_STYLE[status].label.slice(1).toLowerCase()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT: SHELTER DIRECTORY */}
        <div className="min-w-0 lg:col-span-3">
          <section className="ps-card flex h-[520px] min-w-0 flex-col rounded-xl p-4 md:h-[650px] md:p-5">
            <div className="mb-4">
              <h2 className="ps-heading text-lg font-bold">Shelter Directory</h2>
              <p className="ps-muted mt-1 text-xs">Browse sample shelter records</p>
            </div>

            {/* FILTERS */}
            <div className="mb-4 space-y-3">
              <div>
                <label htmlFor="shelter-state-filter" className="ps-muted mb-1.5 block text-[10px] font-bold uppercase tracking-wider">
                  State
                </label>
                <select
                  id="shelter-state-filter"
                  value={filterState}
                  onChange={(event) => setFilterState(event.target.value)}
                  className="ps-field text-sm"
                >
                  <option value="">All States</option>
                  <option value="Jammu & Kashmir">Jammu & Kashmir</option>
                  <option value="Ladakh">Ladakh</option>
                  <option value="Himachal Pradesh">Himachal Pradesh</option>
                  <option value="Uttarakhand">Uttarakhand</option>
                </select>
              </div>

              <div>
                <label htmlFor="shelter-availability-filter" className="ps-muted mb-1.5 block text-[10px] font-bold uppercase tracking-wider">
                  Availability
                </label>
                <select
                  id="shelter-availability-filter"
                  value={filterAvailability}
                  onChange={(event) => setFilterAvailability(event.target.value)}
                  className="ps-field text-sm"
                >
                  <option value="all">All Statuses</option>
                  <option value="available">Available</option>
                  <option value="limited">Limited</option>
                  <option value="full">Full</option>
                  <option value="unavailable">Unavailable</option>
                  <option value="unknown">Unknown</option>
                </select>
              </div>
            </div>

            {/* SHELTER LIST */}
            <div className="ps-scroll min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
              {filteredShelters.map((shelter) => {
                const statusStyle = STATUS_STYLE[shelter.availabilityStatus]
                const isSelected = selectedShelter?.id === shelter.id
                return (
                  <button
                    type="button"
                    key={shelter.id}
                    aria-pressed={isSelected}
                    onClick={() => selectShelter(shelter)}
                    className="ps-directory-item"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="ps-heading break-words text-sm font-bold leading-5">
                          {shelter.name}
                        </h3>
                        <p className="ps-muted mt-1 text-xs leading-4">
                          {shelter.district}, {shelter.state}
                        </p>
                        <p className="ps-muted mt-1 text-xs">{shelter.type}</p>
                      </div>
                      <span
                        className="ps-status shrink-0"
                        style={{
                          color: statusStyle.color,
                          background: statusStyle.background,
                          borderColor: statusStyle.border,
                        }}
                      >
                        {statusStyle.label}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3" style={{ borderColor: THEME.border }}>
                      <span className="ps-muted text-xs">
                        Occupancy:{' '}
                        <strong className="ps-heading text-xs font-extrabold">
                          {shelter.occupiedCapacity}/{shelter.totalCapacity}
                        </strong>
                      </span>
                      <span className="text-[10px] font-semibold" style={{ color: THEME.blue }}>
                        {VERIFICATION_LABEL[shelter.verificationStatus]}
                      </span>
                    </div>
                  </button>
                )
              })}

              {filteredShelters.length === 0 && (
                <div
                  className="rounded-xl border p-5 text-center"
                  style={{ background: THEME.card, borderColor: THEME.border }}
                >
                  <p className="ps-heading text-sm font-semibold">No shelters found</p>
                  <p className="ps-muted mt-1 text-xs">Try changing the selected filters.</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </section>

      {/* SELECTED SHELTER DETAILS */}
      {selectedShelter && (
        <section className="ps-card rounded-xl p-5 md:p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="ps-teal text-[10px] font-extrabold uppercase tracking-[.18em]">
                Selected shelter
              </p>
              <h2 className="ps-heading mt-1 text-xl font-bold">
                {selectedShelter.name}
              </h2>
              <p className="ps-muted mt-1 text-xs">
                {selectedShelter.district}, {selectedShelter.state}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedShelter(null)}
              className="rounded-lg border px-3 py-2 text-xs font-semibold transition hover:brightness-125"
              style={{ color: THEME.secondary, background: THEME.card, borderColor: THEME.border }}
            >
              Close details
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Shelter type', value: selectedShelter.type },
              { label: 'Address', value: selectedShelter.address },
              { label: 'Contact', value: selectedShelter.contact },
              { label: 'Capacity', value: `${selectedShelter.occupiedCapacity} / ${selectedShelter.totalCapacity} occupied` },
            ].map((item) => (
              <div
                key={item.label}
                className="ps-inner-card rounded-lg p-3"
              >
                <p className="ps-muted text-[10px] font-bold uppercase tracking-wider">{item.label}</p>
                <p className="ps-heading mt-1 break-words text-sm font-semibold">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="ps-inner-card rounded-lg p-4">
              <p className="ps-muted mb-2 text-[10px] font-bold uppercase tracking-wider">Facilities listed in sample record</p>
              <div className="flex flex-wrap gap-2">
                {selectedShelter.facilities.map((facility) => (
                  <span
                    key={facility}
                    className="rounded-full border px-3 py-1.5 text-xs font-medium"
                    style={{ color: THEME.teal, background: '#103B43', borderColor: '#28666F' }}
                  >
                    {facility}
                  </span>
                ))}
              </div>
            </div>
            <div className="ps-inner-card rounded-lg p-4">
              <p className="ps-muted text-[10px] font-bold uppercase tracking-wider">Record timestamps</p>
              <p className="ps-text mt-2 text-xs">Last verified field: {formatRecordDate(selectedShelter.lastVerified)}</p>
              <p className="ps-text mt-2 text-xs">Last updated field: {formatRecordDate(selectedShelter.lastUpdated)}</p>
              <p className="mt-2 text-[10px] font-semibold" style={{ color: THEME.amber }}>
                These are timestamps stored in the sample data, not a current live verification.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${selectedShelter.lat},${selectedShelter.lon}`}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg px-4 py-2.5 text-xs font-bold transition hover:brightness-110"
              style={{ color: '#071321', background: THEME.teal }}
            >
              Get directions
            </a>
            <a
              href={`tel:${selectedShelter.contact.replace(/[^+\\d]/g, '')}`}
              className="rounded-lg border px-4 py-2.5 text-xs font-bold transition hover:brightness-125"
              style={{ color: THEME.green, background: '#123A32', borderColor: '#28664F' }}
            >
              Call listed contact
            </a>
          </div>
        </section>
      )}

      {/* DATA PROVENANCE */}
      <footer
        className="flex flex-col justify-between gap-2 border-t pt-4 sm:flex-row sm:items-center"
        style={{ borderColor: THEME.border }}
      >
        <p className="ps-muted text-[11px]">
          PREVENTA · Emergency Shelter Intelligence
        </p>
        <p className="ps-muted text-[11px]">
          Sample shelter dataset · Map © OpenStreetMap contributors
        </p>
      </footer>
    </div>
  )
}

export default EmergencyShelterIntelligence
