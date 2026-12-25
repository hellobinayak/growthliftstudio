import * as React from 'react'
import {
  AlertTriangle,
  Check,
  Copy,
  KeyRound,
  Minus,
  RefreshCw,
  Shield,
  Trash2,
  UserPlus,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Section } from '@/components/ui/section'
import { useAuth } from '@/app/auth'
import { supabase } from '@/services/supabase/client'
import { getActiveWorkspaceId } from '@/services/supabase/workspace'

type SettingsTab = 'workspace' | 'team' | 'automation' | 'permissions'
type MemberRole = 'owner' | 'admin' | 'editor' | 'viewer'

const DEFAULT_AUTOMATION_RULES = [
  {
    key: 'new_lead_qualify_task',
    label: 'New lead creates a qualification task',
    description: 'Automatically adds a qualification task due today when a new lead is created.',
    enabled: true,
  },
  {
    key: 'interested_followup_task',
    label: 'Interested or Callback creates a follow-up task',
    description: 'Automatically creates a high-priority follow-up task when a call outcome is Interested or Callback.',
    enabled: true,
  },
  {
    key: 'stale_lead_7d_flag',
    label: '7 days without activity flags a lead',
    description: 'Highlights leads with no calls, DMs, or notes for 7+ days in your attention queues.',
    enabled: true,
  },
  {
    key: 'stage_change_timeline',
    label: 'Stage change writes to timeline',
    description: 'Logs every lead/content pipeline stage transition with actor and timestamp.',
    enabled: true,
  },
]

interface MemberRow {
  id: string
  userId: string
  name: string
  email: string
  role: MemberRole
  status: string
}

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
  { capability: 'Create users, reset passwords & remove access', owner: true, admin: true, editor: false, viewer: false },
  { capability: 'Workspace billing & deletion', owner: true, admin: false, editor: false, viewer: false },
]

function generateLocalPassword(length = 16): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*'
  const bytes = new Uint8Array(length)
  window.crypto.getRandomValues(bytes)
  let out = ''
  for (let i = 0; i < length; i += 1) {
    out += chars[bytes[i] % chars.length]
  }
  return out
}

