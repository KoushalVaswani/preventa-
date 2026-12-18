
import React, {
  useEffect,
  useLayoutEffect,
  useState,
} from 'react'

import {
  Link,
  useLocation,
} from 'react-router-dom'

import {
  LayoutDashboard,
  Activity,
  CloudSnow,
  Map,
  Navigation,
  Tent,
  AlertTriangle,
  Phone,
  Menu,
  X,
  Settings,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Cloud,
} from 'lucide-react'

// ======================================================
// TYPES
// ======================================================

interface SidebarProps {
  isOpen: boolean
  onToggle: () => void
}

// ======================================================
// SINGLE SIDEBAR REGISTRY
// ======================================================

function enforceSingleSidebar() {
  const sidebars = Array.from(
    document.querySelectorAll<HTMLElement>(
      '[data-preventa-sidebar-shell]'
    )
  )

  sidebars.forEach((sidebar, index) => {
    if (index === 0) {
      sidebar.style.display = 'contents'
      sidebar.removeAttribute('data-sidebar-duplicate')
    } else {
      sidebar.style.display = 'none'
      sidebar.setAttribute('data-sidebar-duplicate', 'true')
    }
  })
}

// ======================================================
// NAVIGATION
// ======================================================

const navItems = [
  {
    path: '/',
    label: 'Command Dashboard',
    icon: LayoutDashboard,
  },
  {
    path: '/risk-analysis',
    label: 'AI Risk Intelligence',
    icon: Activity,
  },
  {
    path: '/snowfall-prediction',
    label: 'Weather Intelligence',
    icon: CloudSnow,
  },
  {
    path: '/emergency-shelters',
    label: 'Emergency Shelters',
    icon: Tent,
  },
  {
    path: '/command-centre',
    label: 'Emergency Command',
    icon: AlertTriangle,
  },
  {
    path: '/emergency-camps',
    label: 'Relief Camps',
    icon: Navigation,
  },
  {
    path: '/weather-map',
    label: 'GIS Map',
    icon: Map,
  },
  {
    path: '/emergency-services',
    label: 'Emergency Services',
    icon: Phone,
  },
]

// ======================================================
// COMPONENT
// ======================================================

