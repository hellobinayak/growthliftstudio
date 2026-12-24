import { supabase } from '@/services/supabase/client'

let cachedUserId: string | null = null
let cachedWorkspaceId: string | null = null

export async function getActiveWorkspaceId(userId: string): Promise<string | null> {
  if (cachedUserId === userId && cachedWorkspaceId) {
    return cachedWorkspaceId
  }

  const { data, error } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', userId)
    .eq('status', 'active')
    .limit(1)
    .maybeSingle()

  if (error || !data?.workspace_id) {
    return null
  }

  cachedUserId = userId
  cachedWorkspaceId = data.workspace_id as string
  return cachedWorkspaceId
}

export function clearWorkspaceCache() {
  cachedUserId = null
  cachedWorkspaceId = null
}
