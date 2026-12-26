import * as React from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Bell,
  BookOpen,
  CheckSquare,
  Download,
  FileText,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  Plug,
  Search,
  Settings,
  User,
  Users,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/app/auth'
import { LoginScreen } from '@/components/auth/LoginScreen'
import { ProfileModal, type UserProfileData } from '@/components/auth/ProfileModal'
import { CommandPalette } from '@/components/layout/command-palette'
import { NotificationDrawer } from '@/components/layout/notification-drawer'
import { supabase } from '@/services/supabase/client'
import { getActiveWorkspaceId } from '@/services/supabase/workspace'

interface NavItem {
  label: string
  to: string
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
  matchPaths?: string[]
}

const PRIMARY_NAV: NavItem[] = [
  { label: 'Overview', to: '/', icon: LayoutDashboard, matchPaths: ['/', '/overview'] },
  { label: 'Content Studio', to: '/content', icon: FileText },
  { label: 'CRM & Outreach', to: '/crm', icon: Users },
  { label: 'Tasks & Projects', to: '/tasks', icon: CheckSquare },
  { label: 'Knowledge Hub', to: '/knowledge', icon: BookOpen },
  { label: 'Integrations', to: '/integrations', icon: Plug },
  { label: 'Analytics', to: '/analytics', icon: BarChart3 },
]

const MOBILE_PRIMARY_PATHS = ['/', '/content', '/crm', '/tasks']

const isItemActive = (item: NavItem, pathname: string) => {
  if (item.matchPaths) return item.matchPaths.includes(pathname)
  return pathname === item.to || pathname.startsWith(`${item.to}/`)
}

