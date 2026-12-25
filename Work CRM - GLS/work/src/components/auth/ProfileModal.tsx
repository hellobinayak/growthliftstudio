import * as React from 'react'
import { Camera, CheckCircle2, Save, Shield, Trash2, X } from 'lucide-react'
import { useAuth } from '@/app/auth'
import { supabase } from '@/services/supabase/client'
import { getActiveWorkspaceId } from '@/services/supabase/workspace'

export interface UserProfileData {
  fullName: string
  jobTitle: string
  bio: string
  avatarUrl: string
  timezone: string
  workspaceRole: string
}

interface ProfileModalProps {
  open: boolean
  onClose: () => void
  onUpdated?: (profile: UserProfileData) => void
}

const TIMEZONES = [
  'Asia/Kolkata',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'UTC',
]

export const ProfileModal: React.FC<ProfileModalProps> = ({ open, onClose, onUpdated }) => {
  const { user } = useAuth()
  const [fullName, setFullName] = React.useState('')
  const [jobTitle, setJobTitle] = React.useState('')
  const [bio, setBio] = React.useState('')
  const [avatarUrl, setAvatarUrl] = React.useState('')
  const [timezone, setTimezone] = React.useState('Asia/Kolkata')
  const [workspaceRole, setWorkspaceRole] = React.useState('editor')
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [saved, setSaved] = React.useState(false)

  React.useEffect(() => {
    if (!open || !user?.id) return
    let active = true
    const meta = (user.user_metadata ?? {}) as Record<string, unknown>
    setFullName(String(meta.full_name ?? user.email?.split('@')[0] ?? ''))
    setJobTitle(String(meta.job_title ?? ''))
    setBio(String(meta.bio ?? ''))
    setAvatarUrl(String(meta.avatar_url ?? ''))
    setTimezone(String(meta.timezone ?? 'Asia/Kolkata'))
    setError(null)
    setSaved(false)

    ;(async () => {
      const [{ data: profile }, wsId] = await Promise.all([
        supabase
          .from('profiles')
          .select('full_name, avatar_url, timezone')
          .eq('id', user.id)
          .maybeSingle(),
        getActiveWorkspaceId(user.id),
      ])
      if (!active) return
      if (profile) {
        if (profile.full_name) setFullName(String(profile.full_name))
        if (profile.avatar_url) setAvatarUrl(String(profile.avatar_url))
        if (profile.timezone) setTimezone(String(profile.timezone))
      }
      if (wsId) {
        const { data: wm } = await supabase
          .from('workspace_members')
          .select('role')
          .eq('workspace_id', wsId)
          .eq('user_id', user.id)
          .maybeSingle()
        if (active && wm?.role) setWorkspaceRole(String(wm.role))
      }
    })()

    return () => {
      active = false
    }
  }, [open, user])

  if (!open) return null

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 1.5 * 1024 * 1024) {
      setError('Image must be smaller than 1.5 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setAvatarUrl(String(reader.result ?? ''))
      setError(null)
    }
    reader.readAsDataURL(file)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user?.id) return
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      const cleanName = fullName.trim() || user.email?.split('@')[0] || 'User'
      const [profileRes, authRes] = await Promise.all([
        supabase
          .from('profiles')
          .upsert(
            {
              id: user.id,
              full_name: cleanName,
              avatar_url: avatarUrl.trim() || null,
              timezone,
            },
            { onConflict: 'id' },
          ),
        supabase.auth.updateUser({
          data: {
            full_name: cleanName,
            job_title: jobTitle.trim(),
            bio: bio.trim(),
            avatar_url: avatarUrl.trim() || null,
            timezone,
          },
        }),
      ])

      if (profileRes.error) throw profileRes.error
      if (authRes.error) throw authRes.error

      setSaved(true)
      onUpdated?.({
        fullName: cleanName,
        jobTitle: jobTitle.trim(),
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim(),
        timezone,
        workspaceRole,
      })
      window.setTimeout(() => setSaved(false), 1800)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.')
    } finally {
      setSaving(false)
    }
  }

  const initials = (fullName || user?.email || 'U')
    .split(/\s+/)
    .map((p: string) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-brand-navy/35 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label="Edit profile"
      onClick={onClose}
    >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="glass-surface flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-[28px] bg-white/95 shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-zinc-200/80 px-6 py-4">
          <div>
            <h2 className="font-display text-[17px] font-bold text-brand-navy">Edit Profile</h2>
            <p className="text-[11px] text-zinc-500">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile editor"
            className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-brand-navy"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {error && (
            <div className="rounded-2xl bg-rose-50 px-3.5 py-2.5 text-[12px] text-rose-700 ring-1 ring-rose-200">
              {error}
            </div>
          )}
          {saved && (
            <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-3.5 py-2.5 text-[12px] font-medium text-emerald-700 ring-1 ring-emerald-200">
              <CheckCircle2 className="h-4 w-4" />
              Profile updated successfully.
            </div>
          )}

          {/* Avatar picker */}
          <div className="flex items-center gap-4">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full bg-brand-navy text-white ring-2 ring-zinc-200">
              {avatarUrl ? (
                <img src={avatarUrl} alt={fullName} className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center font-display text-[18px] font-bold">
                  {initials}
                </span>
              )}
            </div>
            <div className="flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1.5 text-[11px] font-semibold text-brand-navy hover:bg-zinc-200">
                  <Camera className="h-3.5 w-3.5" />
                  Upload photo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="sr-only"
                  />
                </label>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl('')}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3 w-3" />
                    Remove
                  </button>
                )}
              </div>
              <input
                type="url"
                value={avatarUrl.startsWith('data:') ? '' : avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="Or paste an image URL (https://...)"
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-[11px] text-zinc-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-[13px] text-brand-navy focus:border-brand-cyan focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                Job Title / Role
              </label>
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g. Founder, Sales Rep, Editor"
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-[13px] text-brand-navy focus:border-brand-cyan focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
              About / Bio
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="A short bio about what you handle in Growth Lift Studio..."
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-[13px] text-brand-navy focus:border-brand-cyan focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                Timezone
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-[13px] text-brand-navy"
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>{tz}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                Access Level (Read-only)
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-[13px] font-semibold capitalize text-brand-navy">
                <Shield className="h-3.5 w-3.5 text-emerald-600" />
                {workspaceRole}
              </div>
            </div>
          </div>
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-zinc-200/80 bg-zinc-50/70 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-4 py-2 text-[12px] font-semibold text-zinc-600 hover:bg-zinc-200/60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-navy px-5 py-2 text-[12px] font-semibold text-white hover:bg-brand-navy/90 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </footer>
      </form>
    </div>
  )
}
