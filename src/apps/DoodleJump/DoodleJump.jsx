import { useEffect, useRef, useState, useCallback } from 'react'
import { submitScore, getGameScore } from '../../lib/highscores'
import GameOver from '../../lib/GameOver'
import { useWindowActive } from '../../windows/WindowActiveContext'

const PLAT_W = 60
const PLAT_H = 12
const PLAYER_W = 30
const PLAYER_H = 30
const JUMP_FORCE = -10
const GRAVITY = 0.35
const MOVE_SPEED = 4
// Max jump height is JUMP_FORCE^2 / (2 * GRAVITY), about 143px. Keep gaps well under it.
const MAX_GAP = 115
const STEP_MS = 1000 / 60

// Keys typed into inputs in other windows should not steer the game
function isTypingTarget(el) {
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
}

// Never two breaking platforms in a row, so there is always a path up
function pickType(prevType) {
  const r = Math.random()
  if (r < 0.15 && prevType !== 'breaking') return 'breaking'
  if (r < 0.25) return 'moving'
  return 'normal'
}

function platformGap(h, count) {
  return Math.min(MAX_GAP, h / count) * (0.8 + Math.random() * 0.3)
}

export default function DoodleJump() {
  const canvasRef = useRef(null)
  const stateRef = useRef(null)
  const [screen, setScreen] = useState('start')
  const [finalScore, setFinalScore] = useState(0)
  const keysRef = useRef({})
  const tiltRef = useRef(0)
  const touchDirRef = useRef(0)
  // Paused and deaf to keys while minimized or behind another window
  const active = useWindowActive()
  const activeRef = useRef(active)
  useEffect(() => {
    activeRef.current = active
    if (!active) keysRef.current = {}
  }, [active])

  const startGame = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = canvas.parentElement.clientWidth
    canvas.height = canvas.parentElement.clientHeight
    const w = canvas.width, h = canvas.height

    // iOS only delivers deviceorientation after an explicit permission request from a tap
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().catch(() => {})
    }

    // Generate initial platforms. The first one sits right under the player.
    const count = Math.max(8, Math.ceil(h / 70))
    const platforms = []
    let y = h - 60
    let prevType = 'normal'
    for (let i = 0; i < count; i++) {
      const type = i === 0 ? 'normal' : pickType(prevType)
      platforms.push({
        x: i === 0 ? w / 2 - PLAT_W / 2 : Math.random() * (w - PLAT_W),
        y,
        type,
        broken: false,
        dx: (Math.random() > 0.5 ? 1 : -1) * 1.5,
      })
      prevType = type
      y -= platformGap(h, count)
    }

    keysRef.current = {}
    touchDirRef.current = 0
    stateRef.current = {
      w, h,
      // player.y and platform y are world coordinates; screen y = world y - cameraY
      player: { x: w / 2 - PLAYER_W / 2, y: h - 60 - PLAYER_H, vy: JUMP_FORCE, facing: 1 },
      platforms,
      count,
      score: 0,
      cameraY: 0,
      over: false,
      best: getGameScore('doodlejump').highScore || 0,
    }
    setScreen('playing')
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    canvas.width = canvas.parentElement.clientWidth
    canvas.height = canvas.parentElement.clientHeight

    let raf

    const update = () => {
      const s = stateRef.current
      if (!s || s.over || screen !== 'playing') return
      const { w, h, player, platforms } = s

      // Movement: keyboard, touch (hold left/right half), or tilt
      if (keysRef.current['ArrowLeft'] || keysRef.current['a']) { player.x -= MOVE_SPEED; player.facing = -1 }
      if (keysRef.current['ArrowRight'] || keysRef.current['d']) { player.x += MOVE_SPEED; player.facing = 1 }
      if (touchDirRef.current) {
        player.x += touchDirRef.current * MOVE_SPEED
        player.facing = touchDirRef.current
      } else if (tiltRef.current) {
        player.x += tiltRef.current * MOVE_SPEED * 0.5
        if (Math.abs(tiltRef.current) > 0.1) player.facing = Math.sign(tiltRef.current)
      }

      // Screen wrapping
      if (player.x + PLAYER_W < 0) player.x = w
      if (player.x > w) player.x = -PLAYER_W

      // Gravity
      player.vy += GRAVITY
      player.y += player.vy

      // Camera follows player upward
      const scrollThreshold = h * 0.4
      if (player.y < s.cameraY + scrollThreshold) {
        const diff = (s.cameraY + scrollThreshold) - player.y
        s.cameraY -= diff
        s.score = Math.max(s.score, Math.floor(-s.cameraY / 10))
      }

      // Recycle platforms that fell below the screen to just above the highest one
      for (const p of platforms) {
        if (p.y - s.cameraY > h + 20) {
          let top = platforms[0]
          for (const q of platforms) if (q.y < top.y) top = q
          p.x = Math.random() * (w - PLAT_W)
          p.y = top.y - platformGap(h, s.count)
          p.broken = false
          p.type = pickType(top.type)
          p.dx = (Math.random() > 0.5 ? 1 : -1) * 1.5
        }
      }

      // Platform collision (only when falling)
      if (player.vy > 0) {
        for (const p of platforms) {
          if (p.broken) continue
          const py = p.y
          const px = p.x
          if (
            player.x + PLAYER_W > px &&
            player.x < px + PLAT_W &&
            player.y + PLAYER_H >= py &&
            player.y + PLAYER_H <= py + PLAT_H + player.vy + 2
          ) {
            if (p.type === 'breaking') {
              p.broken = true
            } else {
              player.vy = JUMP_FORCE
              player.y = py - PLAYER_H
            }
          }
        }
      }

      // Moving platforms
      for (const p of platforms) {
        if (p.type === 'moving' && !p.broken) {
          p.x += p.dx
          if (p.x < 0 || p.x + PLAT_W > w) p.dx *= -1
        }
      }

      // Fall off screen — game over
      if (player.y - s.cameraY > h + 50) {
        s.over = true
        submitScore('doodlejump', s.score)
        setFinalScore(s.score)
        setScreen('gameover')
      }
    }

    const draw = () => {
      const s = stateRef.current
      const w = canvas.width, h = canvas.height

      // Background — notebook paper
      ctx.fillStyle = '#F5F0E0'
      ctx.fillRect(0, 0, w, h)
      // Grid lines
      ctx.strokeStyle = '#E8E0D0'
      ctx.lineWidth = 0.5
      for (let y = 0; y < h; y += 20) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke()
      }
      ctx.strokeStyle = '#D4A0A0'
      ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(30, h); ctx.stroke()

      if (!s) return

      // Platforms
      for (const p of s.platforms) {
        if (p.broken) continue
        const py = p.y - s.cameraY
        if (py < -20 || py > h + 20) continue

        if (p.type === 'normal') {
          ctx.fillStyle = '#5CB85C'
        } else if (p.type === 'breaking') {
          ctx.fillStyle = '#D9534F'
        } else {
          ctx.fillStyle = '#5BC0DE'
        }
        ctx.fillRect(p.x, py, PLAT_W, PLAT_H)
        ctx.fillStyle = 'rgba(255,255,255,0.3)'
        ctx.fillRect(p.x, py, PLAT_W, PLAT_H / 3)
      }

      // Player (doodle character)
      const px = s.player.x
      const py = s.player.y - s.cameraY
      ctx.save()
      ctx.translate(px + PLAYER_W / 2, py + PLAYER_H / 2)
      ctx.scale(s.player.facing, 1)

      // Body
      ctx.fillStyle = '#3A3'
      ctx.beginPath()
      ctx.ellipse(0, 2, 12, 13, 0, 0, Math.PI * 2)
      ctx.fill()

      // Eyes
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.ellipse(-4, -4, 5, 5, 0, 0, Math.PI * 2)
      ctx.ellipse(5, -4, 5, 5, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#000'
      ctx.beginPath()
      ctx.arc(-3, -4, 2, 0, Math.PI * 2)
      ctx.arc(6, -4, 2, 0, Math.PI * 2)
      ctx.fill()

      // Nose/mouth
      ctx.fillStyle = '#2A2'
      ctx.beginPath()
      ctx.ellipse(8, 2, 4, 3, 0, 0, Math.PI * 2)
      ctx.fill()

      // Feet
      ctx.fillStyle = '#3A3'
      ctx.fillRect(-10, 12, 8, 4)
      ctx.fillRect(2, 12, 8, 4)

      ctx.restore()

      // Score
      ctx.fillStyle = '#333'
      ctx.font = 'bold 16px -apple-system, Arial, sans-serif'
      ctx.textAlign = 'left'
      ctx.fillText(s.score, 8, 22)

      ctx.textAlign = 'right'
      ctx.fillStyle = '#aaa'
      ctx.font = '10px monospace'
      ctx.fillText(`Hi: ${s.best}`, w - 8, 16)
    }

    // Fixed 60Hz simulation step so 120Hz+ displays don't run the game at double speed
    let last = performance.now()
    let acc = 0
    const loop = (now) => {
      // Inactive: drop the elapsed time so the game holds still and resumes without a jump
      if (!activeRef.current) { last = now; acc = 0 }
      acc += Math.min(now - last, 250)
      last = now
      while (acc >= STEP_MS) { update(); acc -= STEP_MS }
      draw()
      raf = requestAnimationFrame(loop)
    }

    const onKey = (e) => {
      if (!activeRef.current || isTypingTarget(e.target)) return
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (!['ArrowLeft', 'ArrowRight', 'a', 'd'].includes(key)) return
      if (screen === 'playing') e.preventDefault()
      keysRef.current[key] = e.type === 'keydown'
    }
    const onBlur = () => { keysRef.current = {}; touchDirRef.current = 0 }

    // Touch / mouse: hold the left or right half of the screen to move
    const pointers = new Map()
    const dirFor = (e) => {
      const rect = canvas.getBoundingClientRect()
      return e.clientX - rect.left < rect.width / 2 ? -1 : 1
    }
    const onPointerDown = (e) => {
      if (screen !== 'playing') return
      e.preventDefault()
      pointers.set(e.pointerId, dirFor(e))
      touchDirRef.current = pointers.get(e.pointerId)
    }
    const onPointerMove = (e) => {
      if (!pointers.has(e.pointerId)) return
      pointers.set(e.pointerId, dirFor(e))
      touchDirRef.current = pointers.get(e.pointerId)
    }
    const onPointerUp = (e) => {
      pointers.delete(e.pointerId)
      touchDirRef.current = pointers.size ? [...pointers.values()].pop() : 0
    }

    // Keep the canvas bitmap matched to the window when it is resized or maximized
    const ro = new ResizeObserver(() => {
      const pw = canvas.parentElement.clientWidth
      const ph = canvas.parentElement.clientHeight
      if (!pw || !ph || (pw === canvas.width && ph === canvas.height)) return
      canvas.width = pw
      canvas.height = ph
      const s = stateRef.current
      if (s) {
        s.w = pw
        s.h = ph
        for (const p of s.platforms) p.x = Math.min(p.x, pw - PLAT_W)
      }
    })
    ro.observe(canvas.parentElement)

    // Device tilt for mobile
    const onTilt = (e) => {
      if (e.gamma !== null) tiltRef.current = Math.max(-1, Math.min(1, e.gamma / 30))
    }

    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKey)
    window.addEventListener('blur', onBlur)
    window.addEventListener('deviceorientation', onTilt)
    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointercancel', onPointerUp)
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKey)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('deviceorientation', onTilt)
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerUp)
    }
  }, [screen, startGame])

  return (
    <div style={{ position: 'absolute', inset: 0, background: '#F5F0E0' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }} />

      {screen === 'start' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ background: 'rgba(245,240,224,0.9)' }}>
          <div className="text-center" style={{ fontFamily: '-apple-system, Arial, sans-serif' }}>
            <div className="text-2xl font-bold mb-1" style={{ color: '#3A3' }}>Doodle Jump</div>
            <div className="text-xs mb-1" style={{ color: '#888' }}>Hold left/right side, tilt, or ← → to move</div>
            <div className="text-xs mb-3" style={{ color: '#aaa' }}>Best: {getGameScore('doodlejump').highScore || 0}</div>
            <button
              onClick={startGame}
              className="px-5 py-2 text-sm font-bold cursor-pointer border-none rounded"
              style={{ background: '#5CB85C', color: '#fff' }}
            >
              Start
            </button>
          </div>
        </div>
      )}

      {screen === 'gameover' && (
        <GameOver gameId="doodlejump" score={finalScore} onRestart={startGame} />
      )}
    </div>
  )
}