const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onToggle,
}) => {
  const location = useLocation()

  const [mobileOpen, setMobileOpen] = useState(false)

  // ----------------------------------------------------
  // HIDE DUPLICATE SIDEBAR INSTANCES
  // ----------------------------------------------------

  useLayoutEffect(() => {
    enforceSingleSidebar()

    return () => {
      const sidebars = Array.from(
        document.querySelectorAll<HTMLElement>(
          '[data-preventa-sidebar-shell]'
        )
      )

      sidebars.forEach(sidebar => {
        sidebar.style.display = ''
        sidebar.removeAttribute('data-sidebar-duplicate')
      })
    }
  }, [])

  // ----------------------------------------------------
  // CLOSE MOBILE MENU
  // ----------------------------------------------------

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  // ----------------------------------------------------
  // ACTIVE ROUTE
  // ----------------------------------------------------

  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/'
    }

    return (
      location.pathname === path ||
      location.pathname.startsWith(`${path}/`)
    )
  }

  // ----------------------------------------------------
  // NAVIGATION ITEMS
  // ----------------------------------------------------

  const renderNavigation = (mobile = false) => (
    <nav
      aria-label="Main navigation"
      className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
    >
      {navItems.map(item => {
        const active = isActive(item.path)
        const Icon = item.icon

        return (
          <Link
            key={item.path}
            to={item.path}
            onClick={() => {
              if (mobile) setMobileOpen(false)
            }}
            aria-current={active ? 'page' : undefined}
            title={!mobile && !isOpen ? item.label : undefined}
            className={`
              group relative flex min-h-[46px] w-full
              min-w-0 items-center gap-3 rounded-xl
              px-3 py-3 transition-all duration-200
              ${
                active
                  ? 'bg-[#E2F3F0] font-semibold text-[#087F83]'
                  : 'text-[#526A78] hover:bg-[#EDF5F8] hover:text-[#087F83]'
              }
              ${
                !mobile && !isOpen
                  ? 'justify-center'
                  : ''
              }
            `}
          >
            {active && (
              <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-[#087F83]" />
            )}

            <Icon
              size={20}
              strokeWidth={active ? 2.4 : 1.8}
              className={`
                shrink-0 transition-colors
                ${
                  active
                    ? 'text-[#087F83]'
                    : 'text-[#82969A] group-hover:text-[#087F83]'
                }
              `}
            />

            {(mobile || isOpen) && (
              <span className="min-w-0 flex-1 truncate text-[13px] leading-5">
                {item.label}
              </span>
            )}

            {!mobile && !isOpen && (
              <span className="pointer-events-none absolute left-[68px] z-[150] whitespace-nowrap rounded-lg bg-[#19343B] px-3 py-2 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                {item.label}
              </span>
            )}
          </Link>
        )
      })}
    </nav>
  )

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <div
      data-preventa-sidebar-shell
      className="contents"
    >
      {/* MOBILE MENU BUTTON */}

      <button
        type="button"
        aria-label="Open navigation"
        aria-expanded={mobileOpen}
        onClick={() => setMobileOpen(true)}
        className="fixed left-4 top-4 z-[100] flex h-10 w-10 items-center justify-center rounded-xl border border-[#D8E4EC] bg-white text-[#087F83] shadow-md lg:hidden"
      >
        <Menu size={21} />
      </button>

      {/* MOBILE BACKDROP */}

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-[110] bg-[#19343B]/35 lg:hidden"
        />
      )}

      {/* MOBILE SIDEBAR */}

      <aside
        className={`
          fixed left-0 top-0 z-[120]
          flex h-[100dvh] w-[270px]
          flex-col overflow-hidden
          border-r border-[#D8E4EC]
          bg-white shadow-xl
          transition-transform duration-300
          lg:hidden
          ${
            mobileOpen
              ? 'translate-x-0'
              : '-translate-x-full'
          }
        `}
      >
        <div className="flex h-[72px] min-h-[72px] items-center justify-between border-b border-[#E7EEF3] px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#087F83] to-[#13A6A2] text-white">
              <Cloud size={23} />
            </div>

            <div>
              <h1 className="text-lg font-extrabold text-[#19343B]">
                PREVENTA
              </h1>

              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#82969A]">
                Disaster Intelligence
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="rounded-lg p-2 text-[#526A78] hover:bg-[#EAF2F7]"
          >
            <X size={20} />
          </button>
        </div>

        {renderNavigation(true)}

        <div className="border-t border-[#E7EEF3] p-4">
          <p className="text-center text-[10px] text-[#82969A]">
            PREVENTA Disaster Intelligence Platform
          </p>
        </div>
      </aside>

      {/* DESKTOP SIDEBAR */}

      <aside
        className={`
          sticky top-0 hidden h-screen
          shrink-0 self-start flex-col
          overflow-visible border-r border-[#D8E4EC]
          bg-white
          shadow-[2px_0_12px_rgba(43,78,97,0.04)]
          transition-[width] duration-300
          lg:flex
          ${isOpen ? 'w-[250px]' : 'w-[80px]'}
        `}
      >
        {/* BRAND HEADER */}

        <div
          className={`
            relative z-20 shrink-0
            border-b border-[#E7EEF3] bg-white
            ${
              isOpen
                ? 'flex h-[72px] items-center justify-between px-4'
                : 'flex h-[112px] flex-col items-center justify-center gap-2 px-2 py-3'
            }
          `}
        >
          <div
            className={`
              flex min-w-0 items-center
              ${isOpen ? 'gap-3' : 'justify-center'}
            `}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#087F83] to-[#13A6A2] text-white shadow-sm">
              <Cloud size={23} />
            </div>

            {isOpen && (
              <div className="min-w-0">
                <h1 className="truncate text-lg font-extrabold tracking-tight text-[#19343B]">
                  PREVENTA
                </h1>

                <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-[#82969A]">
                  Disaster Intelligence
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggle}
            aria-label={
              isOpen ? 'Collapse sidebar' : 'Expand sidebar'
            }
            aria-expanded={isOpen}
            title={
              isOpen ? 'Collapse sidebar' : 'Expand sidebar'
            }
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#718691] transition hover:bg-[#EAF2F7] hover:text-[#087F83]"
          >
            {isOpen
              ? <PanelLeftClose size={19} />
              : <PanelLeftOpen size={19} />
            }
          </button>
        </div>

        {/* DESKTOP NAVIGATION */}

        <div className="flex min-h-0 flex-1 flex-col overflow-visible">
          {renderNavigation(false)}
        </div>

        {/* FOOTER */}

        <div className="relative z-20 shrink-0 border-t border-[#E7EEF3] bg-white p-3">
          <div
            className={`
              flex items-center gap-2
              ${isOpen ? 'justify-between' : 'flex-col justify-center'}
            `}
          >
            <button
              type="button"
              title="Settings"
              aria-label="Settings"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[#82969A] transition hover:bg-[#EAF2F7] hover:text-[#087F83]"
            >
              <Settings size={19} />
            </button>

            <button
              type="button"
              title="Logout"
              aria-label="Logout"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[#82969A] transition hover:bg-red-50 hover:text-red-600"
            >
              <LogOut size={19} />
            </button>
          </div>

          {isOpen && (
            <p className="mt-2 text-center text-[9px] font-medium text-[#A0ADB5]">
              PREVENTA · Disaster Intelligence
            </p>
          )}
        </div>
      </aside>
    </div>
  )
}

export default Sidebar
