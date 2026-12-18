
import React, {
  useEffect,
  useState,
} from 'react'

import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
  Navigate,
} from 'react-router-dom'

import {
  motion,
  AnimatePresence,
} from 'framer-motion'

import { LocationProvider } from './contexts/LocationContext'

import Sidebar from './components/layout/Sidebar'
import Topbar from './components/layout/Topbar'

import Dashboard from './pages/Dashboard'
import RiskAnalysis from './pages/RiskAnalysis'
import SnowfallPrediction from './pages/SnowfallPrediction'
import EmergencyCamps from './pages/EmergencyCamps'
import WeatherMap from './pages/WeatherMap'
import EmergencyServices from './pages/EmergencyServices'
import EmergencyShelterIntelligence from './pages/EmergencyShelterIntelligence'
import EmergencyCommandCentre from './pages/EmergencyCommandCentre'

// ======================================================
// PAGE ANIMATION
// ======================================================

const pageVariants = {
  initial: {
    opacity: 0,
    y: 8,
  },

  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.25,
      ease: 'easeOut' as const,
    },
  },

  exit: {
    opacity: 0,
    y: -5,
    transition: {
      duration: 0.15,
      ease: 'easeIn' as const,
    },
  },
}

// ======================================================
// DUPLICATE SIDEBAR PROTECTION
// ======================================================

function SidebarDuplicateGuard() {
  useEffect(() => {
    const hideDuplicateSidebars = () => {
      /*
       * The navigation sidebar contains:
       * <nav aria-label="Main navigation">
       *
       * We identify only visible sidebars containing
       * this navigation. Other page panels are untouched.
       */

      const allSidebars = Array.from(
        document.querySelectorAll<HTMLElement>('aside')
      )

      const visibleSidebars = allSidebars.filter(sidebar => {
        const hasNavigation = sidebar.querySelector(
          'nav[aria-label="Main navigation"]'
        )

        const isVisible =
          window.getComputedStyle(sidebar).display !== 'none'

        return Boolean(hasNavigation && isVisible)
      })

      /*
       * Keep the first visible sidebar.
       * Hide every additional navigation sidebar.
       */

      visibleSidebars.forEach((sidebar, index) => {
        if (index === 0) {
          return
        }

        if (
          sidebar.dataset.preventaDuplicateSidebar === 'true'
        ) {
          return
        }

        sidebar.dataset.preventaDuplicateSidebar = 'true'

        sidebar.style.setProperty(
          'display',
          'none',
          'important'
        )

        console.warn(
          '[PREVENTA] Duplicate navigation sidebar hidden:',
          sidebar
        )
      })
    }

    // Run immediately after application render.
    hideDuplicateSidebars()

    /*
     * Monitor the application DOM. This also catches
     * sidebars introduced when navigating to other pages.
     */

    const observer = new MutationObserver(() => {
      hideDuplicateSidebars()
    })

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    })

    // Check when viewport width changes.
    window.addEventListener(
      'resize',
      hideDuplicateSidebars
    )

    return () => {
      observer.disconnect()

      window.removeEventListener(
        'resize',
        hideDuplicateSidebars
      )

      // Restore only elements hidden by this guard.
      document
        .querySelectorAll<HTMLElement>(
          '[data-preventa-duplicate-sidebar="true"]'
        )
        .forEach(sidebar => {
          sidebar.style.removeProperty('display')

          delete sidebar.dataset.preventaDuplicateSidebar
        })
    }
  }, [])

  return null
}

// ======================================================
// ROUTE CONTENT
// ======================================================

function Content() {
  const location = useLocation()

  return (
    <main className="min-w-0 flex-1 overflow-x-hidden px-4 py-5 md:px-7 md:py-6">
      <AnimatePresence
        mode="wait"
        initial={false}
      >
        <motion.div
          key={location.pathname}
          initial="initial"
          animate="animate"
          exit="exit"
          variants={pageVariants}
          className="w-full min-w-0"
        >
          <Routes>
            <Route
              path="/"
              element={<Dashboard />}
            />

            <Route
              path="/risk-analysis"
              element={<RiskAnalysis />}
            />

            <Route
              path="/snowfall-prediction"
              element={<SnowfallPrediction />}
            />

            <Route
              path="/emergency-shelters"
              element={<EmergencyShelterIntelligence />}
            />

            <Route
              path="/command-centre"
              element={<EmergencyCommandCentre />}
            />

            <Route
              path="/emergency-camps"
              element={<EmergencyCamps />}
            />

            <Route
              path="/weather-map"
              element={<WeatherMap />}
            />

            <Route
              path="/emergency-services"
              element={<EmergencyServices />}
            />

            {/* Road Intelligence removed */}

            <Route
              path="*"
              element={<Navigate to="/" replace />}
            />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </main>
  )
}

// ======================================================
// MAIN APPLICATION
// ======================================================

function App() {
  const [sidebarOpen, setSidebarOpen] =
    useState(true)

  const [notificationOpen, setNotificationOpen] =
    useState(false)

  return (
    <LocationProvider>
      <Router>

        {/* Detect and suppress duplicate navigation */}
        <SidebarDuplicateGuard />

        <div className="relative flex min-h-screen w-full flex-row items-start bg-transparent">

          {/* THE ONLY PRIMARY SIDEBAR */}

          <Sidebar
            isOpen={sidebarOpen}
            onToggle={() => {
              setSidebarOpen(previous => !previous)
            }}
          />

          {/* MAIN CONTENT AREA */}

          <div className="relative z-10 flex min-h-screen min-w-0 flex-1 flex-col">

            <Topbar
              notificationOpen={notificationOpen}
              onToggleNotification={() => {
                setNotificationOpen(previous => !previous)
              }}
            />

            <Content />

          </div>

          {/* NOTIFICATIONS */}

          <AnimatePresence>
            {notificationOpen && (
              <>
                <motion.button
                  type="button"
                  aria-label="Close notifications"
                  className="fixed inset-0 z-40 cursor-default bg-[#19343B]/20"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setNotificationOpen(false)}
                />

                <motion.aside
                  className="fixed right-0 top-0 z-50 flex h-screen w-[400px] max-w-[90vw] flex-col border-l border-[#D8E4EC] bg-white shadow-2xl"
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={{
                    duration: 0.25,
                    ease: 'easeInOut',
                  }}
                  aria-label="Recent notifications"
                >
                  <div className="flex items-center justify-between border-b border-[#D8E4EC] p-5">
                    <div>
                      <h2 className="text-lg font-bold text-[#19343B]">
                        Recent Updates
                      </h2>

                      <p className="mt-1 text-xs text-[#647B80]">
                        Emergency intelligence activity
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setNotificationOpen(false)}
                      className="rounded-lg p-2 text-[#647B80] transition hover:bg-[#E9F6F4] hover:text-[#087F83]"
                      aria-label="Close notifications"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-5">
                    <div className="rounded-xl border border-[#D8E4EC] bg-[#F7FAFC] p-5 text-center">
                      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#DDF3F0] text-xl text-[#087F83]">
                        ↗
                      </div>

                      <h3 className="font-semibold text-[#19343B]">
                        Recent activity
                      </h3>

                      <p className="mt-2 text-sm leading-6 text-[#647B80]">
                        Connected emergency intelligence updates
                        will appear here when received.
                      </p>
                    </div>
                  </div>
                </motion.aside>
              </>
            )}
          </AnimatePresence>

        </div>
      </Router>
    </LocationProvider>
  )
}

export default App
