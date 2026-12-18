
export interface DisasterEvent {
  id: string
  title: string
  eventType: string
  severity: 'critical' | 'high' | 'moderate' | 'unknown'
  alertLevel: string
  latitude: number
  longitude: number
  location: string
  country: string
  description: string
  eventDate: string
  source: string
  sourceUrl?: string
}

export interface EmergencyFacility {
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

export interface PublicDataResult<T> {
  data: T[]
  fetchedAt: string
  stale: boolean
  source: string
}

const GDACS_URL =
  'https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH'

const OVERPASS_ENDPOINTS = [
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass-api.de/api/interpreter',
]

const EVENT_RADIUS_KM = 750
const FACILITY_RADIUS_METRES = 25000

const GDACS_CACHE_MS = 15 * 60 * 1000
const OSM_CACHE_MS = 6 * 60 * 60 * 1000

const CACHE_PREFIX = 'preventa-public-data-v2'

const memoryCache = new Map<string, {
  data: unknown
  fetchedAt: string
}>()

const pendingRequests = new Map<
  string,
  Promise<PublicDataResult<any>>
>()

// ======================================================
// GENERAL HELPERS
// ======================================================

function delay(ms: number): Promise<void> {
  return new Promise(resolve =>
    window.setTimeout(resolve, ms)
  )
}

function numberValue(value: unknown): number | null {
  if (value === null || value === undefined) {
    return null
  }

  const parsed = Number(value)

  return Number.isFinite(parsed) ? parsed : null
}

function stringValue(
  value: unknown,
  fallback = ''
): string {
  if (value === null || value === undefined) {
    return fallback
  }

  return String(value)
}

function firstValue(...values: unknown[]): unknown {
  return values.find(
    value =>
      value !== null &&
      value !== undefined &&
      value !== ''
  )
}

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const radians = (value: number) =>
    value * Math.PI / 180

  const dLat = radians(lat2 - lat1)
  const dLon = radians(lon2 - lon1)

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(lat1)) *
    Math.cos(radians(lat2)) *
    Math.sin(dLon / 2) ** 2

  return 6371 * 2 * Math.atan2(
    Math.sqrt(a),
    Math.sqrt(1 - a)
  )
}

function validateCoordinates(
  latitude: number,
  longitude: number
) {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    throw new Error('Invalid geographic coordinates.')
  }
}

function locationCacheKey(
  type: string,
  latitude: number,
  longitude: number
): string {
  return [
    CACHE_PREFIX,
    type,
    latitude.toFixed(3),
    longitude.toFixed(3),
  ].join('-')
}

// ======================================================
// CACHE
// ======================================================

interface CacheEnvelope<T> {
  data: T
  fetchedAt: string
}

function readCache<T>(
  key: string
): CacheEnvelope<T> | null {
  const inMemory = memoryCache.get(key)

  if (inMemory) {
    return inMemory as CacheEnvelope<T>
  }

  try {
    const raw = window.localStorage.getItem(key)

    if (!raw) return null

    const parsed = JSON.parse(raw) as CacheEnvelope<T>

    if (
      !parsed ||
      !Array.isArray(parsed.data) ||
      !parsed.fetchedAt
    ) {
      return null
    }

    memoryCache.set(key, {
      data: parsed.data,
      fetchedAt: parsed.fetchedAt,
    })

    return parsed
  } catch {
    return null
  }
}

function saveCache<T>(
  key: string,
  data: T
): CacheEnvelope<T> {
  const entry: CacheEnvelope<T> = {
    data,
    fetchedAt: new Date().toISOString(),
  }

  memoryCache.set(key, entry)

  try {
    window.localStorage.setItem(
      key,
      JSON.stringify(entry)
    )
  } catch (error) {
    console.warn(
      'PREVENTA: browser cache storage unavailable.',
      error
    )
  }

  return entry
}

