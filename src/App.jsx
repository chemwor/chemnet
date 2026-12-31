import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useMediaQuery } from './hooks/useMediaQuery'
import { useWindowManager } from './hooks/useWindowManager'
import { DesktopShell } from './shell/DesktopShell'
import { MobileShell } from './shell/MobileShell'
import { NodeNotFound } from './shell/NodeNotFound'
import { ProfileProvider } from './context/ProfileProvider'
import './App.css'

// The shells are unchanged structurally — they read node/repo from context.
// A fresh window manager per node means navigating between nodes starts clean.
function Shells() {
  const isMobile = useMediaQuery('(max-width: 768px)')
  const windowManager = useWindowManager()
  return isMobile
    ? <MobileShell windowManager={windowManager} />
    : <DesktopShell windowManager={windowManager} />
}

// `/` — Eric's flagship hub node. Renders the current site, unchanged.
function FlagshipNode() {
  return (
    <ProfileProvider node={{ kind: 'flagship' }}>
      <Shells />
    </ProfileProvider>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<FlagshipNode />} />
        {/* Member nodes and the setup wizard were retired; old links land on the hub. */}
        <Route path="/u/*" element={<Navigate to="/" replace />} />
        <Route path="/me" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NodeNotFound />} />
      </Routes>
    </BrowserRouter>
  )
}
