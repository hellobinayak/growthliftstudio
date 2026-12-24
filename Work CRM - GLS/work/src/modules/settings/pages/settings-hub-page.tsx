import * as React from 'react'
import { AlertTriangle, Check, Minus, Shield, Trash2, UserPlus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Section } from '@/components/ui/section'

type SettingsTab = 'workspace' | 'team' | 'permissions'

interface MemberRow {
  id: string
  name: string
  email: string
  role: 'Owner' | 'Admin' | 'Editor' | 'Viewer'
  status: 'Active' | 'Pending'
}

const INITIAL_MEMBERS: MemberRow[] = [
  { id: 'm-1', name: 'Binayak Das', email: 'binayak@growthliftstudio.com', role: 'Owner', status: 'Active' },
  { id: 'm-2', name: 'Alex Morgan', email: 'alex@growthliftstudio.com', role: 'Admin', status: 'Active' },
  { id: 'm-3', name: 'Maya Chen', email: 'maya@growthliftstudio.com', role: 'Editor', status: 'Active' },
  { id: 'm-4', name: 'Sam Rivera', email: 'sam@growthliftstudio.com', role: 'Editor', status: 'Active' },
]

const PERMISSIONS: Array<{
  capability: string
  owner: boolean
  admin: boolean
  editor: boolean
  viewer: boolean
}> = [
  { capability: 'View workspace & analytics', owner: true, admin: true, editor: true, viewer: true },
  { capability: 'Create & edit content, tasks, notes', owner: true, admin: true, editor: true, viewer: false },
  { capability: 'Move pipeline stages & publish', owner: true, admin: true, editor: true, viewer: false },
  { capability: 'Manage CRM leads & log outreach', owner: true, admin: true, editor: true, viewer: false },
  { capability: 'Add / delete publishing channels', owner: true, admin: true, editor: false, viewer: false },
  { capability: 'Connect integrations & view sync logs', owner: true, admin: true, editor: false, viewer: false },
  { capability: 'Invite or remove team members', owner: true, admin: true, editor: false, viewer: false },
  { capability: 'Workspace billing & deletion', owner: true, admin: false, editor: false, viewer: false },
]

const STORAGE_KEY = 'work_gls_settings_v1'