function isCacheFresh(
  entry: CacheEnvelope<unknown>,
  ttl: number
): boolean {
  const fetched = new Date(entry.fetchedAt).getTime()

  return (
    Number.isFinite(fetched) &&
    Date.now() - fetched < ttl
  )
}

function cacheResult<T>(
  entry: CacheEnvelope<T>,
  stale: boolean,
  source: string
): PublicDataResult<T extends any[] ? T[number] : T> {
  return {
    data: entry.data as any,
    fetchedAt: entry.fetchedAt,
    stale,
    source,
  }
}

// ======================================================
// NETWORK HELPERS
// ======================================================

class PublicDataError extends Error {
  status: number
  retryAfter: number | null

  constructor(
    message: string,
    status = 0,
    retryAfter: number | null = null
  ) {
    super(message)
    this.name = 'PublicDataError'
    this.status = status
    this.retryAfter = retryAfter
  }
}

async function fetchJson(
  url: string,
  options: RequestInit = {},
  timeoutMs = 30000
): Promise<any> {
  const controller = new AbortController()

  const timer = window.setTimeout(
    () => controller.abort(),
    timeoutMs
  )

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      cache: 'no-store',
    })

    if (!response.ok) {
      const retryHeader =
        response.headers.get('Retry-After')

      const retryAfter = retryHeader
        ? Number(retryHeader) * 1000
        : null

      throw new PublicDataError(
        `HTTP ${response.status}`,
        response.status,
        Number.isFinite(retryAfter)
          ? retryAfter
          : null
      )
    }

    const text = await response.text()

    try {
      return JSON.parse(text)
    } catch {
      throw new Error(
        'The data provider returned an invalid JSON response.'
      )
    }
  } catch (error) {
    if (
      error instanceof Error &&
      error.name === 'AbortError'
    ) {
      throw new Error(
        'The data provider request timed out.'
      )
    }

    if (error instanceof PublicDataError) {
      throw error
    }

    throw new Error(
      error instanceof Error
        ? error.message
        : 'Unable to reach the public data provider. Check network or browser CORS restrictions.'
    )
  } finally {
    window.clearTimeout(timer)
  }
}

// ======================================================
// SINGLE-FLIGHT REQUESTS
// Prevent several components from sending
// the same request simultaneously.
// ======================================================

async function singleFlight<T>(
  key: string,
  task: () => Promise<PublicDataResult<T>>
): Promise<PublicDataResult<T>> {
  const pending = pendingRequests.get(key)

  if (pending) {
    return pending
  }

  const request = task()

  pendingRequests.set(key, request)

  try {
    return await request
  } finally {
    pendingRequests.delete(key)
  }
}

// ======================================================
// DISASTER EVENT HELPERS
// ======================================================

function getSeverity(
  level: string
): DisasterEvent['severity'] {
  const value = level.toLowerCase()

  if (value === 'red') return 'critical'
  if (value === 'orange') return 'high'
  if (value === 'green') return 'moderate'

  return 'unknown'
}

function eventTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    EQ: 'Earthquake',
    FL: 'Flood',
    TC: 'Tropical Cyclone',
    VO: 'Volcano',
    WF: 'Wildfire',
    DR: 'Drought',
    LS: 'Landslide',
  }

  return labels[type.toUpperCase()] || type || 'Disaster Event'
}

function extractCoordinates(
  geometry: any
): [number, number] | null {
  if (!geometry) return null

  if (geometry.type === 'GeometryCollection') {
    const centres = geometry.geometries
      ?.map((item: any) =>
        extractCoordinates(item)
      )
      .filter(Boolean) || []

    if (!centres.length) return null

    return [
      centres.reduce(
        (sum: number, p: number[]) => sum + p[0], 0
      ) / centres.length,

      centres.reduce(
        (sum: number, p: number[]) => sum + p[1], 0
      ) / centres.length,
    ]
  }

  function collect(
    coords: any,
    output: Array<[number, number]>
  ) {
    if (!Array.isArray(coords)) return

    if (
      typeof coords[0] === 'number' &&
      typeof coords[1] === 'number'
    ) {
      output.push([coords[0], coords[1]])
      return
    }

    coords.forEach((child: any) =>
      collect(child, output)
    )
  }

  const positions: Array<[number, number]> = []

  collect(geometry.coordinates, positions)

  if (!positions.length) return null

  if (geometry.type === 'Point') {
    return positions[0]
  }

  return [
    positions.reduce((sum, point) => sum + point[0], 0) /
      positions.length,

    positions.reduce((sum, point) => sum + point[1], 0) /
      positions.length,
  ]
}

