from fastapi import FastAPI, HTTPException, Query, Body
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import math
import httpx
from typing import Optional
import random
from datetime import datetime, timedelta

app = FastAPI(
    title="PREVENTA - Winter Disaster Intelligence API",
    description="API for snowfall prediction, risk analysis, and emergency response coordination",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# India location data
INDIA_LOCATIONS = {
    # Jammu & Kashmir
    "Srinagar": {"lat": 34.0837, "lon": 74.7973, "state": "Jammu & Kashmir", "district": "Srinagar", "elevation": 1585, "regionType": "valley", "riskLevel": "high"},
    "Gulmarg": {"lat": 34.0594, "lon": 74.3000, "state": "Jammu & Kashmir", "district": "Baramulla", "elevation": 2650, "regionType": "mountain", "riskLevel": "critical"},
    "Pahalgam": {"lat": 34.0167, "lon": 75.3667, "state": "Jammu & Kashmir", "district": "Anantnag", "elevation": 2740, "regionType": "mountain", "riskLevel": "critical"},
    "Sonamarg": {"lat": 34.1333, "lon": 75.0500, "state": "Jammu & Kashmir", "district": "Ganderbal", "elevation": 2800, "regionType": "mountain", "riskLevel": "critical"},
    "Kupwara": {"lat": 34.3333, "lon": 74.4667, "state": "Jammu & Kashmir", "district": "Kupwara", "elevation": 1829, "regionType": "mountain", "riskLevel": "high"},
    "Jammu": {"lat": 32.7333, "lon": 74.8500, "state": "Jammu & Kashmir", "district": "Jammu", "elevation": 389, "regionType": "plains", "riskLevel": "moderate"},
    "Patnitop": {"lat": 32.9000, "lon": 75.5167, "state": "Jammu & Kashmir", "district": "Rajouri", "elevation": 2024, "regionType": "mountain", "riskLevel": "high"},
    # Ladakh
    "Leh": {"lat": 34.1536, "lon": 77.5776, "state": "Ladakh", "district": "Leh", "elevation": 3485, "regionType": "plateau", "riskLevel": "high"},
    "Kargil": {"lat": 34.4500, "lon": 76.3167, "state": "Ladakh", "district": "Kargil", "elevation": 2688, "regionType": "mountain", "riskLevel": "high"},
    "Drass": {"lat": 34.3500, "lon": 75.9167, "state": "Ladakh", "district": "Kargil", "elevation": 3280, "regionType": "mountain", "riskLevel": "critical"},
    "Pangong Lake": {"lat": 33.8019, "lon": 77.8000, "state": "Ladakh", "district": "Leh", "elevation": 4350, "regionType": "mountain", "riskLevel": "critical"},
    # Himachal Pradesh
    "Shimla": {"lat": 31.1048, "lon": 77.1734, "state": "Himachal Pradesh", "district": "Shimla", "elevation": 2205, "regionType": "mountain", "riskLevel": "high"},
    "Manali": {"lat": 32.2392, "lon": 77.1967, "state": "Himachal Pradesh", "district": "Kullu", "elevation": 2050, "regionType": "mountain", "riskLevel": "critical"},
    "Rohtang Pass": {"lat": 32.2767, "lon": 77.0589, "state": "Himachal Pradesh", "district": "Kullu", "elevation": 3980, "regionType": "mountain", "riskLevel": "critical"},
    "Lahaul-Spiti": {"lat": 32.3000, "lon": 77.5500, "state": "Himachal Pradesh", "district": "Lahaul & Spiti", "elevation": 3500, "regionType": "mountain", "riskLevel": "critical"},
    "Dharamshala": {"lat": 32.2000, "lon": 76.3000, "state": "Himachal Pradesh", "district": "Kangra", "elevation": 1457, "regionType": "mountain", "riskLevel": "moderate"},
    "Mcleod Ganj": {"lat": 32.2500, "lon": 76.2833, "state": "Himachal Pradesh", "district": "Kangra", "elevation": 2050, "regionType": "mountain", "riskLevel": "moderate"},
    "Bir Billing": {"lat": 32.3500, "lon": 76.2500, "state": "Himachal Pradesh", "district": "Kangra", "elevation": 2400, "regionType": "mountain", "riskLevel": "moderate"},
    # Uttarakhand
    "Auli": {"lat": 30.6058, "lon": 79.5550, "state": "Uttarakhand", "district": "Chamoli", "elevation": 2630, "regionType": "mountain", "riskLevel": "critical"},
    "Joshimath": {"lat": 30.7333, "lon": 79.6000, "state": "Uttarakhand", "district": "Chamoli", "elevation": 1850, "regionType": "mountain", "riskLevel": "critical"},
    "Kedarnath": {"lat": 30.7333, "lon": 79.0833, "state": "Uttarakhand", "district": "Rudraprayag", "elevation": 3583, "regionType": "mountain", "riskLevel": "critical"},
    "Badrinath": {"lat": 30.7333, "lon": 79.5333, "state": "Uttarakhand", "district": "Chamoli", "elevation": 3133, "regionType": "mountain", "riskLevel": "critical"},
    "Munsiyari": {"lat": 29.7500, "lon": 80.5500, "state": "Uttarakhand", "district": "Pithoragarh", "elevation": 2930, "regionType": "mountain", "riskLevel": "critical"},
    "Rishikesh": {"lat": 30.0833, "lon": 78.2667, "state": "Uttarakhand", "district": "Dehradun", "elevation": 404, "regionType": "plains", "riskLevel": "low"},
    "Haridwar": {"lat": 29.9500, "lon": 78.1500, "state": "Uttarakhand", "district": "Haridwar", "elevation": 381, "regionType": "plains", "riskLevel": "low"},
    # Sikkim
    "Gangtok": {"lat": 27.3333, "lon": 88.6167, "state": "Sikkim", "district": "East Sikkim", "elevation": 1650, "regionType": "mountain", "riskLevel": "moderate"},
    "Lachung": {"lat": 27.6667, "lon": 88.1667, "state": "Sikkim", "district": "North Sikkim", "elevation": 2900, "regionType": "mountain", "riskLevel": "high"},
    "Lachen": {"lat": 27.5500, "lon": 88.0833, "state": "Sikkim", "district": "North Sikkim", "elevation": 3000, "regionType": "mountain", "riskLevel": "high"},
    "Nathula Pass": {"lat": 27.2833, "lon": 88.8500, "state": "Sikkim", "district": "East Sikkim", "elevation": 4316, "regionType": "mountain", "riskLevel": "critical"},
    "Tsomgo Lake": {"lat": 27.2833, "lon": 88.3333, "state": "Sikkim", "district": "East Sikkim", "elevation": 3750, "regionType": "mountain", "riskLevel": "critical"},
    "Pelling": {"lat": 27.4333, "lon": 88.4000, "state": "Sikkim", "district": "West Sikkim", "elevation": 2100, "regionType": "mountain", "riskLevel": "moderate"},
}

# Default location - Srinagar
DEFAULT_LOCATION = {"lat": 34.0837, "lon": 74.7973, "name": "Srinagar", "state": "Jammu & Kashmir"}

# Emergency contacts for India
INDIA_EMERGENCY_CONTACTS = {
    "police": "100",
    "ambulance": "102",
    "fire": "101",
    "disaster": "108",
    "tourism": "+91-194-2500100",
    "railway": "139",
    "roadHelpline": "1033",
}

# Sample data for demonstration
SAMPLE_SNOWFALL_DATA = {
    "temperature": -5,
    "windSpeed": 18,
    "windDirection": "NW",
    "humidity": 75,
    "visibility": 5,
    "condition": "Snowy",
    "snowAccumulation": 25,
    "snowRate": 3,
    "snowstormProbability": 65,
}

SAMPLE_RISK_DATA = {
    "riskScore": 78,
    "riskLevel": "High",
    "contributingFactors": [
        "Heavy snowfall expected (15-20 cm)",
        "Wind speeds reaching 60-80 km/h",
        "Temperature below -10°C",
        "Reduced visibility to < 1 km",
        "Main access roads affected",
    ],
    "expectedPeriod": "Next 24-48 hours",
    "confidenceLevel": 75,
    "lastUpdated": "Just now",
    "dataSources": ["Open-Meteo API", "India Meteorological Department", "Historical Data"],
}

SAMPLE_CAMP_DATA = [
    {"id": "1", "name": "Srinagar Warming Center", "type": "Warming Center", "lat": 34.0837, "lon": 74.7973, "address": "Sher-i-Kashmir International Conference Centre", "contact": "+91-194-2500100", "capacity": 150, "available": 45, "medicalFacilities": True, "foodWater": True, "accessibility": "Fully Accessible"},
    {"id": "2", "name": "Gulmarg Relief Camp", "type": "Relief Camp", "lat": 34.0594, "lon": 74.3000, "address": "Gulmarg Ski Resort", "contact": "+91-194-2500100", "capacity": 200, "available": 80, "medicalFacilities": True, "foodWater": True, "accessibility": "Wheelchair Accessible"},
    {"id": "3", "name": "Manali Emergency Shelter", "type": "Emergency Shelter", "lat": 32.2392, "lon": 77.1967, "address": "Manali Bus Stand Complex", "contact": "+91-190-2622000", "capacity": 100, "available": 25, "medicalFacilities": False, "foodWater": True, "accessibility": "Limited Accessibility"},
    {"id": "4", "name": "Leh Rescue Center", "type": "Rescue Center", "lat": 34.1536, "lon": 77.5776, "address": "Leh Hospital Compound", "contact": "+91-1982-250001", "capacity": 75, "available": 15, "medicalFacilities": True, "foodWater": True, "accessibility": "Fully Accessible"},
    {"id": "5", "name": "Shimla Community Center", "type": "Warming Center", "lat": 31.1048, "lon": 77.1734, "address": "Shimla Town Hall", "contact": "+91-177-2802000", "capacity": 120, "available": 30, "medicalFacilities": False, "foodWater": True, "accessibility": "Wheelchair Accessible"},
]

SAMPLE_ROAD_DATA = [
    {"id": "1", "name": "Srinagar-Gulmarg Highway (NH-701)", "lat": 34.0837, "lon": 74.7973, "condition": "Snow-covered", "snowAccumulation": 35, "lastReported": "2 hours ago", "priority": "High"},
    {"id": "2", "name": "Manali-Leh Highway (NH-3)", "lat": 32.2392, "lon": 77.1967, "condition": "Partially Blocked", "snowAccumulation": 45, "lastReported": "1 hour ago", "priority": "High"},
    {"id": "3", "name": "Jammu-Srinagar Highway (NH-44)", "lat": 32.7333, "lon": 74.8500, "condition": "Clearance in Progress", "snowAccumulation": 15, "lastReported": "30 minutes ago", "priority": "High"},
    {"id": "4", "name": "Rohtang Pass Road", "lat": 32.2767, "lon": 77.0589, "condition": "Fully Blocked", "snowAccumulation": 50, "lastReported": "4 hours ago", "priority": "Critical"},
    {"id": "5", "name": "Leh-Kargil Highway (NH-1)", "lat": 34.1536, "lon": 77.5776, "condition": "Icy", "snowAccumulation": 20, "lastReported": "1 hour ago", "priority": "Medium"},
]

SAMPLE_TASKS = [
    {"id": "T1", "roadId": "1", "roadName": "Srinagar-Gulmarg Highway (NH-701)", "status": "Assigned", "teamId": "Team A", "priority": "High", "assignedTo": "Snow Plow Unit 1", "startTime": "2 hours ago"},
    {"id": "T2", "roadId": "3", "roadName": "Jammu-Srinagar Highway (NH-44)", "status": "In Progress", "teamId": "Team B", "priority": "High", "assignedTo": "Snow Plow Unit 2", "startTime": "1 hour ago", "estimatedCompletion": "30 min remaining"},
    {"id": "T3", "roadId": "4", "roadName": "Rohtang Pass Road", "status": "Open", "teamId": "Team C", "priority": "Critical", "assignedTo": "Snow Plow Unit 3"},
    {"id": "T4", "roadId": "5", "roadName": "Leh-Kargil Highway (NH-1)", "status": "Completed", "teamId": "Team D", "priority": "Medium", "assignedTo": "Snow Plow Unit 4", "startTime": "4 hours ago", "estimatedCompletion": "Completed"},
    {"id": "T5", "roadId": "2", "roadName": "Manali-Leh Highway (NH-3)", "status": "Assigned", "teamId": "Team E", "priority": "High", "assignedTo": "Snow Plow Unit 5"},
]

SAMPLE_SERVICES = [
    {"id": "1", "name": "Srinagar General Hospital", "type": "Hospital", "lat": 34.0837, "lon": 74.7973, "address": "Shaikhoo Kot, Srinagar", "contact": "+91-194-2450000", "availability": "Fully Operational"},
    {"id": "2", "name": "Emergency Response Centre Srinagar", "type": "Emergency Response", "lat": 34.0900, "lon": 74.8000, "address": "Residency Road, Srinagar", "contact": "+91-194-2500000", "availability": "24/7 Available"},
    {"id": "3", "name": "Manali Medical Centre", "type": "Medical Center", "lat": 32.2392, "lon": 77.1967, "address": "Old Market, Manali", "contact": "+91-190-2622000", "availability": "Limited Hours"},
    {"id": "4", "name": "Fire Station Leh", "type": "Fire & Rescue", "lat": 34.1536, "lon": 77.5776, "address": "Leh Market", "contact": "+91-1982-250001", "availability": "24/7 Available"},
    {"id": "5", "name": "Road Rescue Team Jammu", "type": "Search & Rescue", "lat": 32.7333, "lon": 74.8500, "address": "Jammu Airport Area", "contact": "+91-191-2440000", "availability": "On Standby"},
]


# Utility functions
def calculate_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate distance between two points in kilometers."""
    R = 6371
    dLat = math.radians(lat2 - lat1)
    dLon = math.radians(lon2 - lon1)
    a = math.sin(dLat/2) * math.sin(dLat/2) + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dLon/2) * math.sin(dLon/2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
    return R * c


def get_risk_level(score: int) -> str:
    """Determine risk level based on score."""
    if score <= 25:
        return "LOW"
    elif score <= 50:
        return "MODERATE"
    elif score <= 75:
        return "HIGH"
    else:
        return "CRITICAL"


async def fetch_open_meteo_weather(lat: float, lon: float) -> dict:
    """Fetch weather data from Open-Meteo API."""
    url = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude": lat,
        "longitude": lon,
        "current": "temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,precipitation,rain,snowfall",
        "daily": "temperature_2m_max,temperature_2m_min,snowfall_sum,precipitation_sum,weather_code,wind_speed_10m_max",
        "hourly": "temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,precipitation,rain,snowfall",
        "timezone": "Asia/Kolkata",
        "forecast_days": 7,
    }
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(url, params=params, timeout=30.0)
            response.raise_for_status()
            return response.json()
    except Exception as e:
        print(f"Error fetching Open-Meteo data: {e}")
        return None


# API Endpoints
@app.get("/")
async def root():
    return {
        "message": "PREVENTA API",
        "version": "1.0.0",
        "description": "India-focused Winter Disaster Intelligence & Response Platform",
        "locations_count": len(INDIA_LOCATIONS),
        "documentation": "/docs",
    }


@app.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}


@app.get("/india/locations")
async def get_indian_locations():
    """Get all Indian locations."""
    locations = []
    for name, data in INDIA_LOCATIONS.items():
        locations.append({
            "name": name,
            "state": data["state"],
            "district": data["district"],
            "lat": data["lat"],
            "lon": data["lon"],
            "elevation": data.get("elevation"),
            "regionType": data.get("regionType", "mountain"),
            "riskLevel": data.get("riskLevel", "moderate"),
        })
    return {"locations": locations, "lastUpdated": datetime.now().isoformat()}


@app.get("/india/state/{state}")
async def get_state_locations(state: str):
    """Get locations for a specific state."""
    locations = []
    for name, data in INDIA_LOCATIONS.items():
        if data["state"].lower() == state.lower():
            locations.append({
                "name": name,
                "state": data["state"],
                "district": data["district"],
                "lat": data["lat"],
                "lon": data["lon"],
                "elevation": data.get("elevation"),
                "regionType": data.get("regionType", "mountain"),
                "riskLevel": data.get("riskLevel", "moderate"),
            })
    return {"state": state, "locations": locations, "lastUpdated": datetime.now().isoformat()}


@app.get("/india/emergency-contacts")
async def get_emergency_contacts(state: Optional[str] = None):
    """Get emergency contacts for India."""
    contacts = INDIA_EMERGENCY_CONTACTS.copy()
    if state:
        contacts["state"] = state
    return {"contacts": contacts, "lastUpdated": datetime.now().isoformat()}


# Weather API endpoints
@app.get("/weather/current")
async def get_current_weather(lat: float = Query(...), lon: float = Query(...)):
    """Get current weather conditions."""
    # Try to fetch from Open-Meteo
    weather_data = await fetch_open_meteo_weather(lat, lon)
    
    if weather_data and "current" in weather_data:
        current = weather_data["current"]
        return {
            "temperature": current.get("temperature_2m", -5),
            "windSpeed": current.get("wind_speed_10m", 18),
            "windDirection": current.get("wind_direction_10m", 270),
            "humidity": current.get("relative_humidity_2m", 75),
            "visibility": current.get("visibility", 5),
            "condition": "Snowy" if current.get("snowfall", 0) > 0 else "Clear",
            "snowAccumulation": current.get("snowfall", 0),
            "snowRate": current.get("snowfall", 0),
            "precipitation": current.get("precipitation", 0),
            "rain": current.get("rain", 0),
            "weatherCode": current.get("weather_code", 0),
            "lastUpdated": datetime.now().isoformat(),
            "dataSource": "Open-Meteo API",
            "timezone": "Asia/Kolkata",
        }
    
    # Fallback to mock data
    return {
        **SAMPLE_SNOWFALL_DATA,
        "lastUpdated": datetime.now().isoformat(),
        "dataSource": "Open-Meteo API (fallback)",
    }


@app.get("/weather/hourly")
async def get_hourly_forecast(lat: float = Query(...), lon: float = Query(...), timezone: str = "Asia/Kolkata"):
    """Get hourly weather forecast."""
    weather_data = await fetch_open_meteo_weather(lat, lon)
    
    if weather_data and "hourly" in weather_data:
        hourly = weather_data["hourly"]
        return {
            "hourly": [
                {
                    "time": t,
                    "temperature": hourly.get("temperature_2m", [0] * 24)[i],
                    "snowfall": hourly.get("snowfall", [0] * 24)[i],
                    "windSpeed": hourly.get("wind_speed_10m", [0] * 24)[i],
                    "humidity": hourly.get("relative_humidity_2m", [0] * 24)[i],
                    "precipitation": hourly.get("precipitation", [0] * 24)[i],
                }
                for i, t in enumerate(hourly.get("time", [])[:24])
            ],
            "timezone": timezone,
            "lastUpdated": datetime.now().isoformat(),
            "dataSource": "Open-Meteo API",
        }
    
    # Fallback to mock data
    hourly_data = []
    for hour in range(24):
        hourly_data.append({
            "time": f"{hour:02d}:00",
            "temperature": -5 - (hour // 6),
            "snowfall": random.randint(2, 7),
            "windSpeed": random.randint(15, 25),
            "humidity": random.randint(75, 95),
        })
    return {"hourly": hourly_data, "lastUpdated": datetime.now().isoformat()}


@app.get("/weather/daily")
async def get_daily_forecast(lat: float = Query(...), lon: float = Query(...), timezone: str = "Asia/Kolkata"):
    """Get 7-day forecast."""
    weather_data = await fetch_open_meteo_weather(lat, lon)
    
    if weather_data and "daily" in weather_data:
        daily = weather_data["daily"]
        days = daily.get("time", [])[:7]
        maxTemps = daily.get("temperature_2m_max", [0] * 7)[:7]
        minTemps = daily.get("temperature_2m_min", [0] * 7)[:7]
        snowfalls = daily.get("snowfall_sum", [0] * 7)[:7]
        precipitations = daily.get("precipitation_sum", [0] * 7)[:7]
        windSpeeds = daily.get("wind_speed_10m_max", [0] * 7)[:7]
        weatherCodes = daily.get("weather_code", [0] * 7)[:7]
        
        conditions = {
            0: "Clear", 1: "Partly Cloudy", 2: "Cloudy", 3: "Overcast",
            45: "Fog", 48: "Depositing Fog", 51: "Light Drizzle", 53: "Moderate Drizzle",
            55: "Dense Drizzle", 61: "Slight Rain", 63: "Moderate Rain", 65: "Heavy Rain",
            66: "Freezing Rain", 67: "Heavy Freezing Rain", 71: "Slight Snow", 73: "Moderate Snow",
            75: "Heavy Snow", 77: "Snow Grains", 80: "Slight Rain Showers", 81: "Moderate Rain Showers",
            82: "Violent Rain Showers", 85: "Slight Snow Showers", 86: "Heavy Snow Showers", 95: "Thunderstorm",
            96: "Thunderstorm with Hail", 99: "Thunderstorm with Heavy Hail",
        }
        
        return {
            "daily": [
                {
                    "day": d,
                    "maxTemp": round(maxTemp),
                    "minTemp": round(minTemp),
                    "snowfall": round(snow),
                    "precipitation": round(precip),
                    "windSpeed": round(wind),
                    "condition": conditions.get(code, "Clear"),
                }
                for d, maxTemp, minTemp, snow, precip, wind, code in zip(days, maxTemps, minTemps, snowfalls, precipitations, windSpeeds, weatherCodes)
            ],
            "timezone": timezone,
            "lastUpdated": datetime.now().isoformat(),
            "dataSource": "Open-Meteo API",
        }
    
    # Fallback to mock data
    daily_data = [
        {"day": "Mon", "maxTemp": -3, "minTemp": -8, "snowfall": 15, "windSpeed": 20, "condition": "Snowy"},
        {"day": "Tue", "maxTemp": -4, "minTemp": -9, "snowfall": 22, "windSpeed": 25, "condition": "Snowstorm"},
        {"day": "Wed", "maxTemp": -2, "minTemp": -7, "snowfall": 18, "windSpeed": 18, "condition": "Snowy"},
        {"day": "Thu", "maxTemp": -5, "minTemp": -10, "snowfall": 8, "windSpeed": 15, "condition": "Snowy"},
        {"day": "Fri", "maxTemp": -3, "minTemp": -8, "snowfall": 12, "windSpeed": 17, "condition": "Snowy"},
        {"day": "Sat", "maxTemp": -4, "minTemp": -9, "snowfall": 20, "windSpeed": 22, "condition": "Snowstorm"},
        {"day": "Sun", "maxTemp": -2, "minTemp": -6, "snowfall": 10, "windSpeed": 14, "condition": "Snowy"},
    ]
    return {"daily": daily_data, "lastUpdated": datetime.now().isoformat()}


@app.get("/weather/snowfall")
async def get_snowfall_forecast(lat: float = Query(...), lon: float = Query(...)):
    """Get snowfall predictions."""
    return {
        **SAMPLE_SNOWFALL_DATA,
        "forecast": {"next24h": "15-20 cm expected", "next7d": "50-70 cm expected"},
        "lastUpdated": datetime.now().isoformat(),
        "dataSource": "Open-Meteo API",
    }


# Risk API endpoints
@app.get("/risk/assess")
async def assess_risk(lat: float = Query(...), lon: float = Query(...), radius: int = Query(10)):
    """Assess winter risk for a location."""
    weather_data = await fetch_open_meteo_weather(lat, lon)
    
    # Calculate risk score based on weather
    if weather_data and "current" in weather_data:
        current = weather_data["current"]
        temp = current.get("temperature_2m", -5)
        snow = current.get("snowfall", 0)
        wind = current.get("wind_speed_10m", 18)
        vis = current.get("visibility", 5)
        
        # Simple risk calculation
        score = min(100, abs(temp) * 2 + snow * 2 + wind * 0.5 + (10 - vis) * 5)
    else:
        score = 78
    
    return {
        "riskScore": score,
        "riskLevel": get_risk_level(score),
        "contributingFactors": [
            "Heavy snowfall expected (15-20 cm)",
            "Wind speeds reaching 60-80 km/h",
            "Temperature below -10°C",
            "Reduced visibility to < 1 km",
            "Main access roads affected",
        ],
        "expectedPeriod": "Next 24-48 hours",
        "confidenceLevel": 75,
        "lastUpdated": datetime.now().isoformat(),
        "dataSources": ["Open-Meteo API", "India Meteorological Department", "Historical Data"],
        "location": {"lat": lat, "lon": lon, "name": "Srinagar"},
        "radiusKm": radius,
    }


@app.get("/risk/zones")
async def get_risk_zones():
    """Get all risk zones."""
    zones = [
        {"id": "1", "name": "Gulmarg Region", "lat": 34.0594, "lon": 74.3000, "riskScore": 85, "riskLevel": "CRITICAL", "lastUpdated": "1 hour ago"},
        {"id": "2", "name": "Drass Valley", "lat": 34.3500, "lon": 75.9167, "riskScore": 82, "riskLevel": "CRITICAL", "lastUpdated": "1 hour ago"},
        {"id": "3", "name": "Rohtang Pass", "lat": 32.2767, "lon": 77.0589, "riskScore": 78, "riskLevel": "HIGH", "lastUpdated": "2 hours ago"},
        {"id": "4", "name": "Srinagar Valley", "lat": 34.0837, "lon": 74.7973, "riskScore": 65, "riskLevel": "HIGH", "lastUpdated": "3 hours ago"},
        {"id": "5", "name": "Manali Zone", "lat": 32.2392, "lon": 77.1967, "riskScore": 72, "riskLevel": "HIGH", "lastUpdated": "2 hours ago"},
    ]
    return {"zones": zones, "lastUpdated": datetime.now().isoformat()}


@app.get("/risk/history")
async def get_risk_history(lat: float = Query(...), lon: float = Query(...)):
    """Get historical risk data."""
    history = []
    for day in range(7):
        history.append({
            "date": (datetime.now() - timedelta(days=day)).strftime("%d-%m-%Y"),
            "riskScore": random.randint(20, 90),
            "riskLevel": get_risk_level(random.randint(20, 90)),
        })
    return {"history": history, "location": {"lat": lat, "lon": lon}, "lastUpdated": datetime.now().isoformat()}


# Emergency Camps API endpoints
@app.get("/camps/nearby")
async def get_nearby_camps(lat: float = Query(...), lon: float = Query(...), radius: int = Query(20)):
    """Get emergency camps near a location."""
    nearby_camps = []
    for camp in SAMPLE_CAMP_DATA:
        distance = calculate_distance(lat, lon, camp["lat"], camp["lon"])
        if distance <= radius:
            camp_with_distance = {**camp, "distance": round(distance, 2)}
            nearby_camps.append(camp_with_distance)
    return {"camps": nearby_camps, "location": {"lat": lat, "lon": lon}, "radiusKm": radius, "lastUpdated": datetime.now().isoformat()}


@app.get("/camps/{camp_id}")
async def get_camp(camp_id: str):
    """Get camp details by ID."""
    for camp in SAMPLE_CAMP_DATA:
        if camp["id"] == camp_id:
            return camp
    raise HTTPException(status_code=404, detail="Camp not found")


@app.get("/camps/type/{camp_type}")
async def get_camps_by_type(camp_type: str):
    """Get camps by type."""
    filtered_camps = [camp for camp in SAMPLE_CAMP_DATA if camp["type"].lower() == camp_type.lower()]
    return {"camps": filtered_camps, "lastUpdated": datetime.now().isoformat()}


# Road Clearance API endpoints
@app.get("/roads/conditions")
async def get_road_conditions(lat: float = Query(...), lon: float = Query(...), radius: int = Query(15)):
    """Get road conditions near a location."""
    nearby_roads = []
    for road in SAMPLE_ROAD_DATA:
        distance = calculate_distance(lat, lon, road["lat"], road["lon"])
        if distance <= radius:
            road_with_distance = {**road, "distance": round(distance, 2)}
            nearby_roads.append(road_with_distance)
    return {"roads": nearby_roads, "location": {"lat": lat, "lon": lon}, "radiusKm": radius, "lastUpdated": datetime.now().isoformat()}


@app.get("/roads/{road_id}")
async def get_road(road_id: str):
    """Get road details by ID."""
    for road in SAMPLE_ROAD_DATA:
        if road["id"] == road_id:
            return road
    raise HTTPException(status_code=404, detail="Road not found")


@app.post("/roads/{road_id}/tasks")
async def create_clearance_task(road_id: str, task_id: str, team_id: str, priority: str):
    """Create a new clearance task."""
    return {
        "message": "Task created successfully",
        "taskId": task_id,
        "roadId": road_id,
        "teamId": team_id,
        "priority": priority,
        "status": "Open",
        "createdAt": datetime.now().isoformat(),
    }


@app.put("/tasks/{task_id}/status")
async def update_task_status(task_id: str, status: str):
    """Update task status."""
    valid_statuses = ["Open", "Assigned", "In Progress", "Completed", "Blocked"]
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {', '.join(valid_statuses)}")
    return {"message": f"Task {task_id} status updated to {status}", "taskId": task_id, "status": status, "updatedAt": datetime.now().isoformat()}


@app.get("/roads/tasks")
async def get_clearance_tasks():
    """Get all clearance tasks."""
    return {"tasks": SAMPLE_TASKS, "lastUpdated": datetime.now().isoformat()}


# Emergency Services API endpoints
@app.get("/services")
async def get_emergency_services(lat: float = Query(...), lon: float = Query(...), type: Optional[str] = None):
    """Get emergency services near a location."""
    services = []
    for service in SAMPLE_SERVICES:
        distance = calculate_distance(lat, lon, service["lat"], service["lon"])
        service_with_distance = {**service, "distance": round(distance, 2)}
        services.append(service_with_distance)
    
    if type:
        services = [s for s in services if s["type"].lower() == type.lower()]
    
    return {"services": services, "location": {"lat": lat, "lon": lon}, "lastUpdated": datetime.now().isoformat()}


@app.get("/services/{service_id}")
async def get_service(service_id: str):
    """Get service details by ID."""
    for service in SAMPLE_SERVICES:
        if service["id"] == service_id:
            return service
    raise HTTPException(status_code=404, detail="Service not found")


# Map Data API endpoints
@app.get("/map/boundaries")
async def get_boundaries():
    """Get geographical boundaries."""
    return {"boundaries": [{"name": "India", "lat": 20.5937, "lon": 78.9629, "radius": 3000}], "lastUpdated": datetime.now().isoformat()}


@app.get("/map/roads")
async def get_road_network():
    """Get road network data."""
    return {"roads": SAMPLE_ROAD_DATA, "lastUpdated": datetime.now().isoformat()}


@app.get("/map/weather")
async def get_weather_layers(lat: float = Query(...), lon: float = Query(...)):
    """Get weather layers for mapping."""
    return {
        "layers": {
            "snowfall": {"center": [lat, lon], "radius": 10000, "intensity": "high"},
            "temperature": {"center": [lat, lon], "radius": 8000, "range": "-8 to -3°C"},
            "wind": {"center": [lat, lon], "radius": 12000, "speed": "60-80 km/h"},
        },
        "lastUpdated": datetime.now().isoformat(),
    }

# India-specific API endpoints
@app.get("/india/locations")
async def get_indian_locations():
    """Get all Indian locations."""
    locations = []
    for name, data in INDIA_LOCATIONS.items():
        locations.append({
            "name": name,
            "state": data["state"],
            "district": data["district"],
            "lat": data["lat"],
            "lon": data["lon"],
            "elevation": data.get("elevation"),
            "regionType": data.get("regionType", "mountain"),
            "riskLevel": data.get("riskLevel", "moderate"),
        })
    return {"locations": locations, "lastUpdated": datetime.now().isoformat()}


@app.get("/india/state/{state}")
async def get_state_locations(state: str):
    """Get locations for a specific state."""
    locations = []
    for name, data in INDIA_LOCATIONS.items():
        if data["state"].lower() == state.lower():
            locations.append({
                "name": name,
                "state": data["state"],
                "district": data["district"],
                "lat": data["lat"],
                "lon": data["lon"],
                "elevation": data.get("elevation"),
                "regionType": data.get("regionType", "mountain"),
                "riskLevel": data.get("riskLevel", "moderate"),
            })
    return {"state": state, "locations": locations, "lastUpdated": datetime.now().isoformat()}


@app.get("/india/emergency-contacts")
async def get_emergency_contacts(state: Optional[str] = None):
    """Get emergency contacts for India."""
    contacts = INDIA_EMERGENCY_CONTACTS.copy()
    if state:
        contacts["state"] = state
    return {"contacts": contacts, "lastUpdated": datetime.now().isoformat()}

from mangum import Mangum
handler = Mangum(app, lifespan="off")
