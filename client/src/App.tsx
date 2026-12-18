import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { LocationProvider } from './contexts/LocationContext'
import Dashboard from './pages/Dashboard'
import RiskAnalysis from './pages/RiskAnalysis'
import SnowfallPrediction from './pages/SnowfallPrediction'
import EmergencyCamps from './pages/EmergencyCamps'
import RoadClearance from './pages/RoadClearance'
import WeatherMap from './pages/WeatherMap'
import EmergencyServices from './pages/EmergencyServices'
import EmergencyShelterIntelligence from './pages/EmergencyShelterIntelligence'
import EmergencyCommandCentre from './pages/EmergencyCommandCentre'
import { LocationSelector } from './components/LocationSelector'

// Page transition variants
const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
  exit: { opacity: 0, y: -20, transition: { duration: 0.25, ease: 'easeIn' } },
}

function Navigation() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [darkMode, setDarkMode] = useState(true)

  const navItems = [
    { path: '/', label: 'Command Dashboard' },
    { path: '/risk-analysis', label: 'AI Risk Intelligence' },
    { path: '/snowfall-prediction', label: 'Weather Intelligence' },
    { path: '/emergency-shelters', label: 'Emergency Shelters' },
    { path: '/command-centre', label: 'Emergency Command' },
    { path: '/emergency-camps', label: 'Relief Camps' },
    { path: '/road-clearance', label: 'Road Intelligence' },
    { path: '/weather-map', label: 'GIS Map' },
    { path: '/emergency-services', label: 'Emergency Services' },
  ]

  return (
    <div className={`flex flex-col ${darkMode ? 'bg-navy-dark text-white' : 'bg-gray-50 text-gray-900'}`}>
      {/* Header */}
      <nav className={`sticky top-0 z-50 border-b ${darkMode ? 'bg-navy-dark border-navy-light' : 'bg-white border-gray-200'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <button onClick={() => setSidebarOpen(!sidebarOpen)} className={`lg:hidden p-2 rounded-lg ${darkMode ? 'text-gray-300 hover:bg-navy-dark/50' : 'text-gray-700 hover:bg-gray-100'}`}>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
              </button>
              <Link to="/" className="flex items-center space-x-2">
                <svg className="w-8 h-8 text-cyan-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
                </svg>
                <span className={`text-xl font-bold tracking-wider ${darkMode ? 'text-white' : 'text-gray-900'}`}>PREVENTA</span>
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              <LocationSelector />
              <div className="hidden md:flex items-center space-x-2">
                <span className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>INDIA</span>
                <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
                </svg>
              </div>
              <button onClick={() => setDarkMode(!darkMode)} className={`p-2 rounded-lg ${darkMode ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'}`}>
                {darkMode ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
                )}
              </button>
            </div>
          </div>
          {/* Navigation Bar */}
          <div className={`hidden lg:flex items-center space-x-1 py-2 border-t ${darkMode ? 'border-navy-medium/50' : 'border-gray-200'}`}>
            {navItems.map((item) => (
              <Link 
                key={item.path} 
                to={item.path}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all hover:bg-opacity-50 ${
                  darkMode ? 'text-gray-400 hover:text-white bg-navy-dark' : 'text-gray-600 hover:text-gray-900 bg-gray-100'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </nav>

      {/* Sidebar - Mobile Only */}
      <motion.div
        initial={false}
        animate={{ width: sidebarOpen ? '280px' : 0, opacity: sidebarOpen ? 1 : 0 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className={`lg:hidden overflow-hidden border-b ${darkMode ? 'bg-navy-dark border-navy-medium' : 'bg-white border-gray-200'}`}
      >
        <div className="px-2 pt-2 pb-3 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setSidebarOpen(false)}
              className={`block px-3 py-2 rounded-md text-base font-medium ${
                darkMode ? 'text-gray-300 hover:bg-navy-dark/50' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </motion.div>
    </div>
  )
}

function Content() {
  const location = useLocation()

  return (
    <main className="flex-grow p-4 md:p-6 space-y-6">
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial="initial"
          animate="animate"
          exit="exit"
          variants={pageVariants}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className=""
        >
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/risk-analysis" element={<RiskAnalysis />} />
            <Route path="/snowfall-prediction" element={<SnowfallPrediction />} />
            <Route path="/emergency-camps" element={<EmergencyCamps />} />
            <Route path="/road-clearance" element={<RoadClearance />} />
            <Route path="/weather-map" element={<WeatherMap />} />
            <Route path="/emergency-services" element={<EmergencyServices />} />
            <Route path="/emergency-shelters" element={<EmergencyShelterIntelligence />} />
            <Route path="/command-centre" element={<EmergencyCommandCentre />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </main>
  )
}

function Footer() {
  const [darkMode, setDarkMode] = useState(true)
  return (
    <footer className={`${darkMode ? 'bg-navy-dark border-navy-light' : 'bg-white border-gray-200'} py-4`}>
      <div className="max-w-7xl mx-auto px-4 text-center">
        <p className={`${darkMode ? 'text-gray-400' : 'text-gray-600'} text-sm`}>
          PREVENTA - AI-Powered Winter Disaster Intelligence & Response Platform
        </p>
        <p className={`${darkMode ? 'text-gray-500' : 'text-gray-500'} text-xs mt-1`}>
          India-focused - AWS Winter Hackathon 2024
        </p>
      </div>
    </footer>
  )
}

function App() {
  return (
    <LocationProvider>
      <Router>
        <div className="min-h-screen flex flex-col bg-navy-dark text-white">
          <Navigation />
          <Content />
          <Footer />
        </div>
      </Router>
    </LocationProvider>
  )
}

export default App