export const AppLayout = () => {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, signout } = useAuth()
  const [moreOpen, setMoreOpen] = React.useState(false)
  const [profileOpen, setProfileOpen] = React.useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = React.useState(false)
  const [paletteOpen, setPaletteOpen] = React.useState(false)
  const [notifOpen, setNotifOpen] = React.useState(false)
  const [unreadCount, setUnreadCount] = React.useState(0)
  const [sidebarHovered, setSidebarHovered] = React.useState(false)
  const [installPrompt, setInstallPrompt] = React.useState<{
    prompt: () => Promise<void>
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
  } | null>(null)
  const [isInstalled, setIsInstalled] = React.useState(false)
  const [profileSummary, setProfileSummary] = React.useState<{
    fullName: string
    jobTitle: string
    avatarUrl: string
    workspaceRole: string
  }>({
    fullName: '',
    jobTitle: '',
    avatarUrl: '',
    workspaceRole: 'member',
  })

  const menuRef = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    setMoreOpen(false)
    setProfileMenuOpen(false)
  }, [pathname])

  React.useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as { standalone?: boolean }).standalone)
    if (standalone) setIsInstalled(true)

    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(
        e as unknown as {
          prompt: () => Promise<void>
          userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
        },
      )
    }
    const onAppInstalled = () => {
      setIsInstalled(true)
      setInstallPrompt(null)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onAppInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onAppInstalled)
    }
  }, [])

  const handleInstallApp = async () => {
    if (installPrompt) {
      await installPrompt.prompt()
      const choice = await installPrompt.userChoice
      if (choice.outcome === 'accepted') setIsInstalled(true)
      setInstallPrompt(null)
      return
    }
    window.alert(
      'To install GLS CRM:\n• Chrome / Edge desktop: click the Install icon in the address bar.\n• iPhone / iPad Safari: tap Share → Add to Home Screen.',
    )
  }

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      }
      if (e.key === 'Escape') setProfileMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  React.useEffect(() => {
    if (!profileMenuOpen) return
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [profileMenuOpen])

  React.useEffect(() => {
    if (!user?.id) return
    let active = true
    const meta = (user.user_metadata ?? {}) as Record<string, unknown>
    setProfileSummary({
      fullName: String(meta.full_name ?? user.email?.split('@')[0] ?? 'User'),
      jobTitle: String(meta.job_title ?? ''),
      avatarUrl: String(meta.avatar_url ?? ''),
      workspaceRole: 'member',
    })
    ;(async () => {
      const [{ data: profile }, wsId] = await Promise.all([
        supabase
          .from('profiles')
          .select('full_name, avatar_url')
          .eq('id', user.id)
          .maybeSingle(),
        getActiveWorkspaceId(user.id),
      ])
      if (!active) return
      let role = 'member'
      if (wsId) {
        const { data: wm } = await supabase
          .from('workspace_members')
          .select('role')
          .eq('workspace_id', wsId)
          .eq('user_id', user.id)
          .maybeSingle()
        if (wm?.role) role = String(wm.role)
      }
      setProfileSummary((prev) => ({
        fullName: profile?.full_name ? String(profile.full_name) : prev.fullName,
        jobTitle: prev.jobTitle,
        avatarUrl: profile?.avatar_url ? String(profile.avatar_url) : prev.avatarUrl,
        workspaceRole: role,
      }))
    })()
    return () => {
      active = false
    }
  }, [user])

  // Hard auth gate: unauthenticated visitors see ONLY the sign-in screen.
  if (!user) {
    return <LoginScreen />
  }

  const displayName = profileSummary.fullName || user.email?.split('@')[0] || 'User'
  const initials = displayName
    .split(/\s+/)
    .map((p: string) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const mobileMoreItems = [
    ...PRIMARY_NAV.filter((i) => !MOBILE_PRIMARY_PATHS.includes(i.to)),
    { label: 'Settings', to: '/settings', icon: Settings },
  ]
  const isMoreActive = mobileMoreItems.some((item) => isItemActive(item, pathname))

  return (
    <div className="min-h-screen w-full overflow-x-hidden text-[#0D1B2A]">
      {/* Desktop Hover-Collapsible Glass Sidebar */}
      <aside
        aria-label="Primary navigation"
        onMouseEnter={() => setSidebarHovered(true)}
        onMouseLeave={() => setSidebarHovered(false)}
        className={cn(
          'glass-surface fixed inset-y-4 left-4 z-40 hidden flex-col overflow-hidden rounded-[28px] py-4 transition-all duration-200 ease-out lg:flex',
          sidebarHovered
            ? 'w-[232px] px-3.5 shadow-[0_24px_50px_-20px_rgba(13,27,42,0.22)]'
            : 'w-[68px] px-2.5',
        )}
      >
        <NavLink
          to="/"
          className="mb-3 flex items-center gap-2.5 rounded-2xl px-1.5 py-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan/60"
        >
          <img
            src="/gls-icon.png"
            alt="Growth Lift Studio"
            className="h-9 w-9 shrink-0 rounded-xl object-cover shadow-sm"
          />
          <div
            className={cn(
              'min-w-0 overflow-hidden whitespace-nowrap transition-opacity duration-150',
              sidebarHovered ? 'opacity-100' : 'w-0 opacity-0',
            )}
          >
            <p className="font-display text-[15px] font-bold leading-none tracking-tight text-brand-navy">
              CRM
            </p>
            <p className="mt-1 truncate text-[11px] font-medium text-zinc-500">
              Growth Lift Studio
            </p>
          </div>
        </NavLink>

        <button
          type="button"
          title="Search (Ctrl+K)"
          onClick={() => setPaletteOpen(true)}
          className={cn(
            'mb-4 flex items-center rounded-2xl border border-zinc-200/80 bg-white/80 py-2 text-[12px] text-zinc-500 transition-colors hover:bg-white hover:text-brand-navy',
            sidebarHovered ? 'w-full justify-between px-3' : 'w-11 justify-center self-center px-0',
          )}
        >
          <span className="flex items-center gap-2">
            <Search className="h-4 w-4 shrink-0" />
            {sidebarHovered && <span className="whitespace-nowrap">Search...</span>}
          </span>
          {sidebarHovered && (
            <kbd className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">
              ⌘K
            </kbd>
          )}
        </button>

        <nav className="flex flex-1 flex-col gap-1">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon
            const active = isItemActive(item, pathname)
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={item.label}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'group flex items-center rounded-2xl py-2.5 text-[13px] font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan/60',
                  sidebarHovered ? 'gap-3 px-3.5' : 'w-11 justify-center self-center px-0',
                  active
                    ? 'bg-brand-navy text-white shadow-[0_10px_22px_-10px_rgba(13,27,42,0.55)]'
                    : 'text-zinc-600 hover:bg-white/80 hover:text-brand-navy',
                )}
              >
                <Icon
                  className={cn(
                    'h-[17px] w-[17px] shrink-0 transition-colors',
                    active ? 'text-brand-cyan' : 'text-zinc-400 group-hover:text-brand-navy',
                  )}
                  strokeWidth={active ? 2.1 : 1.8}
                />
                {sidebarHovered && <span className="truncate whitespace-nowrap">{item.label}</span>}
              </NavLink>
            )
          })}
        </nav>

        <div className="mt-auto border-t border-zinc-200/70 pt-3">
          <NavLink
            to="/settings"
            title="Settings"
            aria-current={pathname === '/settings' ? 'page' : undefined}
            className={cn(
              'group flex items-center rounded-2xl py-2.5 text-[13px] font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan/60',
              sidebarHovered ? 'gap-3 px-3.5' : 'w-11 justify-center self-center px-0',
              pathname === '/settings'
                ? 'bg-brand-navy text-white shadow-[0_10px_22px_-10px_rgba(13,27,42,0.55)]'
                : 'text-zinc-600 hover:bg-white/80 hover:text-brand-navy',
            )}
          >
            <Settings
              className={cn(
                'h-[17px] w-[17px] shrink-0',
                pathname === '/settings' ? 'text-brand-cyan' : 'text-zinc-400 group-hover:text-brand-navy',
              )}
              strokeWidth={1.8}
            />
            {sidebarHovered && <span className="whitespace-nowrap">Settings</span>}
          </NavLink>
        </div>
      </aside>

      {/* Top-Right Global Utility Bar (Live + Notifications + Profile) */}
      <div className="fixed top-3.5 right-4 z-40 flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-700 shadow-xs ring-1 ring-emerald-200/80 backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Live
        </span>

        <button
          type="button"
          onClick={() => setNotifOpen(true)}
          aria-label="Notifications"
          title="Notifications"
          className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-zinc-600 shadow-xs ring-1 ring-zinc-200/80 backdrop-blur-md transition-colors hover:bg-white hover:text-brand-navy"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
              {unreadCount}
            </span>
          )}
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setProfileMenuOpen((v) => !v)}
            aria-label="Profile menu"
            aria-expanded={profileMenuOpen}
            className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-brand-navy text-[11px] font-bold text-white shadow-sm ring-2 ring-white transition-transform hover:scale-105"
          >
            {profileSummary.avatarUrl ? (
              <img
                src={profileSummary.avatarUrl}
                alt={displayName}
                className="h-full w-full object-cover"
              />
            ) : (
              initials
            )}
          </button>

          {profileMenuOpen && (
            <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-zinc-200/90 bg-white/95 p-1.5 shadow-xl backdrop-blur-xl">
              <div className="border-b border-zinc-100 px-3 py-2.5">
                <p className="truncate text-[13px] font-bold text-brand-navy">{displayName}</p>
                <p className="truncate text-[11px] text-zinc-500">{user.email}</p>
                <span className="mt-1.5 inline-block rounded-full bg-cyan-50 px-2 py-0.5 text-[10px] font-semibold capitalize text-brand-cyan-ink ring-1 ring-cyan-200/70">
                  {profileSummary.jobTitle || profileSummary.workspaceRole}
                </span>
              </div>

              <div className="py-1">
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false)
                    setProfileOpen(true)
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12px] font-medium text-brand-navy hover:bg-zinc-50"
                >
                  <User className="h-3.5 w-3.5 text-zinc-400" />
                  Edit Profile
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false)
                    navigate('/settings')
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12px] font-medium text-brand-navy hover:bg-zinc-50"
                >
                  <Settings className="h-3.5 w-3.5 text-zinc-400" />
                  Settings
                </button>
                {!isInstalled && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false)
                      void handleInstallApp()
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12px] font-medium text-brand-cyan-ink hover:bg-cyan-50/70"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Install App
                  </button>
                )}
              </div>

              <div className="border-t border-zinc-100 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false)
                    void signout()
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12px] font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Log out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area (padded for collapsed sidebar + top-right bar) */}
      <main className="min-w-0 flex-1 pt-10 pb-24 lg:pl-[92px] lg:pb-10">
        <Outlet />
      </main>

      {/* Mobile Floating Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="glass-surface fixed inset-x-3 bottom-3 z-30 flex items-center justify-around rounded-full px-2 py-1.5 lg:hidden"
      >
        {MOBILE_PRIMARY_PATHS.map((path) => {
          const item = PRIMARY_NAV.find((n) => n.to === path)
          if (!item) return null
          const Icon = item.icon
          const active = isItemActive(item, pathname)
          const shortLabel =
            item.label === 'Content Studio'
              ? 'Content'
              : item.label === 'CRM & Outreach'
                ? 'CRM'
                : item.label === 'Tasks & Projects'
                  ? 'Tasks'
                  : item.label
          return (
            <NavLink
              key={path}
              to={path}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-[10px] font-semibold transition-colors',
                active ? 'bg-brand-navy text-white' : 'text-zinc-500 hover:text-brand-navy',
              )}
            >
              <Icon className="h-4 w-4" strokeWidth={active ? 2.1 : 1.8} />
              <span>{shortLabel}</span>
            </NavLink>
          )
        })}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-label="More navigation options"
          className={cn(
            'flex flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-[10px] font-semibold transition-colors',
            isMoreActive ? 'bg-brand-navy text-white' : 'text-zinc-500 hover:text-brand-navy',
          )}
        >
          <MoreHorizontal className="h-4 w-4" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More Sheet */}
      {moreOpen && (
        <div className="fixed inset-0 z-50 flex items-end lg:hidden" role="dialog" aria-modal="true" aria-label="More sections">
          <div
            className="fixed inset-0 bg-brand-navy/30 backdrop-blur-[2px]"
            onClick={() => setMoreOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full rounded-t-[28px] bg-white/95 p-5 shadow-2xl backdrop-blur-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-[16px] font-bold text-brand-navy">More Sections</h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-100 text-zinc-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              {mobileMoreItems.map((item) => {
                const Icon = item.icon
                const active = isItemActive(item, pathname)
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMoreOpen(false)}
                    className={cn(
                      'flex items-center gap-3 rounded-2xl px-4 py-3 text-[14px] font-semibold',
                      active ? 'bg-brand-navy text-white' : 'bg-zinc-50 text-brand-navy hover:bg-zinc-100',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          </div>
        </div>
      )}

      <ProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        onUpdated={(p: UserProfileData) =>
          setProfileSummary({
            fullName: p.fullName,
            jobTitle: p.jobTitle,
            avatarUrl: p.avatarUrl,
            workspaceRole: p.workspaceRole,
          })
        }
      />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <NotificationDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        onUnreadChange={setUnreadCount}
      />
    </div>
  )
}