function normalizeEvents(
  response: any,
  centreLat: number,
  centreLon: number
): DisasterEvent[] {
  const features = Array.isArray(response?.features)
    ? response.features
    : Array.isArray(response?.data?.features)
      ? response.data.features
      : []

  const result: DisasterEvent[] = []

  for (const feature of features) {
    const properties = feature?.properties || {}

    const coordinates = extractCoordinates(
      feature?.geometry
    )

    if (!coordinates) continue

    const [longitude, latitude] = coordinates

    if (
      haversineKm(
        centreLat,
        centreLon,
        latitude,
        longitude
      ) > EVENT_RADIUS_KM
    ) {
      continue
    }

    const eventId = stringValue(
      firstValue(
        properties.eventid,
        properties.eventId,
        properties.id
      )
    )

    const type = stringValue(
      firstValue(
        properties.eventtype,
        properties.eventType,
        properties.type
      )
    )

    const level = stringValue(
      firstValue(
        properties.alertlevel,
        properties.alertLevel,
        properties.alert
      ),
      'Unknown'
    )

    const title = stringValue(
      firstValue(
        properties.name,
        properties.eventname,
        properties.title
      ),
      eventTypeLabel(type)
    )

    const eventDate = stringValue(
      firstValue(
        properties.todate,
        properties.fromdate,
        properties.datetime,
        properties.date,
        properties.timestamp
      )
    )

    const eventUrl = firstValue(
      properties.url,
      properties.link,
      properties.reporturl,
      properties.web
    )

    if (!eventId && !title) continue

    result.push({
      id:
        eventId ||
        `${type}-${eventDate}-${latitude}-${longitude}`,

      title,

      eventType: eventTypeLabel(type),

      severity: getSeverity(level),

      alertLevel: level,

      latitude,
      longitude,

      location: stringValue(
        firstValue(
          properties.location,
          properties.name,
          properties.country
        ),
        'Location not supplied'
      ),

      country: stringValue(
        firstValue(
          properties.country,
          properties.countryname
        ),
        'Country not supplied'
      ),

      description: stringValue(
        firstValue(
          properties.description,
          properties.htmldescription
        ),
        'See the official GDACS source record.'
      ),

      eventDate,

      source: 'Global Disaster Alert and Coordination System',

      sourceUrl:
        typeof eventUrl === 'string' &&
        eventUrl.startsWith('http')
          ? eventUrl
          : undefined,
    })
  }

  return result.sort(
    (a, b) =>
      new Date(b.eventDate).getTime() -
      new Date(a.eventDate).getTime()
  )
}

// ======================================================
// GDACS FETCH
// Refreshes every 15 minutes.
// ======================================================

