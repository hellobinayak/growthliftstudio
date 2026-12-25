import * as React from 'react'
import { CheckCircle2, Eye, EyeOff, Lock, LogOut, X } from 'lucide-react'
import { useAuth } from '@/app/auth'

interface SignInModalProps {
  open: boolean
  onClose: () => void
}

export const SignInModal: React.FC<SignInModalProps> = ({ open, onClose }) => {
  const { user, error, login, signout } = useAuth()
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [showPassword, setShowPassword] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  const [justSignedIn, setJustSignedIn] = React.useState(false)

  React.useEffect(() => {
    if (!open || !justSignedIn || !user) return
    const timer = window.setTimeout(() => {
      setJustSignedIn(false)
      onClose()
    }, 800)
    return () => window.clearTimeout(timer)
  }, [open, justSignedIn, user, onClose])

  if (!open) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    await login(email.trim(), password)
    setJustSignedIn(true)
    setSubmitting(false)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/35 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Supabase account"
    >
      <div className="glass-surface w-full max-w-sm rounded-[28px] bg-white/95 p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-navy text-white">
              <Lock className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-[16px] font-bold text-brand-navy">
                {user ? 'Connected to Supabase' : 'Sign in to WORK'}
              </h2>
              <p className="text-[11px] text-zinc-500">Growth Lift Studio · RLS Protected</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-brand-navy"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {user ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-emerald-50/90 p-3.5 ring-1 ring-emerald-200/80">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {justSignedIn ? 'Signed in! Redirecting...' : 'Signed in as'}
              </p>
              <p className="mt-1 truncate text-[13px] font-semibold text-brand-navy">
                {user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await signout()
                onClose()
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-zinc-200 bg-white px-4 py-2.5 text-[12px] font-semibold text-brand-navy hover:bg-zinc-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {error && (
              <div className="rounded-xl bg-rose-50 px-3 py-2 text-[12px] text-rose-700 ring-1 ring-rose-200/80">
                {error}
              </div>
            )}
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@growthliftstudio.com"
                className="w-full rounded-xl border border-zinc-200/80 bg-white px-3.5 py-2 text-[13px] text-brand-navy focus:border-brand-cyan focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-zinc-200/80 bg-white py-2 pr-10 pl-3.5 text-[13px] text-brand-navy focus:border-brand-cyan focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-brand-navy"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-brand-navy px-4 py-2.5 text-[12px] font-semibold text-white transition-colors hover:bg-brand-navy/90 disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
