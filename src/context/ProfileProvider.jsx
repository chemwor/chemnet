import { useMemo } from 'react'
import { useAuth } from '../hooks/useAuth'
import { ProfileContext } from './ProfileContext'

// Wraps the shells for a given node, computing whether the viewer owns it.
export function ProfileProvider({ node, children }) {
  const { user, isAdmin } = useAuth()

  const isOwner = node.kind === 'flagship'
    ? isAdmin
    : (!!user && user.id === node.userId)

  const isAuthed = !!user

  const value = useMemo(
    () => ({ node, isOwner, currentUser: user, isAdmin, isAuthed }),
    [node, isOwner, user, isAdmin, isAuthed],
  )

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
}