export async function getGdacsEvents(
  latitude: number,
  longitude: number,
  forceRefresh = false
): Promise<PublicDataResult<DisasterEvent>> {
  validateCoordinates(latitude, longitude)

  const key = locationCacheKey(
    'gdacs',
    latitude,
    longitude
  )

  const cached = readCache<DisasterEvent[]>(key)

  if (
    !forceRefresh &&
    cached &&
    isCacheFresh(cached, GDACS_CACHE_MS)
  ) {
    return {
      data: cached.data,
      fetchedAt: cached.fetchedAt,
      stale: false,
      source: 'GDACS · Cached response',
    }
  }

  return singleFlight(key, async () => {
    try {
      const today = new Date()

      const fromDate = new Date(
        today.getTime() - 30 * 24 * 60 * 60 * 1000
      )

      const formatDate = (date: Date) =>
        date.toISOString().slice(0, 10)

      const url = new URL(GDACS_URL)

      url.searchParams.set(
        'eventlist',
        'EQ;FL;TC;VO;WF;DR;LS'
      )

      url.searchParams.set(
        'fromdate',
        formatDate(fromDate)
      )

      url.searchParams.set(
        'todate',
        formatDate(today)
      )

      url.searchParams.set(
        'alertlevel',
        'red;orange;green'
      )

      const response = await fetchJson(
        url.toString(),
        {
          method: 'GET',
          headers: {
            Accept: 'application/geo+json, application/json',
          },
        },
        25000
      )

      if (
        !Array.isArray(response?.features) &&
        !Array.isArray(response?.data?.features)
      ) {
        throw new Error(
          'GDACS response does not contain a valid GeoJSON feature list.'
        )
      }

      const events = normalizeEvents(
        response,
        latitude,
        longitude
      )

      const saved = saveCache(key, events)

      return {
        data: saved.data,
        fetchedAt: saved.fetchedAt,
        stale: false,
        source: 'GDACS official API',
      }
    } catch (error) {
      console.error('GDACS fetch failed:', error)

      // Use the last successful copy if provider
      // connectivity is temporarily unavailable.
      if (cached) {
        return {
          data: cached.data,
          fetchedAt: cached.fetchedAt,
          stale: true,
          source: 'GDACS · Previous successful response',
        }
      }

      throw error
    }
  })
}

// ======================================================
// OPENSTREETMAP CLASSIFICATION
// ======================================================

