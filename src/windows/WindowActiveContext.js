import { createContext, useContext } from 'react'

// Whether the window an app lives in is the one the visitor is using: not
// minimized and frontmost. Defaults to true, so apps outside a WindowFrame
// (the mobile shell shows one app at a time) always count as active.
export const WindowActiveContext = createContext(true)

export function useWindowActive() {
  return useContext(WindowActiveContext)
}
