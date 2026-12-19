import React, { useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { useLocation } from '../contexts/LocationContext'

type WeatherLayer = {
  name: string
  label: string
  description: string
  color: string
  swatch: string
}

type WeatherMetric = {
  label: string
  value: string
}

type MetricSection = {
  title: string
  eyebrow: string
  data: WeatherMetric[]
}

const WEATHER_LAYERS: WeatherLayer[] = [
  {
    name: 'snowfall',
    label: 'Snowfall intensity',
    description: 'Snow accumulation zone',
    color: '#43D6C1',
    swatch: 'teal',
  },
  {
    name: 'temperature',
    label: 'Temperature',
    description: 'Cold and freezing zone',
    color: '#FF858D',
    swatch: 'coral',
  },
  {
    name: 'wind',
    label: 'Wind speed',
    description: 'High-wind zone',
    color: '#F0C36D',
    swatch: 'amber',
  },
  {
    name: 'storm',
    label: 'Snowstorm risk',
    description: 'Potential storm impact zone',
    color: '#E66B78',
    swatch: 'red',
  },
  {
    name: 'freezing',
    label: 'Freezing conditions',
    description: 'Potential icing zone',
    color: '#79B8FF',
    swatch: 'blue',
  },
]

// These values are retained from the supplied component. They are display
// placeholders and are not fetched from a live weather provider.
const WEATHER_SECTIONS: MetricSection[] = [
  {
    title: 'Scenario conditions',
    eyebrow: 'CONDITIONS',
    data: [
      { label: 'Temperature', value: '-5°C' },
      { label: 'Wind speed', value: '18 km/h NW' },
      { label: 'Humidity', value: '75%' },
      { label: 'Visibility', value: '5 km' },
      { label: 'Snow accumulation', value: '25 cm' },
    ],
  },
  {
    title: 'Forecast highlights',
    eyebrow: 'NEXT 24 HOURS',
    data: [
      { label: 'Next 24h snowfall', value: '15–20 cm' },
      { label: 'Peak snowfall', value: '08:00–16:00' },
      { label: 'Wind gusts', value: '80 km/h' },
      { label: 'Low visibility', value: 'Expected' },
      { label: 'Snowstorm risk', value: '65%' },
    ],
  },
  {
    title: 'Temperature outlook',
    eyebrow: 'TEMPERATURE',
    data: [
      { label: 'High today', value: '-3°C' },
      { label: 'Low tonight', value: '-8°C' },
      { label: 'Wind chill', value: '-15°C' },
      { label: 'Freezing rain', value: '20% chance' },
      { label: 'Thaw expected', value: 'Not in 7 days' },
    ],
  },
]

const WeatherMap: React.FC = () => {
  const { location } = useLocation()
  const [activeLayers, setActiveLayers] = useState<string[]>(['snowfall', 'temperature'])

  const toggleLayer = (layerName: string) => {
    setActiveLayers((previous) =>
      previous.includes(layerName)
        ? previous.filter((layer) => layer !== layerName)
        : [...previous, layerName],
    )
  }

  const mapCenter: [number, number] = [location.lat, location.lon]

  return (
    <div className="preventa-weather-map">
      <style>{`
        .preventa-weather-map {
          --wm-bg: #071321;
          --wm-panel: #102337;
          --wm-panel-raised: #14263A;
          --wm-panel-hover: #1C344B;
          --wm-border: #30475D;
          --wm-text: #F0F6FF;
          --wm-secondary: #B7C6D7;
          --wm-muted: #91A5BA;
          --wm-teal: #43D6C1;
          color: var(--wm-text);
          display: flex;
          flex-direction: column;
          gap: 22px;
          min-width: 0;
        }
        .preventa-weather-map * { box-sizing: border-box; }
        .preventa-weather-map .wm-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 18px;
          flex-wrap: wrap;
        }
        .preventa-weather-map .wm-eyebrow {
          color: var(--wm-teal);
          font-size: 11px;
          font-weight: 800;
          letter-spacing: .14em;
          text-transform: uppercase;
          margin: 0 0 8px;
        }
        .preventa-weather-map .wm-title {
          color: var(--wm-text);
          font-size: clamp(25px, 3vw, 32px);
          line-height: 1.15;
          font-weight: 800;
          letter-spacing: -.035em;
          margin: 0;
        }
        .preventa-weather-map .wm-subtitle {
          color: var(--wm-secondary);
          font-size: 14px;
          line-height: 1.6;
          margin: 9px 0 0;
        }
        .preventa-weather-map .wm-location-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 9px 13px;
          border: 1px solid rgba(67,214,193,.32);
          border-radius: 999px;
          background: rgba(67,214,193,.08);
          color: #B8F5EB;
          font-size: 12px;
          font-weight: 700;
          white-space: nowrap;
        }
        .preventa-weather-map .wm-location-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--wm-teal);
          box-shadow: 0 0 0 4px rgba(67,214,193,.12);
        }
        .preventa-weather-map .wm-panel {
          background: linear-gradient(145deg, rgba(20,38,58,.98), rgba(12,29,46,.98));
          border: 1px solid rgba(86,119,148,.32);
          border-radius: 18px;
          padding: 20px;
          box-shadow: 0 14px 34px rgba(0,0,0,.16);
          min-width: 0;
        }
        .preventa-weather-map .wm-panel-heading {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 14px;
          margin-bottom: 16px;
        }
        .preventa-weather-map .wm-panel-title {
          color: var(--wm-text);
          font-size: 17px;
          line-height: 1.3;
          font-weight: 750;
          margin: 0;
        }
        .preventa-weather-map .wm-panel-description {
          color: var(--wm-muted);
          font-size: 12px;
          margin: 5px 0 0;
          line-height: 1.5;
        }
        .preventa-weather-map .wm-sample-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;
          padding: 6px 9px;
          color: #F5D99C;
          border: 1px solid rgba(240,195,109,.3);
          border-radius: 999px;
          background: rgba(240,195,109,.08);
          font-size: 10px;
          line-height: 1.2;
          font-weight: 800;
          letter-spacing: .07em;
          text-transform: uppercase;
        }
        .preventa-weather-map .wm-sample-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #F0C36D;
        }
        .preventa-weather-map .wm-layer-grid {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 10px;
        }
        .preventa-weather-map .wm-layer-button {
          appearance: none;
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
          min-height: 58px;
          padding: 11px 12px;
          border: 1px solid var(--wm-border);
          border-radius: 12px;
          background: rgba(7,19,33,.48);
          color: var(--wm-secondary);
          text-align: left;
          cursor: pointer;
          transition: border-color .18s ease, background .18s ease, transform .18s ease;
        }
        .preventa-weather-map .wm-layer-button:hover {
          background: var(--wm-panel-hover);
          border-color: rgba(67,214,193,.45);
          transform: translateY(-1px);
        }
        .preventa-weather-map .wm-layer-button.is-active {
          color: var(--wm-text);
          border-color: rgba(67,214,193,.62);
          background: rgba(67,214,193,.09);
          box-shadow: inset 0 0 0 1px rgba(67,214,193,.08);
        }
        .preventa-weather-map .wm-layer-swatch {
          width: 11px;
          height: 11px;
          flex: 0 0 11px;
          border-radius: 50%;
          box-shadow: 0 0 0 4px rgba(255,255,255,.045);
        }
        .preventa-weather-map .wm-layer-label {
          overflow: hidden;
          font-size: 12px;
          font-weight: 700;
          line-height: 1.35;
          text-overflow: ellipsis;
        }
        .preventa-weather-map .wm-layer-state {
          display: block;
          color: var(--wm-muted);
          font-size: 10px;
          font-weight: 500;
          margin-top: 3px;
        }
        .preventa-weather-map .wm-map-shell {
          position: relative;
          height: 600px;
          overflow: hidden;
          border: 1px solid rgba(86,119,148,.38);
          border-radius: 14px;
          isolation: isolate;
          background: #DCE7EC;
        }
        .preventa-weather-map .wm-map-shell .leaflet-container {
          width: 100%;
          height: 100%;
          background: #DCE7EC;
          font-family: inherit;
          z-index: 1;
        }
        .preventa-weather-map .wm-map-shell .leaflet-control-attribution {
          font-size: 10px;
        }
        .preventa-weather-map .wm-map-shell .leaflet-popup-content-wrapper,
        .preventa-weather-map .wm-map-shell .leaflet-popup-tip {
          background: #102337;
          color: #F0F6FF;
          border: 1px solid #38536C;
          box-shadow: 0 10px 28px rgba(0,0,0,.3);
        }
        .preventa-weather-map .wm-map-shell .leaflet-popup-content-wrapper { border-radius: 11px; }
        .preventa-weather-map .wm-map-shell .leaflet-popup-content { margin: 12px 14px; }
        .preventa-weather-map .wm-map-shell .leaflet-popup-close-button { color: #B7C6D7; }
        .preventa-weather-map .wm-map-shell .leaflet-popup-close-button:hover { color: #43D6C1; }
        .preventa-weather-map .wm-popup-title {
          color: #F0F6FF;
          font-size: 13px;
          font-weight: 800;
          margin: 0 0 7px;
        }
        .preventa-weather-map .wm-popup-line {
          color: #B7C6D7;
          font-size: 11px;
          line-height: 1.6;
          margin: 0;
        }
        .preventa-weather-map .wm-popup-emphasis { color: #43D6C1; font-weight: 700; }
        .preventa-weather-map .wm-map-legend {
          position: absolute;
          z-index: 500;
          left: 16px;
          bottom: 16px;
          width: min(235px, calc(100% - 32px));
          padding: 14px;
          border: 1px solid rgba(86,119,148,.48);
          border-radius: 13px;
          background: rgba(7,19,33,.92);
          box-shadow: 0 10px 26px rgba(0,0,0,.28);
          backdrop-filter: blur(12px);
          pointer-events: none;
        }
        .preventa-weather-map .wm-legend-title {
          color: var(--wm-text);
          font-size: 12px;
          font-weight: 800;
          margin: 0 0 10px;
        }
        .preventa-weather-map .wm-legend-list { display: grid; gap: 8px; }
        .preventa-weather-map .wm-legend-item {
          display: flex;
          align-items: center;
          gap: 9px;
          color: var(--wm-secondary);
          font-size: 11px;
          line-height: 1.3;
        }
        .preventa-weather-map .wm-legend-item.is-muted { opacity: .38; }
        .preventa-weather-map .wm-legend-swatch {
          width: 9px;
          height: 9px;
          flex: 0 0 9px;
          border-radius: 50%;
        }
        .preventa-weather-map .wm-map-note {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          color: var(--wm-muted);
          font-size: 11px;
          line-height: 1.55;
          margin: 12px 2px 0;
        }
        .preventa-weather-map .wm-map-note strong { color: var(--wm-secondary); }
        .preventa-weather-map .wm-metrics-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
        }
        .preventa-weather-map .wm-metric-card {
          background: linear-gradient(155deg, rgba(20,38,58,.98), rgba(12,29,46,.98));
          border: 1px solid rgba(86,119,148,.32);
          border-radius: 17px;
          padding: 19px;
          min-width: 0;
        }
        .preventa-weather-map .wm-metric-card-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          margin-bottom: 14px;
        }
        .preventa-weather-map .wm-metric-card-title {
          color: var(--wm-text);
          font-size: 15px;
          font-weight: 750;
          margin: 0;
        }
        .preventa-weather-map .wm-metric-card-eyebrow {
          color: var(--wm-muted);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: .1em;
        }
        .preventa-weather-map .wm-metric-list { display: grid; gap: 8px; }
        .preventa-weather-map .wm-metric-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          min-height: 39px;
          padding: 9px 10px;
          background: rgba(7,19,33,.48);
          border: 1px solid rgba(48,71,93,.45);
          border-radius: 9px;
        }
        .preventa-weather-map .wm-metric-label {
          color: var(--wm-muted);
          font-size: 11px;
          line-height: 1.35;
        }
        .preventa-weather-map .wm-metric-value {
          color: var(--wm-text);
          font-size: 11px;
          font-weight: 750;
          text-align: right;
          line-height: 1.35;
        }
        @media (max-width: 1100px) {
          .preventa-weather-map .wm-layer-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
          .preventa-weather-map .wm-metrics-grid { grid-template-columns: 1fr 1fr; }
        }
        @media (max-width: 700px) {
          .preventa-weather-map .wm-panel { padding: 15px; }
          .preventa-weather-map .wm-layer-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .preventa-weather-map .wm-metrics-grid { grid-template-columns: 1fr; }
          .preventa-weather-map .wm-map-shell { height: 520px; }
          .preventa-weather-map .wm-map-legend { left: 10px; bottom: 10px; padding: 11px; }
          .preventa-weather-map .wm-sample-badge { font-size: 9px; }
        }
        @media (max-width: 390px) {
          .preventa-weather-map .wm-layer-grid { grid-template-columns: 1fr; }
          .preventa-weather-map .wm-panel-heading { flex-direction: column; }
        }
      `}</style>

      <header className="wm-header">
        <div>
          <p className="wm-eyebrow">PREVENTA / GEOSPATIAL INTELLIGENCE</p>
          <h1 className="wm-title">Weather Intelligence Map</h1>
          <p className="wm-subtitle">
            Explore winter-weather scenario layers around {location.name}, {location.state}.
          </p>
        </div>
        <div className="wm-location-pill">
          <span className="wm-location-dot" />
          <span>{location.name}, {location.state}</span>
        </div>
      </header>

      <section className="wm-panel" aria-labelledby="weather-layer-heading">
        <div className="wm-panel-heading">
          <div>
            <h2 className="wm-panel-title" id="weather-layer-heading">Weather layers</h2>
            <p className="wm-panel-description">Select the conditions you want to display on the map.</p>
          </div>
          <span className="wm-sample-badge"><span className="wm-sample-dot" /> Scenario layers</span>
        </div>

        <div className="wm-layer-grid">
          {WEATHER_LAYERS.map((layer) => {
            const isActive = activeLayers.includes(layer.name)
            return (
              <button
                key={layer.name}
                type="button"
                aria-pressed={isActive}
                onClick={() => toggleLayer(layer.name)}
                className={`wm-layer-button${isActive ? ' is-active' : ''}`}
                title={layer.description}
              >
                <span
                  className="wm-layer-swatch"
                  style={{ backgroundColor: layer.color, opacity: isActive ? 1 : 0.65 }}
                />
                <span className="wm-layer-label">
                  {layer.label}
                  <span className="wm-layer-state">{isActive ? 'Visible on map' : 'Hidden on map'}</span>
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="wm-panel" aria-labelledby="weather-map-heading">
        <div className="wm-panel-heading">
          <div>
            <h2 className="wm-panel-title" id="weather-map-heading">Interactive weather map</h2>
            <p className="wm-panel-description">Map centered on your selected PREVENTA location.</p>
          </div>
          <span className="wm-sample-badge"><span className="wm-sample-dot" /> Illustrative data</span>
        </div>

        <div className="wm-map-shell">
          <MapContainer
            key={`${location.lat}-${location.lon}`}
            center={mapCenter}
            zoom={10}
            scrollWheelZoom
            zoomControl={false}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {activeLayers.includes('temperature') && (
              <Circle
                center={mapCenter}
                radius={8000}
                pathOptions={{ color: '#FF858D', fillColor: '#FF858D', fillOpacity: 0.19, weight: 2 }}
              >
                <Popup>
                  <div>
                    <p className="wm-popup-title">Temperature zone</p>
                    <p className="wm-popup-line">Illustrative range: <span className="wm-popup-emphasis">-8°C to -3°C</span></p>
                    <p className="wm-popup-line">Scenario: critical freezing conditions</p>
                  </div>
                </Popup>
              </Circle>
            )}

            {activeLayers.includes('snowfall') && (
              <Circle
                center={mapCenter}
                radius={10000}
                pathOptions={{ color: '#43D6C1', fillColor: '#43D6C1', fillOpacity: 0.18, weight: 2 }}
              >
                <Popup>
                  <div>
                    <p className="wm-popup-title">Snowfall zone</p>
                    <p className="wm-popup-line">Illustrative snowfall: <span className="wm-popup-emphasis">15–25 cm</span></p>
                    <p className="wm-popup-line">Scenario: heavy snow accumulation</p>
                  </div>
                </Popup>
              </Circle>
            )}

            {activeLayers.includes('wind') && (
              <Circle
                center={mapCenter}
                radius={12000}
                pathOptions={{ color: '#F0C36D', fillColor: '#F0C36D', fillOpacity: 0.14, weight: 2 }}
              >
                <Popup>
                  <div>
                    <p className="wm-popup-title">High-wind zone</p>
                    <p className="wm-popup-line">Illustrative wind speed: <span className="wm-popup-emphasis">60–80 km/h</span></p>
                    <p className="wm-popup-line">Scenario: blizzard conditions possible</p>
                  </div>
                </Popup>
              </Circle>
            )}

            {activeLayers.includes('storm') && (
              <Circle
                center={mapCenter}
                radius={14500}
                pathOptions={{ color: '#E66B78', fillColor: '#E66B78', fillOpacity: 0.11, weight: 2, dashArray: '7 7' }}
              >
                <Popup>
                  <div>
                    <p className="wm-popup-title">Snowstorm risk zone</p>
                    <p className="wm-popup-line">Illustrative scenario risk: <span className="wm-popup-emphasis">65%</span></p>
                    <p className="wm-popup-line">This is not an official warning polygon.</p>
                  </div>
                </Popup>
              </Circle>
            )}

            {activeLayers.includes('freezing') && (
              <Circle
                center={mapCenter}
                radius={6000}
                pathOptions={{ color: '#79B8FF', fillColor: '#79B8FF', fillOpacity: 0.16, weight: 2, dashArray: '4 6' }}
              >
                <Popup>
                  <div>
                    <p className="wm-popup-title">Freezing conditions zone</p>
                    <p className="wm-popup-line">Illustrative conditions: <span className="wm-popup-emphasis">sub-zero temperatures</span></p>
                    <p className="wm-popup-line">Use official forecasts for operational decisions.</p>
                  </div>
                </Popup>
              </Circle>
            )}

            <Marker position={mapCenter}>
              <Popup>
                <div>
                  <p className="wm-popup-title">{location.name}</p>
                  <p className="wm-popup-line">Selected PREVENTA location</p>
                  <p className="wm-popup-line">Temperature: <span className="wm-popup-emphasis">-5°C (sample)</span></p>
                  <p className="wm-popup-line">Snowfall: <span className="wm-popup-emphasis">25 cm (sample)</span></p>
                  <p className="wm-popup-line">Wind: <span className="wm-popup-emphasis">18 km/h NW (sample)</span></p>
                </div>
              </Popup>
            </Marker>
          </MapContainer>

          <div className="wm-map-legend" aria-label="Weather map legend">
            <h3 className="wm-legend-title">Weather legend</h3>
            <div className="wm-legend-list">
              {WEATHER_LAYERS.map((layer) => (
                <div
                  key={layer.name}
                  className={`wm-legend-item${activeLayers.includes(layer.name) ? '' : ' is-muted'}`}
                >
                  <span className="wm-legend-swatch" style={{ backgroundColor: layer.color }} />
                  <span>{layer.label}</span>
                </div>
              ))}
              <div className="wm-legend-item">
                <span className="wm-legend-swatch" style={{ backgroundColor: '#F0F6FF', border: '2px solid #43D6C1' }} />
                <span>Selected location</span>
              </div>
            </div>
          </div>
        </div>

        <p className="wm-map-note">
          <span aria-hidden="true">ⓘ</span>
          <span>
            <strong>Data note:</strong> The colored circles are illustrative scenario overlays centered on the selected location, not live forecast polygons. The weather values shown here are retained sample values from the original component. OpenStreetMap supplies the base map only.
          </span>
        </p>
      </section>

      <section className="wm-metrics-grid" aria-label="Weather scenario summaries">
        {WEATHER_SECTIONS.map((section) => (
          <article className="wm-metric-card" key={section.title}>
            <div className="wm-metric-card-header">
              <h2 className="wm-metric-card-title">{section.title}</h2>
              <span className="wm-metric-card-eyebrow">{section.eyebrow}</span>
            </div>
            <div className="wm-metric-list">
              {section.data.map((item) => (
                <div className="wm-metric-row" key={item.label}>
                  <span className="wm-metric-label">{item.label}</span>
                  <span className="wm-metric-value">{item.value}</span>
                </div>
              ))}
            </div>
          </article>
        ))}
      </section>
    </div>
  )
}

export default WeatherMap
