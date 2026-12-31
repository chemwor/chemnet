import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'

// Visitor sign-in. Signing in only unlocks Blog likes and Messages; there is
// no account setup beyond the magic link / Google round trip.
const panel = {
  position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
  background: 'var(--color-surface)', fontFamily: '"Courier Prime", "Courier New", monospace', padding: 20,
}
const card = {
  maxWidth: 360, width: '100%', background: 'var(--color-titlebar-inactive)',
  border: '1px solid var(--color-bevel-dark)', boxShadow: '2px 2px 0 rgba(0,0,0,0.4)', padding: 20,
  color: 'var(--color-text-primary)',
}
const input = {
  width: '100%', padding: '8px 10px', background: 'var(--color-desktop-bg)', color: 'var(--color-text-primary)',
  border: '1px solid var(--color-bevel-dark)', outline: 'none', fontFamily: 'inherit', fontSize: 13,
}
const button = {
  width: '100%', padding: '8px 12px', background: 'var(--color-accent)', color: '#000',
  border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 'bold', fontSize: 13, marginTop: 10,
}

export default function Signup() {
  const { user, loading, loginWithMagicLink, loginWithGoogle, logout } = useAuth()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  if (loading) {
    return <div style={{ ...panel, color: 'var(--color-text-secondary)' }}>Loading…</div>
  }

  if (user) {
    return (
      <div style={panel}>
        <div style={{ ...card, textAlign: 'center' }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>🔑</div>
          <div style={{ fontWeight: 'bold', marginBottom: 6 }}>You're signed in.</div>
          <div style={{ color: 'var(--color-text-secondary)', fontSize: 13, marginBottom: 4, wordBreak: 'break-all' }}>{user.email}</div>
          <button onClick={logout} style={button}>Sign out</button>
        </div>
      </div>
    )
  }

  const send = async () => {
    setError('')
    const { error: err } = await loginWithMagicLink(email)
    if (err) { setError(err.message); return }
    setSent(true)
  }
  return (
    <div style={panel}>
      <div style={card}>
        <div style={{ fontSize: 32, marginBottom: 8, textAlign: 'center' }}>🔑</div>
        <div style={{ fontWeight: 'bold', marginBottom: 4, textAlign: 'center' }}>Sign in</div>
        <div style={{ color: 'var(--color-text-secondary)', fontSize: 12, marginBottom: 14, textAlign: 'center', lineHeight: 1.5 }}>
          Sign in to like posts and send messages.
        </div>
        {sent ? (
          <div style={{ textAlign: 'center', color: 'var(--color-accent)', fontSize: 13 }}>
            Magic link sent to {email}.<br />Check your inbox, then come back here.
          </div>
        ) : (
          <>
            <button
              onClick={async () => { setError(''); const { error: err } = await loginWithGoogle(); if (err) setError(err.message) }}
              style={{ ...button, marginTop: 0, background: '#fff', color: '#3c4043', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, border: '1px solid var(--color-bevel-dark)' }}
            >
              <span style={{ fontWeight: 'bold', color: '#4285F4' }}>G</span> Sign in with Google
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '12px 0', color: 'var(--color-text-disabled)', fontSize: 11 }}>
              <div style={{ flex: 1, height: 1, background: 'var(--color-bevel-dark)' }} /> or email <div style={{ flex: 1, height: 1, background: 'var(--color-bevel-dark)' }} />
            </div>
            <input
              value={email}
              onChange={e => setEmail(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && send()}
              placeholder="you@email.com"
              type="email"
              style={input}
            />
            <button onClick={send} style={button}>Send magic link</button>
            {error && <div style={{ marginTop: 8, fontSize: 12, color: '#FF5555' }}>{error}</div>}
          </>
        )}
      </div>
    </div>
  )
}
