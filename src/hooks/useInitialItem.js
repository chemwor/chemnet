import { useState, useEffect } from 'react'

// Deep-link "open to this item" handoff. When ChemFeed (or any link) opens an
// app focused on a specific row, the shell stashes { app, itemId } here before
// opening the app. The app reads it once on mount via useInitialItem(appId).
let pending = null

export function setInitialItem(app, itemId) {
  pending = { app, itemId: String(itemId) }
}

// Returns the pending item id for this app, and clears it once the app has
// actually mounted. Clearing during render would lose it whenever React
// discards a render (lazy/Suspense retries), which broke load-time deep links.
export function useInitialItem(appId) {
  const [itemId] = useState(() => (pending && pending.app === appId ? pending.itemId : null))
  useEffect(() => {
    if (itemId && pending?.app === appId && pending.itemId === itemId) pending = null
  }, [appId, itemId])
  return itemId
}
