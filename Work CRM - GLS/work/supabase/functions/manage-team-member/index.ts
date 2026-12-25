// Supabase Edge Function: manage-team-member
// Deploy with:
//   supabase functions deploy manage-team-member
// Requires SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY
// (automatically injected by Supabase Edge Runtime — never placed in frontend).

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

type Role = 'owner' | 'admin' | 'editor' | 'viewer'

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  })
}

function generateSecurePassword(length = 16): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*'
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  let out = ''
  for (let i = 0; i < length; i += 1) {
    out += chars[bytes[i] % chars.length]
  }
  return out
}

async function sendEmailViaResend(params: {
  to: string
  subject: string
  html: string
}): Promise<{ sent: boolean; reason?: string }> {
  const apiKey = Deno.env.get('RESEND_API_KEY')
  if (!apiKey) {
    return { sent: false, reason: 'RESEND_API_KEY not configured in Edge Function Secrets.' }
  }
  const from = Deno.env.get('FROM_EMAIL') || 'WORK <onboarding@resend.dev>'
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
    }),
  })
  if (!res.ok) {
    const errText = await res.text()
    return { sent: false, reason: `Email API error (${res.status}): ${errText}` }
  }
  return { sent: true }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

  if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
    return jsonResponse({ error: 'Missing Supabase runtime environment variables.' }, 500)
  }

  const authHeader = req.headers.get('Authorization')
  if (!authHeader) {
    return jsonResponse({ error: 'Missing Authorization header.' }, 401)
  }

  // Verify the caller's JWT with the anon client
  const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  })
  const {
    data: { user: caller },
    error: callerErr,
  } = await callerClient.auth.getUser()

  if (callerErr || !caller) {
    return jsonResponse({ error: 'Unauthorized' }, 401)
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  let payload: Record<string, unknown>
  try {
    payload = (await req.json()) as Record<string, unknown>
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400)
  }

  const action = String(payload.action ?? '')
  const workspaceId = String(payload.workspaceId ?? '')

  if (!workspaceId) {
    return jsonResponse({ error: 'workspaceId is required.' }, 400)
  }

  // Confirm caller is an active owner or admin in this workspace
  const { data: membership, error: memberErr } = await adminClient
    .from('workspace_members')
    .select('role, status')
    .eq('workspace_id', workspaceId)
    .eq('user_id', caller.id)
    .eq('status', 'active')
    .maybeSingle()

  if (memberErr || !membership || !['owner', 'admin'].includes(membership.role)) {
    return jsonResponse({ error: 'Only workspace owners or admins can manage team members.' }, 403)
  }

  try {
    if (action === 'list_members') {
      const { data: rows, error } = await adminClient
        .from('workspace_members')
        .select('id, user_id, role, status, joined_at')
        .eq('workspace_id', workspaceId)
        .order('joined_at', { ascending: true })

      if (error) return jsonResponse({ error: error.message }, 500)

      const userIds = (rows ?? []).map((r) => r.user_id)
      const { data: profiles } = await adminClient
        .from('profiles')
        .select('id, full_name')
        .in('id', userIds)
      const profileMap = new Map((profiles ?? []).map((p) => [p.id, p.full_name ?? '']))

      const members = await Promise.all(
        (rows ?? []).map(async (r) => {
          const { data: authUser } = await adminClient.auth.admin.getUserById(r.user_id)
          const email = authUser?.user?.email ?? ''
          return {
            id: r.id,
            userId: r.user_id,
            name: profileMap.get(r.user_id) || email.split('@')[0] || 'Team Member',
            email,
            role: r.role as Role,
            status: r.status,
            joinedAt: r.joined_at,
          }
        }),
      )

      return jsonResponse({ members })
    }

    if (action === 'create_member') {
      const email = String(payload.email ?? '').trim().toLowerCase()
      const fullName = String(payload.fullName ?? '').trim()
      const role = String(payload.role ?? 'editor').toLowerCase() as Role
      const customPassword = String(payload.password ?? '')

      if (!email || !email.includes('@')) {
        return jsonResponse({ error: 'A valid email address is required.' }, 400)
      }
      if (!['admin', 'editor', 'viewer'].includes(role)) {
        return jsonResponse({ error: 'Role must be admin, editor, or viewer.' }, 400)
      }

      const generatedPassword = customPassword.length >= 10 ? customPassword : generateSecurePassword(16)

      const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
        email,
        password: generatedPassword,
        email_confirm: true,
        user_metadata: { full_name: fullName || email.split('@')[0] },
      })

      if (createErr || !created?.user) {
        return jsonResponse({ error: createErr?.message ?? 'Failed to create user.' }, 400)
      }

      const newUserId = created.user.id
      await adminClient
        .from('profiles')
        .upsert({ id: newUserId, full_name: fullName || email.split('@')[0] }, { onConflict: 'id' })

      const { error: wmErr } = await adminClient
        .from('workspace_members')
        .insert({
          workspace_id: workspaceId,
          user_id: newUserId,
          role,
          status: 'active',
        })

      if (wmErr) {
        return jsonResponse({ error: wmErr.message }, 500)
      }

      const emailResult = await sendEmailViaResend({
        to: email,
        subject: 'Your Growth Lift Studio CRM Login',
        html: `
          <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:16px;">
            <h2 style="color:#0D1B2A;margin:0 0 12px;">Welcome to WORK (Growth Lift Studio)</h2>
            <p style="color:#475569;font-size:14px;">Your workspace account has been created with the role <strong>${role}</strong>.</p>
            <div style="background:#f8fafc;padding:14px;border-radius:12px;margin:16px 0;font-size:13px;color:#0D1B2A;">
              <div><strong>Login URL:</strong> <a href="https://work.growthliftstudio.in">https://work.growthliftstudio.in</a></div>
              <div style="margin-top:6px;"><strong>Email:</strong> ${email}</div>
              <div style="margin-top:6px;"><strong>Temporary Password:</strong> <code>${generatedPassword}</code></div>
            </div>
            <p style="color:#64748b;font-size:12px;">You can change your password anytime using "Forgot password?" on the sign-in screen.</p>
          </div>
        `,
      })

      return jsonResponse({
        ok: true,
        userId: newUserId,
        email,
        role,
        generatedPassword,
        emailSent: emailResult.sent,
        emailNote: emailResult.reason ?? null,
      })
    }

    if (action === 'reset_password') {
      const email = String(payload.email ?? '').trim().toLowerCase()
      const redirectTo = String(payload.redirectTo ?? 'https://work.growthliftstudio.in/reset-password').trim()
      if (!email) return jsonResponse({ error: 'Email is required.' }, 400)

      // 1. Trigger Supabase's built-in password reset email
      const { error: mailErr } = await callerClient.auth.resetPasswordForEmail(email, {
        redirectTo,
      })

      // 2. Also return a one-time recovery link for the admin to copy if needed
      const { data: linkData, error: linkErr } = await adminClient.auth.admin.generateLink({
        type: 'recovery',
        email,
        options: redirectTo ? { redirectTo } : undefined,
      })

      if (linkErr && mailErr) {
        return jsonResponse({ error: linkErr.message || mailErr.message }, 400)
      }

      return jsonResponse({
        ok: true,
        emailSent: !mailErr,
        resetLink: linkData?.properties?.action_link ?? null,
      })
    }

    if (action === 'update_role') {
      const targetUserId = String(payload.userId ?? '')
      const newRole = String(payload.role ?? '').toLowerCase() as Role
      if (!targetUserId || !['admin', 'editor', 'viewer'].includes(newRole)) {
        return jsonResponse({ error: 'Valid userId and role (admin/editor/viewer) required.' }, 400)
      }

      const { data: target } = await adminClient
        .from('workspace_members')
        .select('role')
        .eq('workspace_id', workspaceId)
        .eq('user_id', targetUserId)
        .maybeSingle()

      if (!target) return jsonResponse({ error: 'Member not found.' }, 404)
      if (target.role === 'owner') {
        return jsonResponse({ error: 'Cannot change the workspace owner role.' }, 403)
      }

      const { error } = await adminClient
        .from('workspace_members')
        .update({ role: newRole })
        .eq('workspace_id', workspaceId)
        .eq('user_id', targetUserId)

      if (error) return jsonResponse({ error: error.message }, 500)
      return jsonResponse({ ok: true })
    }

    if (action === 'remove_member') {
      const targetUserId = String(payload.userId ?? '')
      if (!targetUserId) return jsonResponse({ error: 'userId is required.' }, 400)
      if (targetUserId === caller.id) {
        return jsonResponse({ error: 'You cannot remove your own access.' }, 400)
      }

      const { data: target } = await adminClient
        .from('workspace_members')
        .select('role')
        .eq('workspace_id', workspaceId)
        .eq('user_id', targetUserId)
        .maybeSingle()

      if (!target) return jsonResponse({ error: 'Member not found.' }, 404)
      if (target.role === 'owner') {
        return jsonResponse({ error: 'Cannot remove the workspace owner.' }, 403)
      }

      const { error } = await adminClient
        .from('workspace_members')
        .delete()
        .eq('workspace_id', workspaceId)
        .eq('user_id', targetUserId)

      if (error) return jsonResponse({ error: error.message }, 500)
      return jsonResponse({ ok: true })
    }

    return jsonResponse({ error: `Unknown action: ${action}` }, 400)
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Server error' }, 500)
  }
})
