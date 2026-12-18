// India-specific data structures and functions
import { Location } from './locations'

// Emergency contact numbers for India
export const INDIA_EMERGENCY_NUMBERS = {
  police: '100',
  ambulance: '102',
  fire: '101',
  disaster: '108',
  tourism: '+91-194-2500100',
  railway: '139',
  electricity: '1912',
  road Helpline: '1033',
  national Helpline: '181',
}

// State-wise emergency contacts (additional)
export const STATE_EMERGENCY_CONTACTS: Record<string, string[]> = {
  'Jammu & Kashmir': ['100', '102', '101', '108', '+91-194-2500100'],
  'Ladakh': ['100', '102', '101', '108', '+91-1982-250001'],
  'Himachal Pradesh': ['100', '102', '101', '108', '+91-177-2802000'],
  'Uttarakhand': ['100', '102', '101', '108', '+91-135-250000'],
  'Sikkim': ['100', '102', '101', '108', '+91-3592-250000'],
}

// Road condition states for Himalayan roads
export const ROAD_CONDITIONS = {
  CLEAR: 'Clear',
  SNOW_COVERED: 'Snow-covered',
  ICY: 'Icy',
  PARTIALLY_BLOCKED: 'Partially Blocked',
  FULLY_BLOCKED: 'Fully Blocked',
  CLEARANCE_IN_PROGRESS: 'Clearance in Progress',
}

// Risk level classifications
export const RISK_LEVELS = {
  LOW: { min: 0, max: 25, label: 'LOW', color: '#4caf50' },
  MODERATE: { min: 26, max: 50, label: 'MODERATE', color: '#ffc107' },
  HIGH: { min: 51, max: 75, label: 'HIGH', color: '#ff9800' },
  CRITICAL: { min: 76, max: 100, label: 'CRITICAL', color: '#f44336' },
}

// Winter season months in India
export const WINTER_MONTHS = [10, 11, 12, 1, 2, 3] // October to March

// Festival periods with higher traffic
export const FESTIVAL_PERIODS = [
  { name: 'Winter Olympics', start: '10-01', end: '04-30' },
  { name: 'Chadar Trek Season', start: '01-15', end: '02-28' },
  { name: 'Shikara Season', start: '11-01', end: '02-28' },
  { name: ' Ski Season', start: '12-15', end: '02-28' },
]

// High-risk locations in India (priority alerts)
export const HIGH_RISK_LOCATIONS: string[] = [
  'Gulmarg',
  'Pahalgam',
  'Sonamarg',
  'Rohtang Pass',
  'Drass',
  'Kargil',
  'Auli',
  'Joshimath',
  'Kedarnath',
  'Badrinath',
  'Munsiyari',
]

// Export functions
export const getEmergencyContacts = (state: string): Record<string, string> => {
  const defaultContacts = INDIA_EMERGENCY_NUMBERS
  const stateContacts = STATE_EMERGENCY_CONTACTS[state] || []
  
  return {
    ...defaultContacts,
    stateContacts: stateContacts,
  }
}

export const isWinterSeason = (month: number): boolean => {
  return WINTER_MONTHS.includes(month)
}

export const isHighRiskLocation = (locationName: string): boolean => {
  return HIGH_RISK_LOCATIONS.some(loc => locationName.toLowerCase() === loc.toLowerCase())
}

export const getRiskColor = (score: number): string => {
  if (score <= 25) return '#4caf50'
  if (score <= 50) return '#ffc107'
  if (score <= 75) return '#ff9800'
  return '#f44336'
}

export const getRiskLevel = (score: number): string => {
  if (score <= 25) return 'LOW'
  if (score <= 50) return 'MODERATE'
  if (score <= 75) return 'HIGH'
  return 'CRITICAL'
}