export const SettingsHubPage = () => {
  const [tab, setTab] = React.useState<SettingsTab>('workspace')
  const [workspaceName, setWorkspaceName] = React.useState('Growth Lift Studio')
  const [timezone, setTimezone] = React.useState('Asia/Kolkata')
  const [members, setMembers] = React.useState<MemberRow[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as { members?: MemberRow[] }
        if (parsed.members) return parsed.members
      }
    } catch {
      // Fallback
    }
    return INITIAL_MEMBERS
  })
  const [inviteEmail, setInviteEmail] = React.useState('')
  const [inviteRole, setInviteRole] = React.useState<MemberRow['role']>('Editor')
  const [savedNotice, setSavedNotice] = React.useState(false)

  React.useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ members }))
    } catch {
      // Ignore
    }
  }, [members])

  const handleSaveWorkspace = (e: React.FormEvent) => {
    e.preventDefault()
    setSavedNotice(true)
    window.setTimeout(() => setSavedNotice(false), 2000)
  }

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault()
    if (!inviteEmail.trim()) return
    const nameGuess = inviteEmail.split('@')[0].replace(/[._-]/g, ' ')
    setMembers((prev) => [
      ...prev,
      {
        id: `m-${Date.now()}`,
        name: nameGuess.charAt(0).toUpperCase() + nameGuess.slice(1),
        email: inviteEmail.trim(),
        role: inviteRole,
        status: 'Pending',
      },
    ])
    setInviteEmail('')
  }

  return (
    <div className="flex min-h-screen flex-col bg-transparent">
      <header className="sticky top-0 z-20 mx-4 mt-4 glass-surface rounded-[26px] px-5 pt-3.5 pb-2.5 md:mx-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
          <div className="flex items-center gap-3">
            <h1 className="font-display text-[18px] font-bold tracking-tight text-brand-navy">
              Settings
            </h1>
            <span className="hidden h-3.5 w-px bg-zinc-200 sm:block" aria-hidden="true" />
            <span className="hidden text-[12px] text-zinc-500 sm:inline">
              Workspace, Team & RBAC Permissions
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
            <Shield className="h-3.5 w-3.5" />
            RLS-ready model
          </span>
        </div>

        <nav aria-label="Settings sections" className="flex items-center gap-1 overflow-x-auto">
          {(
            [
              { id: 'workspace', label: 'Workspace' },
              { id: 'team', label: `Team (${members.length})` },
              { id: 'permissions', label: 'Roles & Permissions' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                'mb-1 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all',
                tab === item.id
                  ? 'bg-brand-navy text-white shadow-sm'
                  : 'text-zinc-600 hover:bg-white/75 hover:text-brand-navy',
              )}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto w-full max-w-[1400px] flex-1 space-y-6 px-4 py-5 md:px-6">
        {tab === 'workspace' && (
          <Section title="Workspace Details" description="General configuration">
            <form onSubmit={handleSaveWorkspace} className="glass-surface max-w-xl space-y-4 rounded-[26px] p-6">
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                  Workspace Name
                </label>
                <input
                  type="text"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200/80 bg-white px-3.5 py-2 text-[13px] text-brand-navy focus:border-brand-cyan focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                  Default Timezone
                </label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200/80 bg-white px-3.5 py-2 text-[13px] text-brand-navy focus:border-brand-cyan focus:outline-none"
                >
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                  <option value="America/New_York">America/New_York (EST/EDT)</option>
                  <option value="America/Chicago">America/Chicago (CST/CDT)</option>
                  <option value="America/Los_Angeles">America/Los_Angeles (PST/PDT)</option>
                  <option value="UTC">UTC</option>
                </select>
              </div>
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="submit"
                  className="rounded-full bg-brand-navy px-5 py-2 text-[12px] font-semibold text-white hover:bg-brand-navy/90"
                >
                  Save Changes
                </button>
                {savedNotice && (
                  <span className="text-[12px] font-medium text-emerald-700">Saved locally</span>
                )}
              </div>
            </form>
          </Section>
        )}

        {tab === 'team' && (
          <div className="space-y-4">
            <div
              role="status"
              className="flex items-center gap-2 rounded-2xl bg-amber-50/90 px-4 py-2.5 text-[12px] font-medium text-amber-900 ring-1 ring-amber-200/80"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              Not connected. Changes here do not affect access.
            </div>

            <form
              onSubmit={handleInvite}
              className="glass-surface grid grid-cols-1 gap-2.5 rounded-[24px] p-4 opacity-70 sm:grid-cols-3"
            >
              <input
                type="email"
                disabled
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="teammate@growthliftstudio.com"
                className="cursor-not-allowed rounded-xl border border-zinc-200/80 bg-zinc-100/80 px-3 py-2 text-[12px] text-zinc-500"
              />
              <select
                disabled
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as MemberRow['role'])}
                className="cursor-not-allowed rounded-xl border border-zinc-200/80 bg-zinc-100/80 px-3 py-2 text-[12px] text-zinc-500"
              >
                <option value="Admin">Admin</option>
                <option value="Editor">Editor</option>
                <option value="Viewer">Viewer</option>
              </select>
              <button
                type="submit"
                disabled
                className="inline-flex cursor-not-allowed items-center justify-center gap-1.5 rounded-full bg-zinc-300 px-4 py-2 text-[12px] font-semibold text-zinc-600"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Invite Member
              </button>
            </form>

            <div className="overflow-x-auto glass-surface rounded-[24px]">
              <table className="w-full min-w-[640px] text-left text-[12px]">
                <thead className="border-b border-zinc-200/70 bg-white/60 text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                  <tr>
                    <th className="px-4 py-3">Member</th>
                    <th className="px-3 py-3">Email</th>
                    <th className="px-3 py-3">Role</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/60">
                  {members.map((m) => (
                    <tr key={m.id} className="hover:bg-white/60">
                      <td className="px-4 py-3 font-semibold text-brand-navy">{m.name}</td>
                      <td className="px-3 py-3 text-zinc-600">{m.email}</td>
                      <td className="px-3 py-3">
                        <select
                          disabled
                          aria-label={`Role for ${m.name}`}
                          value={m.role}
                          onChange={() => {}}
                          className="cursor-not-allowed rounded-full border border-zinc-200/80 bg-zinc-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-500"
                        >
                          <option value="Owner">Owner</option>
                          <option value="Admin">Admin</option>
                          <option value="Editor">Editor</option>
                          <option value="Viewer">Viewer</option>
                        </select>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-[10px] font-semibold ring-1',
                            m.status === 'Active'
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-200/70'
                              : 'bg-amber-50 text-amber-800 ring-amber-200/70',
                          )}
                        >
                          {m.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled
                          aria-label={`Remove ${m.name}`}
                          className="inline-flex cursor-not-allowed items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-medium text-zinc-400"
                        >
                          <Trash2 className="h-3 w-3" />
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'permissions' && (
          <Section
            title="Role-Based Access Control (RBAC)"
            description="Enforced at the database layer via Supabase Row Level Security"
          >
            <div className="overflow-x-auto glass-surface rounded-[24px]">
              <table className="w-full min-w-[640px] text-left text-[12px]">
                <thead className="border-b border-zinc-200/70 bg-white/60 text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                  <tr>
                    <th className="px-4 py-3">Capability</th>
                    <th className="px-3 py-3 text-center">Owner</th>
                    <th className="px-3 py-3 text-center">Admin</th>
                    <th className="px-3 py-3 text-center">Editor</th>
                    <th className="px-4 py-3 text-center">Viewer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/60">
                  {PERMISSIONS.map((row) => (
                    <tr key={row.capability} className="hover:bg-white/60">
                      <td className="px-4 py-3 font-medium text-brand-navy">{row.capability}</td>
                      {([row.owner, row.admin, row.editor, row.viewer] as const).map((allowed, idx) => (
                        <td key={idx} className="px-3 py-3 text-center">
                          {allowed ? (
                            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                              <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                            </span>
                          ) : (
                            <Minus className="mx-auto h-3.5 w-3.5 text-zinc-300" />
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        )}
      </div>
    </div>
  )
}
