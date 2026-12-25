import * as React from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  BarChart3,
  Bell,
  BookOpen,
  CheckSquare,
  FileText,
  LayoutDashboard,
  LogIn,
  MoreHorizontal,
  Plug,
  Search,
  Settings,
  Users,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/app/auth'
import { LoginScreen } from '@/components/auth/LoginScreen'
import { SignInModal } from '@/components/auth/SignInModal'
import { CommandPalette } from '@/components/layout/command-palette'
import { NotificationDrawer } from '@/components/layout/notification-drawer'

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
  const { user } = useAuth()
  const [moreOpen, setMoreOpen] = React.useState(false)
  const [authOpen, setAuthOpen] = React.useState(false)
  const [paletteOpen, setPaletteOpen] = React.useState(false)
  const [notifOpen, setNotifOpen] = React.useState(false)
  const [unreadCount, setUnreadCount] = React.useState(0)

  React.useEffect(() => {
    setMoreOpen(false)
  }, [pathname])

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // Hard auth gate: unauthenticated visitors see ONLY the sign-in screen.
  if (!user) {
    return <LoginScreen />
  }

  const mobileMoreItems = [
    ...PRIMARY_NAV.filter((i) => !MOBILE_PRIMARY_PATHS.includes(i.to)),
    { label: 'Settings', to: '/settings', icon: Settings },
  ]
  const isMoreActive = mobileMoreItems.some((item) => isItemActive(item, pathname))

  return (
    <div className="min-h-screen w-full overflow-x-hidden text-[#0D1B2A]">
      {/* Desktop Floating Glass Sidebar */}
      <aside
        aria-label="Primary navigation"
        className="glass-surface fixed inset-y-4 left-4 z-30 hidden w-[232px] flex-col rounded-[28px] p-4 lg:flex"
      >
        <NavLink
          to="/"
          className="mb-3 flex items-center gap-2.5 rounded-2xl px-2 py-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan/60"
        >
          <img
            src="/gls-icon.png"
            alt="Growth Lift Studio"
            className="h-9 w-9 shrink-0 rounded-xl object-cover shadow-sm"
          />
          <div className="min-w-0">
            <p className="font-display text-[15px] font-bold leading-none tracking-tight text-brand-navy">
              WORK
            </p>
            <p className="mt-1 truncate text-[11px] font-medium text-zinc-500">
              Growth Lift Studio
            </p>
          </div>
        </NavLink>

        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="mb-4 flex w-full items-center justify-between rounded-2xl border border-zinc-200/80 bg-white/80 px-3 py-2 text-[12px] text-zinc-500 transition-colors hover:bg-white hover:text-brand-navy"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            Search...
          </span>
          <kbd className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">
            ⌘K
          </kbd>
        </button>

        <nav className="flex flex-1 flex-col gap-1">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon
            const active = isItemActive(item, pathname)
            return (
              <NavLink
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'group flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[13px] font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan/60',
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
                <span className="truncate">{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="mt-auto space-y-1.5 border-t border-zinc-200/70 pt-3">
          <button
            type="button"
            onClick={() => setNotifOpen(true)}
            className="flex w-full items-center justify-between rounded-2xl px-3.5 py-2 text-[12px] font-semibold text-zinc-600 transition-colors hover:bg-white/80 hover:text-brand-navy"
          >
            <span className="flex items-center gap-2.5">
              <Bell className="h-4 w-4 text-zinc-400" />
              Notifications
            </span>
            {unreadCount > 0 && (
              <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="flex w-full items-center gap-3 rounded-2xl bg-white/75 px-3 py-2 text-left text-[12px] font-semibold text-brand-navy ring-1 ring-zinc-200/70 transition-colors hover:bg-white"
          >
            <span
              className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold',
                user ? 'bg-emerald-500 text-white' : 'bg-zinc-200 text-zinc-600',
              )}
            >
              {user ? 'BD' : <LogIn className="h-3.5 w-3.5" />}
            </span>
            <span className="min-w-0 truncate">
              {user ? user.email : 'Sign in (Supabase)'}
            </span>
          </button>

          <NavLink
            to="/settings"
            aria-current={pathname === '/settings' ? 'page' : undefined}
            className={cn(
              'group flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[13px] font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan/60',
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
            <span>Settings</span>
          </NavLink>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="min-w-0 flex-1 pb-24 lg:pl-[256px] lg:pb-10">
        <div className="pointer-events-none fixed top-3 right-4 z-40 hidden lg:block">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 shadow-xs ring-1 ring-emerald-200/80 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Live
          </span>
        </div>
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
      <SignInModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <NotificationDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        onUnreadChange={setUnreadCount}
      />
    </div>
  )
}
