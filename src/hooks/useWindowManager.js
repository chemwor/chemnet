import { useState, useCallback, useRef } from 'react'

export function useWindowManager() {
  const [windows, setWindows] = useState([])
  // Focus order counter. A ref (not state) keeps openApp/focusApp stable, so
  // effects that depend on them don't re-run every time a window is raised.
  const nextZ = useRef(10)

  const openApp = useCallback((appId) => {
    const z = nextZ.current++
    setWindows(prev => {
      const existing = prev.find(w => w.id === appId)
      if (existing) {
        return prev.map(w => w.id === appId
          ? { ...w, minimized: false, zIndex: z }
          : w
        )
      }
      return [...prev, { id: appId, zIndex: z, minimized: false, maximized: false }]
    })
  }, [])

  const closeApp = useCallback((id) => {
    setWindows(prev => prev.filter(w => w.id !== id))
  }, [])

  const minimizeApp = useCallback((id) => {
    setWindows(prev => prev.map(w =>
      w.id === id ? { ...w, minimized: true } : w
    ))
  }, [])

  const maximizeApp = useCallback((id) => {
    setWindows(prev => prev.map(w =>
      w.id === id ? { ...w, maximized: !w.maximized } : w
    ))
  }, [])

  const focusApp = useCallback((id) => {
    const z = nextZ.current++
    setWindows(prev => prev.map(w =>
      w.id === id ? { ...w, zIndex: z, minimized: false } : w
    ))
  }, [])

  return { windows, openApp, closeApp, minimizeApp, maximizeApp, focusApp }
}
