import type { ReactNode } from 'react'
import { supabase } from '@/services/supabase/client'
import { clearWorkspaceCache } from '@/services/supabase/workspace'
import { createContext, useContext, useState, useEffect } from 'react'

export const AuthContext = createContext({
  user: null as any,
  loading: true,
  error: null as string | null,
  login: (_email: string, _password: string) => Promise.resolve(undefined),
  signup: (_email: string, _password: string) => Promise.resolve(undefined),
  signout: () => Promise.resolve(undefined),
})

export const useAuth = () => useContext(AuthContext)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Get session and user data on mount
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user || null)
      setLoading(false)
    }).catch(() => {
      setLoading(false)
    })

    // Listen for auth changes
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
    return <div>Loading...</div>
  }

  return (
    <AuthContext.Provider value={{ user, loading, error, login, signup, signout }}>
      {children}
    </AuthContext.Provider>
  )
}