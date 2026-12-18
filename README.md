# PREVENTA - Winter Disaster Intelligence & Response Platform

AI-Powered Winter Disaster Prediction, Risk Analysis, and Emergency Coordination Platform for the AWS Winter Hackathon.

## Overview

PREVENTA is a full-stack web application for monitoring and responding to winter-related emergencies including:

- Snowfall prediction and accumulation tracking
- Winter risk analysis and zone classification
- Emergency camp and shelter discovery
- Road clearance operations management
- Interactive weather and risk maps
- Emergency services directory

## Architecture

### Frontend (Client)
- React 18 + TypeScript
- Vite (build tool)
- Tailwind CSS
- Recharts (data visualization)
- Leaflet (interactive maps)
- React Router (navigation)

### Backend (API)
- FastAPI (Python web framework)
- Python 3.11+
- Pydantic 2.x (data validation)
- Uvicorn (ASGI server)

## Quick Start

### Prerequisites
- Node.js 18+ and npm
- Python 3.11+ and pip
- git

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd preventa
```

2. **Setup Backend**
```bash
cd src
pip install -r requirements.txt
python3 -m uvicorn app:app --reload
```

3. **Setup Frontend** (in a new terminal)
```bash
cd client
npm install
npm run dev
```

4. **Access the application**
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

## Project Structure

```
preventa/
├── client/              # React frontend
│   ├── src/
│   │   ├── components/  # Reusable React components
│   │   │   ├── KpiCard.tsx
│   │   │   ├── RiskBadge.tsx
│   │   │   ├── WeatherCard.tsx
│   │   │   └── LocationSelector.tsx
│   │   ├── pages/       # Page components
│   │   │   ├── Dashboard.tsx
│   │   │   ├── RiskAnalysis.tsx
│   │   │   ├── SnowfallPrediction.tsx
│   │   │   ├── EmergencyCamps.tsx
│   │   │   ├── RoadClearance.tsx
│   │   │   ├── WeatherMap.tsx
│   │   │   └── EmergencyServices.tsx
│   │   ├── services/    # API integration
│   │   │   └── api.ts
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
├── src/                 # Python backend
│   ├── app.py           # FastAPI application
│   ├── requirements.txt
│   └── Dockerfile
└── README.md
```

## Features

### 1. AI Winter Risk Analysis
- Real-time risk scoring (0-100)
- Risk classification: Low/Moderate/High/Critical
- Contributing factor analysis
- Confidence level indicators

### 2. Snowfall Prediction
- Current conditions dashboard
- 24-hour snowfall forecast
- 7-day detailed forecast
- Snowstorm probability
- Accumulation trends

### 3. Emergency Camps
- Nearby shelter discovery
- Filter by camp type
- Capacity tracking
- Medical facilities info
- Accessibility indicators

### 4. Road Clearance
- Real-time road conditions
- Blockage reports
- Clearance task management
- Team assignments
- Progress tracking

### 5. Interactive Maps
- Leaflet-based maps
- Layer toggles (snowfall, temperature, wind, etc.)
- Route visualization
- Zone highlighting

### 6. Emergency Services
- Hospitals directory
- Emergency response centers
- Police, fire, rescue services
- Contact information
- Availability status

## API Endpoints

### Weather
- `GET /weather/current` - Current conditions
- `GET /weather/snowfall` - Snowfall predictions
- `GET /weather/hourly` - Hourly forecast
- `GET /weather/daily` - 7-day forecast

### Risk
- `GET /risk/assess?lat={lat}&lon={lon}&radius={km}` - Risk assessment
- `GET /risk/zones` - Get all risk zones
- `GET /risk/history?lat={lat}&lon={lon}` - Historical risk data

### Camps
- `GET /camps/nearby?lat={lat}&lon={lon}&radius={km}` - Nearby camps
- `GET /camps/{camp_id}` - Camp details
- `GET /camps/type/{type}` - Filter by type

### Roads
- `GET /roads/conditions?lat={lat}&lon={lon}&radius={km}` - Road conditions
- `GET /roads/{road_id}` - Road details
- `POST /roads/{road_id}/tasks` - Create clearance task
- `PUT /tasks/{task_id}/status` - Update task status
- `GET /roads/tasks` - Get all tasks

### Services
- `GET /services?lat={lat}&lon={lon}&type={type}` - Emergency services
- `GET /services/{service_id}` - Service details

## AWS Integration (Future)

The platform is designed for AWS deployment with:
- Amazon S3 - Weather snapshots and data storage
- AWS Lambda - Serverless processing
- Amazon EventBridge - Scheduled updates
- Amazon DynamoDB - Data persistence
- Amazon API Gateway - API exposure
- Amazon CloudWatch - Monitoring

## Demo Mode

The current implementation uses demo data for all endpoints. Replace with actual API integrations:

- **Open-Meteo API** - Weather data
- **OpenStreetMap** - Map data
- **Real emergency data sources** - For production

## Security Notes

⚠️ **For development only.** Do not expose production credentials.

- Backend uses environment variables for sensitive data
- Frontend uses proxy configuration for API routing
- CORS is enabled for development

## License

MIT License - AWS Winter Hackathon 2024

## Contributing

1. Create a feature branch
2. Make your changes
3. Test thoroughly
4. Submit a pull request
