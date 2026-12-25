import type { ReactNode } from 'react'
import { supabase } from '@/services/supabase/client'
import { clearWorkspaceCache } from '@/services/supabase/workspace'
import { createContext, useContext, useState, useEffect } from 'react'

export const AuthContext = createContext({
  user: null as any,
  loading: true,
  error: null as string | null,
  login: (_email: string, _password: string) => Promise.resolve(undefined),
  loginWithGoogle: () => Promise.resolve(undefined),
  sendPasswordReset: (_email: string) =>
    Promise.resolve({ ok: false, error: null as string | null }),
  signup: (_email: string, _password: string) => Promise.resolve(undefined),
  signout: () => Promise.resolve(undefined),
})

export const useAuth = () => useContext(AuthContext)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user || null)
      setLoading(false)
    }).catch(() => {
      setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null)
    })

    return () => subscription.unsubscribe()
  }, [])

  const login = async (email: string, password: string): Promise<undefined> => {
    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (authError) {
      setError(authError.message)
    } else {
      setError(null)
      setUser(data.user)
    }
  }

  const loginWithGoogle = async (): Promise<undefined> => {
    setError(null)
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/`,
      },
    })
    if (authError) {
      setError(authError.message)
      throw authError
    }
  }

  const sendPasswordReset = async (
    email: string,
  ): Promise<{ ok: boolean; error: string | null }> => {
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (resetErr) {
      return { ok: false, error: resetErr.message }
    }
    return { ok: true, error: null }
  }

  const signup = async (email: string, password: string): Promise<undefined> => {
    const { data, error: authError } = await supabase.auth.signUp({
      email,
      password,
    })
    if (authError) {
      setError(authError.message)
    } else {
      setError(null)
      setUser(data.session?.user ?? null)
    }
  }

  const signout = async (): Promise<undefined> => {
    const { error: authError } = await supabase.auth.signOut()
    if (authError) {
      setError(authError.message)
    }
    clearWorkspaceCache()
    setUser(null)
  }

  if (loading) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center">
        <div className="glass-surface flex items-center gap-3 rounded-full px-5 py-3 text-[13px] font-semibold text-brand-navy">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-200 border-t-brand-navy" />
          Loading WORK...
        </div>
      </div>
    )
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, error, login, loginWithGoogle, sendPasswordReset, signup, signout }}
    >
      {children}
    </AuthContext.Provider>
  )
}