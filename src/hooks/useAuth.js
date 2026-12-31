import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

export function useAuth() {
  const [user, setUser] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      hydrate(session?.user ?? null)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      hydrate(session?.user ?? null)
    })

    return () => subscription.unsubscribe()
  }, [])

  async function hydrate(u) {
    setUser(u)
    if (!u) { setIsAdmin(false); setLoading(false); return }
    await checkAdmin(u.email)
    setLoading(false)
  }

  async function checkAdmin(email) {
    const { data } = await supabase
      .from('admin_users')
      .select('email')
      .eq('email', email)
      .single()
    setIsAdmin(!!data)
  }

  // Land back on the hub after the magic link / Google round trip.
  const authRedirect = () => window.location.origin

  async function loginWithMagicLink(email) {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: authRedirect() },
    })
    return { error }
  }

  async function loginWithGoogle() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: authRedirect() },
    })
    return { error }
  }

  async function logout() {
    await supabase.auth.signOut()
    setUser(null)
    setIsAdmin(false)
  }

  return { user, isAdmin, loading, loginWithMagicLink, loginWithGoogle, logout }
}
