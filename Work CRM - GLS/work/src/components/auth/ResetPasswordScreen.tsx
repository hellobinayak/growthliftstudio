import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, KeyRound } from 'lucide-react'
import { supabase } from '@/services/supabase/client'

export const ResetPasswordScreen: React.FC = () => {
  const navigate = useNavigate()
  const [password, setPassword] = React.useState('')
  const [confirm, setConfirm] = React.useState('')
  const [submitting, setSubmitting] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [done, setDone] = React.useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (password.length < 10) {
      setError('Password must be at least 10 characters.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) {
        setError(updateError.message)
        return
      }
      setDone(true)
      window.setTimeout(() => navigate('/', { replace: true }), 1600)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center px-4 py-10">
      <div className="glass-surface w-full max-w-[420px] rounded-[32px] p-8 shadow-[0_24px_60px_-24px_rgba(13,27,42,0.18)]">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-navy text-white">
            <KeyRound className="h-5 w-5" />
          </span>
          <h1 className="mt-4 font-display text-[20px] font-bold text-brand-navy">
            Set a new password
          </h1>
          <p className="mt-1 text-[12px] text-zinc-500">
            Choose a strong password (minimum 10 characters).
          </p>
        </div>

        {done ? (
          <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800 ring-1 ring-emerald-200/80">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            Password updated. Taking you to your workspace...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {error && (
              <div
                role="alert"
                className="rounded-2xl bg-rose-50 px-3.5 py-2.5 text-[12px] font-medium text-rose-700 ring-1 ring-rose-200/80"
              >
                {error}
              </div>
            )}
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                New password
              </label>
              <input
                type="password"
                required
                minLength={10}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 10 characters"
                className="w-full rounded-xl border border-zinc-200/80 bg-white px-3.5 py-2.5 text-[13px] text-brand-navy focus:border-brand-cyan focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                Confirm password
              </label>
              <input
                type="password"
                required
                minLength={10}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Repeat new password"
                className="w-full rounded-xl border border-zinc-200/80 bg-white px-3.5 py-2.5 text-[13px] text-brand-navy focus:border-brand-cyan focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-brand-navy px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-brand-navy/90 disabled:opacity-60"
            >
              {submitting ? 'Updating...' : 'Update password'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