export const SettingsHubPage = () => {
  const { user } = useAuth()
  const [tab, setTab] = React.useState<SettingsTab>('team')
  const [workspaceName, setWorkspaceName] = React.useState('Growth Lift Studio')
  const [timezone, setTimezone] = React.useState('Asia/Kolkata')
  const [savedNotice, setSavedNotice] = React.useState(false)
  const [rules, setRules] = React.useState(DEFAULT_AUTOMATION_RULES)

  const [workspaceId, setWorkspaceId] = React.useState<string | null>(null)
  const [members, setMembers] = React.useState<MemberRow[]>([])
  const [loadingMembers, setLoadingMembers] = React.useState(false)
  const [teamError, setTeamError] = React.useState<string | null>(null)
  const [fnUnavailable, setFnUnavailable] = React.useState(false)

  const [newName, setNewName] = React.useState('')
  const [newEmail, setNewEmail] = React.useState('')
  const [newRole, setNewRole] = React.useState<'admin' | 'editor' | 'viewer'>('editor')
  const [newPassword, setNewPassword] = React.useState(() => generateLocalPassword(16))
  const [creating, setCreating] = React.useState(false)

  const [createdCredentials, setCreatedCredentials] = React.useState<{
    email: string
    password: string
    role: string
  } | null>(null)
  const [resetLinkModal, setResetLinkModal] = React.useState<{
    email: string
    link: string
  } | null>(null)
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null)

  const callTeamFunction = React.useCallback(
    async (body: Record<string, unknown>) => {
      const { data, error } = await supabase.functions.invoke('manage-team-member', {
        body,
      })
      if (error) {
        const msg = error.message || 'Edge Function request failed.'
        if (msg.includes('Failed to send a request') || msg.includes('404') || msg.includes('NOT_FOUND')) {
          setFnUnavailable(true)
        }
        throw new Error(msg)
      }
      if (typeof data === 'string') {
        try {
          const parsed = JSON.parse(data) as Record<string, unknown>
          if ('error' in parsed && parsed.error) {
            throw new Error(String(parsed.error))
          }
          setFnUnavailable(false)
          return parsed
        } catch (parseErr) {
          if (parseErr instanceof Error && parseErr.message && !(parseErr instanceof SyntaxError)) {
            throw parseErr
          }
          throw new Error('Unexpected response from manage-team-member Edge Function.')
        }
      }
      if (data && typeof data === 'object' && 'error' in data && data.error) {
        throw new Error(String((data as { error: unknown }).error))
      }
      setFnUnavailable(false)
      return (data ?? {}) as Record<string, unknown>
    },
    [],
  )

  const loadMembers = React.useCallback(
    async (wsId: string) => {
      setLoadingMembers(true)
      setTeamError(null)
      try {
        const data = await callTeamFunction({ action: 'list_members', workspaceId: wsId })
        if (!Array.isArray(data.members)) {
          throw new Error(`Unexpected response from manage-team-member: ${JSON.stringify(data).slice(0, 120)}`)
        }
        setMembers(data.members as MemberRow[])
      } catch (err) {
        setTeamError(
          err instanceof Error
            ? err.message
            : 'Could not load team members. Make sure manage-team-member Edge Function is deployed.',
        )
      } finally {
        setLoadingMembers(false)
      }
    },
    [callTeamFunction],
  )

  React.useEffect(() => {
    if (!user?.id) return
    void getActiveWorkspaceId(user.id).then((wsId) => {
      if (!wsId) return
      setWorkspaceId(wsId)
      if (tab === 'team') {
        void loadMembers(wsId)
      }
    })
  }, [user?.id, tab, loadMembers])

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      window.setTimeout(() => setCopiedKey(null), 1800)
    } catch {
      // Ignore clipboard failures
    }
  }

  const handleSaveWorkspace = (e: React.FormEvent) => {
    e.preventDefault()
    setSavedNotice(true)
    window.setTimeout(() => setSavedNotice(false), 2000)
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!workspaceId || !newEmail.trim()) return
    setTeamError(null)
    setCreatedCredentials(null)
    setCreating(true)
    try {
      const data = await callTeamFunction({
        action: 'create_member',
        workspaceId,
        fullName: newName.trim(),
        email: newEmail.trim(),
        role: newRole,
        password: newPassword,
      })
      setCreatedCredentials({
        email: String(data.email ?? newEmail.trim()),
        password: String(data.generatedPassword ?? newPassword),
        role: String(data.role ?? newRole),
      })
      setNewName('')
      setNewEmail('')
      setNewPassword(generateLocalPassword(16))
      await loadMembers(workspaceId)
    } catch (err) {
      setTeamError(err instanceof Error ? err.message : 'Failed to create user.')
    } finally {
      setCreating(false)
    }
  }

  const handleUpdateRole = async (member: MemberRow, role: 'admin' | 'editor' | 'viewer') => {
    if (!workspaceId) return
    setTeamError(null)
    try {
      await callTeamFunction({
        action: 'update_role',
        workspaceId,
        userId: member.userId,
        role,
      })
      await loadMembers(workspaceId)
    } catch (err) {
      setTeamError(err instanceof Error ? err.message : 'Failed to update role.')
    }
  }

  const handleResetPassword = async (member: MemberRow) => {
    if (!workspaceId) return
    setTeamError(null)
    try {
      const data = await callTeamFunction({
        action: 'reset_password',
        workspaceId,
        email: member.email,
        redirectTo: `${window.location.origin}/reset-password`,
      })
      if (data.resetLink) {
        setResetLinkModal({ email: member.email, link: String(data.resetLink) })
      }
    } catch (err) {
      setTeamError(err instanceof Error ? err.message : 'Failed to generate password reset link.')
    }
  }

  const handleRemoveMember = async (member: MemberRow) => {
    if (!workspaceId) return
    if (!window.confirm(`Remove ${member.email} from this workspace?`)) return
    setTeamError(null)
    try {
      await callTeamFunction({
        action: 'remove_member',
        workspaceId,
        userId: member.userId,
      })
      await loadMembers(workspaceId)
    } catch (err) {
      setTeamError(err instanceof Error ? err.message : 'Failed to remove member.')
    }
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
              Workspace, Team Logins & RBAC Permissions
            </span>
          </div>

          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ring-1',
              workspaceId && !fnUnavailable
                ? 'bg-emerald-50 text-emerald-700 ring-emerald-200/70'
                : 'bg-rose-50 text-rose-700 ring-rose-200/70',
            )}
          >
            <Shield className="h-3.5 w-3.5" />
            {workspaceId && !fnUnavailable ? 'Connected' : 'Disconnected'}
          </span>
        </div>

        <nav aria-label="Settings sections" className="flex items-center gap-1 overflow-x-auto">
          {(
            [
              { id: 'team', label: `Team${members.length ? ` (${members.length})` : ''}` },
              { id: 'workspace', label: 'Workspace' },
              { id: 'automation', label: 'Automation' },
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
            {fnUnavailable && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-2xl bg-amber-50/90 px-4 py-3 text-[12px] font-medium text-amber-900 ring-1 ring-amber-200/80"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  Team provisioning Edge Function (<code className="font-mono">manage-team-member</code>) is not deployed on Supabase yet. Deploy <code className="font-mono">supabase/functions/manage-team-member</code> to enable creating logins and resetting passwords directly from here.
                </div>
              </div>
            )}

            {teamError && !fnUnavailable && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-2xl bg-rose-50 px-4 py-2.5 text-[12px] font-medium text-rose-700 ring-1 ring-rose-200/80"
              >
                <AlertTriangle className="h-4 w-4 shrink-0" />
                {teamError}
              </div>
            )}

            {createdCredentials && (
              <div className="glass-surface space-y-2 rounded-[24px] bg-emerald-50/90 p-4 ring-1 ring-emerald-200/80">
                <p className="text-[12px] font-bold text-emerald-800">
                  Login created — share these one-time credentials securely (password won&apos;t be shown again):
                </p>
                <div className="flex flex-wrap items-center gap-2 text-[12px]">
                  <span className="rounded-lg bg-white px-2.5 py-1 font-mono text-brand-navy ring-1 ring-emerald-200">
                    {createdCredentials.email}
                  </span>
                  <span className="rounded-lg bg-white px-2.5 py-1 font-mono text-brand-navy ring-1 ring-emerald-200">
                    {createdCredentials.password}
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-800">
                    {createdCredentials.role}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy(
                        `WORK Login\nURL: https://work.growthliftstudio.in\nEmail: ${createdCredentials.email}\nPassword: ${createdCredentials.password}`,
                        'creds',
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                  >
                    <Copy className="h-3 w-3" />
                    {copiedKey === 'creds' ? 'Copied!' : 'Copy login details'}
                  </button>
                </div>
              </div>
            )}

            {resetLinkModal && (
              <div className="glass-surface space-y-2 rounded-[24px] bg-cyan-50/90 p-4 ring-1 ring-cyan-200/80">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12px] font-bold text-brand-navy">
                    One-time password reset link for {resetLinkModal.email}
                  </p>
                  <button
                    type="button"
                    onClick={() => setResetLinkModal(null)}
                    className="text-[11px] font-semibold text-zinc-500 hover:text-brand-navy"
                  >
                    Dismiss
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    readOnly
                    value={resetLinkModal.link}
                    className="min-w-[260px] flex-1 rounded-xl border border-cyan-200 bg-white px-3 py-1.5 font-mono text-[11px] text-zinc-700"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCopy(resetLinkModal.link, 'reset')}
                    className="inline-flex items-center gap-1 rounded-full bg-brand-navy px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-brand-navy/90"
                  >
                    <Copy className="h-3 w-3" />
                    {copiedKey === 'reset' ? 'Copied!' : 'Copy link'}
                  </button>
                </div>
              </div>
            )}

            <Section
              title="Create Team Member Login"
              description="Creates a verified Supabase Auth account with a random password and assigns workspace role"
            >
              <form
                onSubmit={handleCreateUser}
                className="glass-surface grid grid-cols-1 gap-2.5 rounded-[24px] p-4 md:grid-cols-2 xl:grid-cols-5"
              >
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Full name (e.g. Alex Morgan)"
                  className="rounded-xl border border-zinc-200/80 bg-white px-3 py-2 text-[12px] text-brand-navy focus:border-brand-cyan focus:outline-none"
                />
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="hire@growthliftstudio.in"
                  className="rounded-xl border border-zinc-200/80 bg-white px-3 py-2 text-[12px] text-brand-navy focus:border-brand-cyan focus:outline-none"
                />
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as 'admin' | 'editor' | 'viewer')}
                  className="rounded-xl border border-zinc-200/80 bg-white px-3 py-2 text-[12px] text-brand-navy"
                >
                  <option value="editor">Editor (read & write)</option>
                  <option value="admin">Admin (full access)</option>
                  <option value="viewer">Viewer (read only)</option>
                </select>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    aria-label="Generated password"
                    className="min-w-0 flex-1 rounded-xl border border-zinc-200/80 bg-white px-3 py-2 font-mono text-[11px] text-brand-navy focus:border-brand-cyan focus:outline-none"
                  />
                  <button
                    type="button"
                    title="Generate new random password"
                    onClick={() => setNewPassword(generateLocalPassword(16))}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 hover:text-brand-navy"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={creating || fnUnavailable}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-brand-navy px-4 py-2 text-[12px] font-semibold text-white hover:bg-brand-navy/90 disabled:opacity-60"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  {creating ? 'Creating...' : 'Create Login'}
                </button>
              </form>
            </Section>

            <div className="overflow-x-auto glass-surface rounded-[24px]">
              <table className="w-full min-w-[680px] text-left text-[12px]">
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
                  {loadingMembers ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-zinc-500">
                        Loading team members...
                      </td>
                    </tr>
                  ) : members.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-zinc-500">
                        {fnUnavailable
                          ? 'Deploy manage-team-member Edge Function to manage live members.'
                          : 'No team members loaded.'}
                      </td>
                    </tr>
                  ) : (
                    members.map((m) => (
                      <tr key={m.id} className="hover:bg-white/60">
                        <td className="px-4 py-3 font-semibold text-brand-navy">{m.name}</td>
                        <td className="px-3 py-3 text-zinc-600">{m.email}</td>
                        <td className="px-3 py-3">
                          {m.role === 'owner' ? (
                            <span className="rounded-full bg-brand-navy px-2.5 py-0.5 text-[10px] font-semibold uppercase text-white">
                              Owner
                            </span>
                          ) : (
                            <select
                              aria-label={`Role for ${m.name}`}
                              value={m.role}
                              onChange={(e) =>
                                void handleUpdateRole(m, e.target.value as 'admin' | 'editor' | 'viewer')
                              }
                              className="rounded-full border border-zinc-200/80 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-brand-navy"
                            >
                              <option value="admin">Admin</option>
                              <option value="editor">Editor</option>
                              <option value="viewer">Viewer</option>
                            </select>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
                            {m.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleResetPassword(m)}
                              className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-brand-navy ring-1 ring-zinc-200/80 hover:bg-zinc-50"
                            >
                              <KeyRound className="h-3 w-3" />
                              Reset Password
                            </button>
                            {m.role !== 'owner' && m.userId !== user?.id && (
                              <button
                                type="button"
                                onClick={() => void handleRemoveMember(m)}
                                aria-label={`Remove ${m.name}`}
                                className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200/70 hover:bg-rose-100"
                              >
                                <Trash2 className="h-3 w-3" />
                                Remove
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'automation' && (
          <Section
            title="Automation Rules"
            description="Toggle fixed idempotent rules on or off (never creates duplicate tasks)"
          >
            <div className="glass-surface divide-y divide-zinc-200/70 rounded-[24px]">
              {rules.map((rule) => (
                <div
                  key={rule.key}
                  className="flex items-center justify-between gap-4 px-5 py-4"
                >
                  <div>
                    <p className="text-[13px] font-semibold text-brand-navy">{rule.label}</p>
                    <p className="mt-0.5 text-[12px] text-zinc-500">{rule.description}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.enabled}
                    onClick={() => {
                      const nextEnabled = !rule.enabled
                      setRules((prev) =>
                        prev.map((r) => (r.key === rule.key ? { ...r, enabled: nextEnabled } : r)),
                      )
                      if (workspaceId) {
                        void supabase.from('automation_rules').upsert(
                          {
                            workspace_id: workspaceId,
                            rule_key: rule.key,
                            label: rule.label,
                            description: rule.description,
                            enabled: nextEnabled,
                          },
                          { onConflict: 'workspace_id,rule_key' },
                        )
                      }
                    }}
                    className={cn(
                      'relative h-6 w-11 shrink-0 rounded-full transition-colors',
                      rule.enabled ? 'bg-brand-cyan' : 'bg-zinc-300',
                    )}
                  >
                    <span
                      className={cn(
                        'absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform',
                        rule.enabled && 'translate-x-5',
                      )}
                    />
                  </button>
                </div>
              ))}
            </div>
          </Section>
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