function classifyFacility(
  tags: Record<string, string>
): string {
  const amenity = tags.amenity || ''
  const emergency = tags.emergency || ''
  const healthcare = tags.healthcare || ''

  if (
    amenity === 'hospital' ||
    healthcare === 'hospital'
  ) {
    return 'Hospital'
  }

  if (
    amenity === 'clinic' ||
    amenity === 'doctors' ||
    healthcare === 'clinic' ||
    healthcare === 'doctor'
  ) {
    return 'Clinic'
  }

  if (
    amenity === 'fire_station' ||
    emergency === 'fire_station'
  ) {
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
    tags.social_facility === 'shelter'
  ) {
    return 'Shelter'
  }

  if (emergency === 'assembly_point') {
    return 'Emergency Assembly Point'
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
// OPENSTREETMAP NORMALIZATION
// ======================================================

function normalizeOsmFacilities(
  response: any,
  centreLat: number,
  centreLon: number
): EmergencyFacility[] {
  if (!Array.isArray(response?.elements)) {
    throw new Error(
      'OpenStreetMap returned an invalid facility response.'
    )
  }

  const unique = new Map<string, EmergencyFacility>()

  for (const element of response.elements) {
    const tags = element?.tags || {}

    const name = stringValue(
      firstValue(
        tags.name,
        tags['name:en'],
        tags.official_name,
        tags.operator
      )
    )

    // Do not invent names for unnamed records.
    if (!name) continue

    const latitude = numberValue(
      element.lat ?? element.center?.lat
    )

    const longitude = numberValue(
      element.lon ?? element.center?.lon
    )

    if (latitude === null || longitude === null) {
      continue
    }

    const distance = haversineKm(
      centreLat,
      centreLon,
      latitude,
      longitude
    )

    if (distance > FACILITY_RADIUS_METRES / 1000) {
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

    const facility: EmergencyFacility = {
      id: `${element.type}-${element.id}`,

      name,

      type: classifyFacility(tags),

      latitude,
      longitude,

      distance,

      address: addressParts.length
        ? addressParts.join(', ')
        : 'Address not recorded in OpenStreetMap',

      phone: stringValue(
        firstValue(
          tags.phone,
          tags['contact:phone']
        )
      ),

      website: stringValue(
        firstValue(
          tags.website,
          tags['contact:website']
        )
      ),

      operator: stringValue(tags.operator),

      openingHours: stringValue(
        tags.opening_hours
      ),

      osmType: String(element.type),

      osmId: Number(element.id),
    }

    unique.set(facility.id, facility)
  }

  return Array.from(unique.values()).sort(
    (a, b) => a.distance - b.distance
  )
}

// ======================================================
// OVERPASS QUERY
// Smaller and less resource-intensive than the
// previous six-separate-query implementation.
// ======================================================

function createOverpassQuery(
  latitude: number,
  longitude: number
): string {
  const radius = FACILITY_RADIUS_METRES

  return `
[out:json][timeout:35];

(
  nwr(around:${radius},${latitude},${longitude})
    ["amenity"~"hospital|clinic|doctors|fire_station|police|pharmacy"];

  nwr(around:${radius},${latitude},${longitude})
    ["healthcare"~"hospital|clinic|doctor"];

  nwr(around:${radius},${latitude},${longitude})
    ["emergency"~"shelter|assembly_point|fire_station|rescue_station|rescue"];

  nwr(around:${radius},${latitude},${longitude})
    ["social_facility"="shelter"];
);

out center tags;
`
}

// ======================================================
// OPENSTREETMAP FETCH WITH FALLBACK
// Refreshes once every 6 hours by default.
// ======================================================

async function queryOverpass(
  latitude: number,
  longitude: number
): Promise<{
  data: EmergencyFacility[]
  endpoint: string
}> {
  const query = createOverpassQuery(
    latitude,
    longitude
  )

  let lastError: unknown = null

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      console.info(
        '[PREVENTA] Trying Overpass endpoint:',
        endpoint
      )

      const response = await fetchJson(
        endpoint,
        {
          method: 'POST',

          headers: {
            'Content-Type':
              'application/x-www-form-urlencoded;charset=UTF-8',

            Accept: 'application/json',
          },

          body: new URLSearchParams({
            data: query,
          }).toString(),
        },
        45000
      )

      const facilities = normalizeOsmFacilities(
        response,
        latitude,
        longitude
      )

      return {
        data: facilities,
        endpoint,
      }
    } catch (error) {
      lastError = error

      console.warn(
        '[PREVENTA] Overpass endpoint failed:',
        endpoint,
        error
      )

      // Try the next independent public endpoint.
      if (
        error instanceof PublicDataError &&
        error.status === 429
      ) {
        await delay(1000)
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error(
        'All available OpenStreetMap Overpass endpoints failed.'
      )
}

export async function getOsmFacilities(
  latitude: number,
  longitude: number,
  forceRefresh = false
): Promise<PublicDataResult<EmergencyFacility>> {
  validateCoordinates(latitude, longitude)

  const key = locationCacheKey(
    'osm-facilities',
    latitude,
    longitude
  )

  const cached = readCache<EmergencyFacility[]>(key)

  if (
    !forceRefresh &&
    cached &&
    isCacheFresh(cached, OSM_CACHE_MS)
  ) {
    return {
      data: cached.data,
      fetchedAt: cached.fetchedAt,
      stale: false,
      source: 'OpenStreetMap · Cached records',
    }
  }

  return singleFlight(key, async () => {
    try {
      const result = await queryOverpass(
        latitude,
        longitude
      )

      const saved = saveCache(
        key,
        result.data
      )

      return {
        data: saved.data,
        fetchedAt: saved.fetchedAt,
        stale: false,
        source: `OpenStreetMap / Overpass · ${result.endpoint}`,
      }
    } catch (error) {
      console.error(
        'All OpenStreetMap requests failed:',
        error
      )

      // Never discard the previous successful data
      // just because a public provider is rate-limited.
      if (cached) {
        return {
          data: cached.data,
          fetchedAt: cached.fetchedAt,
          stale: true,
          source: 'OpenStreetMap · Previous successful records',
        }
      }

      throw error
    }
  })
}
