
import React, { useEffect, useState } from 'react'
import {
  Bell,
  User,
  Clock,
  Search,
  X,
  Mail,
  Phone,
  Building2,
  ShieldCheck,
  Pencil,
  Save,
  MapPin,
} from 'lucide-react'
import { LocationSelector } from '../LocationSelector'

interface TopbarProps {
  notificationOpen?: boolean
  onToggleNotification?: () => void
}

interface AdminProfile {
  name: string
  email: string
  phone: string
  department: string
}

const PROFILE_KEY = 'preventa-admin-profile'

const defaultProfile: AdminProfile = {
  name: 'Admin',
  email: '',
  phone: '',
  department: 'Emergency Operations',
}

const getSavedProfile = (): AdminProfile => {
  try {
    const saved = localStorage.getItem(PROFILE_KEY)

    return saved
      ? { ...defaultProfile, ...JSON.parse(saved) }
      : defaultProfile
  } catch {
    return defaultProfile
  }
}

const getIndianTime = () =>
  new Date().toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
  })

const Topbar: React.FC<TopbarProps> = ({
  notificationOpen = false,
  onToggleNotification,
}) => {
  const [currentTime, setCurrentTime] = useState(getIndianTime)
  const [profileOpen, setProfileOpen] = useState(false)
  const [editing, setEditing] = useState(false)

  const [profile, setProfile] = useState<AdminProfile>(
    getSavedProfile
  )

  const [draft, setDraft] = useState<AdminProfile>(profile)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentTime(getIndianTime())
    }, 30000)

    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProfileOpen(false)
        setEditing(false)
      }
    }

    window.addEventListener('keydown', handleEscape)

    return () => window.removeEventListener('keydown', handleEscape)
  }, [])

  const openProfile = () => {
    setDraft(profile)
    setEditing(false)
    setProfileOpen(true)
  }

  const saveProfile = () => {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(draft))
      setProfile(draft)
      setEditing(false)
    } catch (error) {
      console.error('Unable to save profile:', error)
    }
  }

  const updateField = (
    field: keyof AdminProfile,
    value: string
  ) => {
    setDraft(previous => ({
      ...previous,
      [field]: value,
    }))
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex h-[72px] min-h-[72px] w-full items-center justify-between gap-3 border-b border-[#D8E4EC] bg-white px-4 shadow-sm md:px-6">

        {/* Search */}
        <div className="flex min-w-0 flex-1 items-center">
          <div className="flex w-full max-w-[350px] items-center gap-2 rounded-xl border border-[#D8E4EC] bg-[#F7FAFC] px-3 py-2.5">
            <Search size={17} className="shrink-0 text-[#82969A]" />

            <input
              type="search"
              placeholder="Search PREVENTA..."
              aria-label="Search PREVENTA"
              className="w-full min-w-0 border-none bg-transparent text-sm text-[#19343B] outline-none placeholder:text-[#82969A] focus:ring-0"
            />
          </div>
        </div>

        {/* Utility controls */}
        <div className="flex shrink-0 items-center gap-2 md:gap-3">

          <div className="hidden sm:block">
            <LocationSelector />
          </div>

          {/* Clock */}
          <div className="flex items-center gap-2 rounded-xl border border-[#D8E4EC] bg-[#F7FAFC] px-3 py-2">
            <Clock size={16} className="text-[#087F83]" />

            <span className="font-mono text-sm font-semibold tabular-nums text-[#19343B]">
              {currentTime}
            </span>
          </div>

          {/* Notifications */}
          <button
            type="button"
            onClick={onToggleNotification}
            aria-label="Open notifications"
            aria-expanded={notificationOpen}
            className={`relative rounded-xl p-2 transition-colors ${
              notificationOpen
                ? 'bg-[#DDF3F0] text-[#087F83]'
                : 'text-[#526A78] hover:bg-[#E9F6F4] hover:text-[#087F83]'
            }`}
          >
            <Bell size={19} />

            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
          </button>

          {/* SINGLE ADMIN PROFILE */}
          <button
            type="button"
            onClick={openProfile}
            aria-label="Open administrator profile"
            aria-haspopup="dialog"
            className="flex items-center gap-2 rounded-xl border border-transparent px-2 py-1.5 transition hover:border-[#D8E4EC] hover:bg-[#F4F8FA]"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#DDF3F0]">
              <User size={18} className="text-[#087F83]" />
            </div>

            <span className="hidden text-sm font-bold text-[#19343B] sm:block">
              {profile.name || 'Admin'}
            </span>
          </button>
        </div>
      </header>

      {/* PROFILE OVERLAY */}
      {profileOpen && (
        <div
          className="fixed inset-0 z-[2000] flex items-center justify-center bg-[#19343B]/30 p-4 backdrop-blur-[2px]"
          onMouseDown={event => {
            if (event.target === event.currentTarget) {
              setProfileOpen(false)
              setEditing(false)
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-profile-heading"
            className="max-h-[90vh] w-full max-w-[520px] overflow-y-auto rounded-2xl border border-[#D8E4EC] bg-white shadow-2xl"
          >

            {/* Profile header */}
            <div className="relative overflow-hidden bg-gradient-to-br from-[#087F83] to-[#356FAD] p-6 text-white">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false)
                  setEditing(false)
                }}
                aria-label="Close profile"
                className="absolute right-4 top-4 rounded-lg p-2 text-white transition hover:bg-white/15"
              >
                <X size={20} />
              </button>

              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/30 bg-white/20 text-white">
                  <User size={34} />
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-white/75">
                    PREVENTA Account
                  </p>

                  <h2
                    id="admin-profile-heading"
                    className="mt-1 text-2xl font-extrabold text-white"
                  >
                    {profile.name || 'Admin'}
                  </h2>

                  <p className="mt-1 text-sm text-white/85">
                    Administrator
                  </p>
                </div>
              </div>

              <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white">
                <span className="h-2 w-2 rounded-full bg-green-300" />
                Signed in to PREVENTA
              </div>
            </div>

            {/* Profile body */}
            <div className="p-6">

              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#19343B]">
                    Personal Information
                  </h3>

                  <p className="mt-1 text-xs text-[#718691]">
                    Administrator profile details
                  </p>
                </div>

                {!editing ? (
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(profile)
                      setEditing(true)
                    }}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#CFE5E2] bg-[#E9F6F4] px-3 py-2 text-xs font-semibold text-[#087F83] hover:bg-[#DDF3F0]"
                  >
                    <Pencil size={14} />
                    Edit Profile
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={saveProfile}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#087F83] px-3 py-2 text-xs font-semibold text-white hover:bg-[#06666B]"
                  >
                    <Save size={14} />
                    Save
                  </button>
                )}
              </div>

              <div className="space-y-4">

                {/* Full name */}
                <div className="rounded-xl border border-[#E3EAF0] bg-[#F7FAFC] p-4">
                  <div className="flex items-center gap-3">
                    <User size={18} className="text-[#087F83]" />

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#718691]">
                        Full Name
                      </p>

                      {editing ? (
                        <input
                          value={draft.name}
                          onChange={event =>
                            updateField('name', event.target.value)
                          }
                          className="mt-1 w-full rounded-lg border border-[#D8E4EC] bg-white px-3 py-2 text-sm text-[#19343B] outline-none focus:border-[#087F83]"
                          placeholder="Enter full name"
                        />
                      ) : (
                        <p className="mt-1 text-sm font-semibold text-[#19343B]">
                          {profile.name || 'Not added'}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Email */}
                <div className="rounded-xl border border-[#E3EAF0] bg-[#F7FAFC] p-4">
                  <div className="flex items-center gap-3">
                    <Mail size={18} className="text-[#356FAD]" />

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#718691]">
                        Email Address
                      </p>

                      {editing ? (
                        <input
                          type="email"
                          value={draft.email}
                          onChange={event =>
                            updateField('email', event.target.value)
                          }
                          className="mt-1 w-full rounded-lg border border-[#D8E4EC] bg-white px-3 py-2 text-sm text-[#19343B] outline-none focus:border-[#087F83]"
                          placeholder="Enter email address"
                        />
                      ) : (
                        <p className="mt-1 break-all text-sm font-semibold text-[#19343B]">
                          {profile.email || 'Not configured'}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Phone */}
                <div className="rounded-xl border border-[#E3EAF0] bg-[#F7FAFC] p-4">
                  <div className="flex items-center gap-3">
                    <Phone size={18} className="text-emerald-700" />

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#718691]">
                        Mobile Number
                      </p>

                      {editing ? (
                        <input
                          type="tel"
                          value={draft.phone}
                          onChange={event =>
                            updateField('phone', event.target.value)
                          }
                          className="mt-1 w-full rounded-lg border border-[#D8E4EC] bg-white px-3 py-2 text-sm text-[#19343B] outline-none focus:border-[#087F83]"
                          placeholder="Enter mobile number"
                        />
                      ) : (
                        <p className="mt-1 text-sm font-semibold text-[#19343B]">
                          {profile.phone || 'Not configured'}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Department */}
                <div className="rounded-xl border border-[#E3EAF0] bg-[#F7FAFC] p-4">
                  <div className="flex items-center gap-3">
                    <Building2 size={18} className="text-[#087F83]" />

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#718691]">
                        Department
                      </p>

                      {editing ? (
                        <input
                          value={draft.department}
                          onChange={event =>
                            updateField('department', event.target.value)
                          }
                          className="mt-1 w-full rounded-lg border border-[#D8E4EC] bg-white px-3 py-2 text-sm text-[#19343B] outline-none focus:border-[#087F83]"
                          placeholder="Enter department"
                        />
                      ) : (
                        <p className="mt-1 text-sm font-semibold text-[#19343B]">
                          {profile.department || 'Not configured'}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Role and access */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#E3EAF0] bg-white p-4">
                    <ShieldCheck size={19} className="text-[#087F83]" />

                    <p className="mt-2 text-xs text-[#718691]">
                      Account Role
                    </p>

                    <p className="mt-1 text-sm font-bold text-[#19343B]">
                      Administrator
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E3EAF0] bg-white p-4">
                    <CheckCircle2Icon />

                    <p className="mt-2 text-xs text-[#718691]">
                      Session Status
                    </p>

                    <p className="mt-1 text-sm font-bold text-emerald-700">
                      Signed in
                    </p>
                  </div>
                </div>
              </div>

              {editing && (
                <div className="mt-5 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(profile)
                      setEditing(false)
                    }}
                    className="rounded-lg border border-[#D8E4EC] px-4 py-2 text-sm font-semibold text-[#526A78] hover:bg-[#F4F8FA]"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={saveProfile}
                    className="rounded-lg bg-[#087F83] px-4 py-2 text-sm font-semibold text-white hover:bg-[#06666B]"
                  >
                    Save Changes
                  </button>
                </div>
              )}

              <p className="mt-5 border-t border-[#E7EEF3] pt-4 text-xs leading-5 text-[#82969A]">
                Profile contact information is saved in this browser.
                It is not automatically synchronized with your
                authentication account or server.
              </p>
            </div>
          </section>
        </div>
      )}
    </>
  )
}

const CheckCircle2Icon = () => (
  <ShieldCheck size={19} className="text-emerald-600" />
)

export default Topbar
