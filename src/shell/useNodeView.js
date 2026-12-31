import { useMemo } from 'react'
import { APP_REGISTRY } from '../apps/registry'
import { useProfile } from '../context/ProfileContext'

// Viewer-aware icon visibility. Apps default to 'public' when no
// `visibility` is set.
//   public → any visitor
//   authed → viewer is logged in (content stays RLS-scoped)
//   owner  → viewer is Eric (admin)
//   guest  → viewer is logged out
//   hidden → never in menus (admin)
function visibilityOk(app, { isOwner, isAuthed }) {
  switch (app.visibility || 'public') {
    case 'public': return true
    case 'authed': return isAuthed
    case 'owner': return isOwner
    case 'guest': return !isAuthed
    case 'hidden': return false
    default: return true
  }
}

// One hook the shells use instead of importing APP_REGISTRY directly: the
// registry filtered for the current viewer. Member nodes (and their custom
// labels, themes and wallpapers) were retired, so the rest is pass-through.
export function useNodeView() {
  const { node, isOwner, isAuthed, currentUser } = useProfile()

  const apps = useMemo(
    () => APP_REGISTRY.filter(a => !a.memberOnly && visibilityOk(a, { isOwner, isAuthed })),
    [isOwner, isAuthed],
  )

  const labelFor = (app) => app.label

  return { node, isOwner, currentUser, config: null, apps, labelFor, themeVars: {}, wallpaper: null }
}
