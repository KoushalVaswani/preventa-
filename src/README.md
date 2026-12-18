# PREVENTA - Backend API

AI-Powered Winter Disaster Intelligence & Response Platform API

## Installation

```bash
pip install -r requirements.txt
```

## Run Development Server

```bash
python3 -m uvicorn app:app --reload
```

Or with custom host/port:

```bash
python3 -m uvicorn app:app --host 0.0.0.0 --port 8000
```

## API Documentation

Once the server is running, visit:

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Docker

```bash
docker build -t preventa-api .
docker run -p 8000:8000 preventa-api
```

## Technologies

- FastAPI
- Python 3.11+
- Uvicorn
- Pydantic 2.x

## Endpoints

- `/health` - Health check
- `/weather/current` - Current weather conditions
- `/weather/snowfall` - Snowfall predictions
- `/weather/hourly` - Hourly forecast
- `/weather/daily` - 7-day forecast
- `/risk/assess` - Risk assessment
- `/risk/zones` - Get risk zones
- `/camps/nearby` - Find emergency camps
- `/roads/conditions` - Road conditions
- `/services` - Emergency services directory
