import * as React from 'react'
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useAuth } from '@/app/auth'

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09a6.97 6.97 0 0 1 0-4.18V7.07H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.93l3.66-2.84Z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
    />
  </svg>
)

export const LoginScreen: React.FC = () => {
  const { error, login, loginWithGoogle, sendPasswordReset } = useAuth()
  const [mode, setMode] = React.useState<'signin' | 'forgot'>('signin')
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [showPassword, setShowPassword] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  const [googleLoading, setGoogleLoading] = React.useState(false)
  const [localError, setLocalError] = React.useState<string | null>(null)
  const [resetSent, setResetSent] = React.useState(false)
  const [signedInMsg, setSignedInMsg] = React.useState(false)

  const displayError = localError || error

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setLocalError(null)
    setSubmitting(true)
    try {
      await login(email.trim(), password)
      setSignedInMsg(true)
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoogle = async () => {
    setLocalError(null)
    setGoogleLoading(true)
    try {
      await loginWithGoogle()
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Google sign-in failed.')
      setGoogleLoading(false)
    }
  }

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault()
    setLocalError(null)
    setResetSent(false)
    if (!email.trim()) {
      setLocalError('Enter your email address.')
      return
    }
    setSubmitting(true)
    try {
      const res = await sendPasswordReset(email.trim())
      if (!res.ok) {
        setLocalError(res.error || 'Failed to send reset link.')
      } else {
        setResetSent(true)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center px-4 py-10">
      <div className="glass-surface w-full max-w-[420px] rounded-[32px] p-8 shadow-[0_24px_60px_-24px_rgba(13,27,42,0.18)]">
        <div className="mb-7 flex flex-col items-center text-center">
          <img
            src="/gls-icon.png"
            alt="Growth Lift Studio"
            className="h-12 w-12 rounded-2xl object-cover shadow-sm"
          />
          <h1 className="mt-4 font-display text-[22px] font-bold tracking-tight text-brand-navy">
            {mode === 'signin' ? 'Sign in to WORK' : 'Reset your password'}
          </h1>
          <p className="mt-1 text-[13px] text-zinc-500">
            {mode === 'signin'
              ? 'Growth Lift Studio · Team workspace'
              : 'Enter your work email and we will send a reset link.'}
          </p>
        </div>

        {signedInMsg && !displayError && (
          <div
            role="status"
            className="mb-4 flex items-center gap-2 rounded-2xl bg-emerald-50 px-3.5 py-2.5 text-[12px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Signed in! Redirecting to your workspace...
          </div>
        )}

        {displayError && (
          <div
            role="alert"
            className="mb-4 rounded-2xl bg-rose-50 px-3.5 py-2.5 text-[12px] font-medium text-rose-700 ring-1 ring-rose-200/80"
          >
            {displayError}
          </div>
        )}

        {mode === 'signin' ? (
          <div className="space-y-5">
            <button
              type="button"
              disabled={googleLoading}
              onClick={() => void handleGoogle()}
              className="flex w-full items-center justify-center gap-2.5 rounded-full border border-zinc-200/90 bg-white px-4 py-2.5 text-[13px] font-semibold text-brand-navy shadow-xs transition-colors hover:bg-zinc-50 disabled:opacity-60"
            >
              <GoogleIcon />
              {googleLoading ? 'Redirecting to Google...' : 'Sign in with Google'}
            </button>

            <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.06em] text-zinc-400">
              <span className="h-px flex-1 bg-zinc-200/80" />
              or email
              <span className="h-px flex-1 bg-zinc-200/80" />
            </div>

            <form onSubmit={handleSignIn} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                  Email ID
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@growthliftstudio.in"
                  className="w-full rounded-xl border border-zinc-200/80 bg-white px-3.5 py-2.5 text-[13px] text-brand-navy focus:border-brand-cyan focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setLocalError(null)
                      setResetSent(false)
                      setMode('forgot')
                    }}
                    className="text-[11px] font-semibold text-brand-cyan-ink hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full rounded-xl border border-zinc-200/80 bg-white py-2.5 pr-10 pl-3.5 text-[13px] text-brand-navy focus:border-brand-cyan focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-brand-navy"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-navy px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-brand-navy/90 disabled:opacity-60"
              >
                <Lock className="h-3.5 w-3.5" />
                {submitting ? 'Signing in...' : 'Sign in with email'}
              </button>
            </form>

            <p className="pt-1 text-center text-[11px] text-zinc-400">
              Access is invite-only. Ask your workspace admin to create your account.
            </p>
          </div>
        ) : (
          <form onSubmit={handleForgot} className="space-y-4">
            {resetSent ? (
              <div className="flex items-start gap-2.5 rounded-2xl bg-emerald-50 px-3.5 py-3 text-[12px] text-emerald-800 ring-1 ring-emerald-200/80">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  If an account exists for <span className="font-semibold">{email.trim()}</span>, a password reset link has been sent.
                </div>
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                  Work Email
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@growthliftstudio.in"
                  className="w-full rounded-xl border border-zinc-200/80 bg-white px-3.5 py-2.5 text-[13px] text-brand-navy focus:border-brand-cyan focus:outline-none"
                />
              </div>
            )}

            {!resetSent && (
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-navy px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-brand-navy/90 disabled:opacity-60"
              >
                <Mail className="h-3.5 w-3.5" />
                {submitting ? 'Sending link...' : 'Send reset link'}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setLocalError(null)
                setResetSent(false)
                setMode('signin')
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full py-2 text-[12px] font-semibold text-zinc-600 hover:text-brand-navy"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to sign in
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
