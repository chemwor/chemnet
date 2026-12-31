import { useEffect, useRef, useState, useCallback } from 'react'
import { submitWin, submitLoss, getGameScore } from '../../lib/highscores'
import { useWindowActive } from '../../windows/WindowActiveContext'

const PADDLE_H = 70
const PADDLE_W = 12
const PADDLE_MARGIN = 20
const BALL_R = 7
const PADDLE_SPEED = 4.5
const BALL_SPEED_INIT = 3.5
const BALL_SPEED_MAX = 8
const WINNING_SCORE = 11
const AI_SPEED = 3.0
const AI_REACTION_ZONE = 15
const TOUCH_SPEED = 9
const GAME_KEYS = ['ArrowUp', 'ArrowDown', 'w', 's']

function isTypingTarget(t) {
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
}

export default function Pong() {
  const canvasRef = useRef(null)
  const stateRef = useRef(null)
  const keysRef = useRef({})
  // Paused and deaf to keys while minimized or behind another window
  const active = useWindowActive()
  const activeRef = useRef(active)
  const pointerYRef = useRef(null)
  const [screen, setScreen] = useState('start') // start | playing | gameover
  const [final, setFinal] = useState(null) // { player, ai } once a match ends

  const resetBall = useCallback((state, serveDir) => {
    const { w, h } = state
    const dir = serveDir || (Math.random() > 0.5 ? 1 : -1)
    const angle = (Math.random() - 0.5) * 0.8 // narrow serve angle
    state.ball = {
      x: w / 2,
      y: h / 2,
      vx: dir * BALL_SPEED_INIT,
      vy: Math.sin(angle) * 2,
      speed: BALL_SPEED_INIT,
    }
    state.serveDelay = 40 // brief pause before ball moves
  }, [])

  const initState = useCallback((canvas) => {
    const w = canvas.width
    const h = canvas.height
    const state = {
      w, h,
      player: { y: h / 2 - PADDLE_H / 2 },
      ai: { y: h / 2 - PADDLE_H / 2 },
      ball: null,
      playerScore: 0,
      aiScore: 0,
      serveDelay: 0,
      rallies: 0,
      lastHit: null, // 'player' or 'ai'
      over: false,
    }
    resetBall(state, 1)
    return state
  }, [resetBall])

  const startGame = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = canvas.parentElement.clientWidth
    canvas.height = canvas.parentElement.clientHeight
    stateRef.current = initState(canvas)
    setScreen('playing')
  }, [initState])

  // Held keys are dropped when the window goes inactive or the browser loses focus
  useEffect(() => {
    activeRef.current = active
    if (!active) keysRef.current = {}
  }, [active])
  useEffect(() => {
    const onBlur = () => { keysRef.current = {} }
    window.addEventListener('blur', onBlur)
    return () => window.removeEventListener('blur', onBlur)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    if (!stateRef.current) {
      canvas.width = canvas.parentElement.clientWidth
      canvas.height = canvas.parentElement.clientHeight
      stateRef.current = initState(canvas)
    }

    // Keep the canvas bitmap and play field matched to the window size
    const fit = () => {
      const w = canvas.parentElement.clientWidth
      const h = canvas.parentElement.clientHeight
      if (!w || !h) return
      canvas.width = w
      canvas.height = h
      const s = stateRef.current
      if (!s) return
      s.w = w
      s.h = h
      s.player.y = Math.max(0, Math.min(h - PADDLE_H, s.player.y))
      s.ai.y = Math.max(0, Math.min(h - PADDLE_H, s.ai.y))
      s.ball.x = Math.max(BALL_R, Math.min(w - BALL_R, s.ball.x))
      s.ball.y = Math.max(BALL_R, Math.min(h - BALL_R, s.ball.y))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(canvas.parentElement)

    let raf

    const update = () => {
      const s = stateRef.current
      if (!s || s.over || screen !== 'playing') return
      const { w, h, ball, player, ai } = s

      // Serve delay
      if (s.serveDelay > 0) {
        s.serveDelay--
        return
      }

      // Player movement
      if (keysRef.current['ArrowUp'] || keysRef.current['w']) {
        player.y = Math.max(0, player.y - PADDLE_SPEED)
      }
      if (keysRef.current['ArrowDown'] || keysRef.current['s']) {
        player.y = Math.min(h - PADDLE_H, player.y + PADDLE_SPEED)
      }
      // Touch / mouse drag: paddle follows the pointer
      if (pointerYRef.current !== null) {
        const target = pointerYRef.current - PADDLE_H / 2
        const dy = Math.max(-TOUCH_SPEED, Math.min(TOUCH_SPEED, target - player.y))
        player.y = Math.max(0, Math.min(h - PADDLE_H, player.y + dy))
      }

      // AI — tracks ball when coming toward it, slight imperfection
      const aiCenter = ai.y + PADDLE_H / 2
      const aiTarget = ball.y
      if (ball.vx > 0) {
        // Ball coming toward AI — track it
        if (aiCenter < aiTarget - AI_REACTION_ZONE) {
          ai.y += Math.min(AI_SPEED, aiTarget - aiCenter)
        } else if (aiCenter > aiTarget + AI_REACTION_ZONE) {
          ai.y -= Math.min(AI_SPEED, aiCenter - aiTarget)
        }
      } else {
        // Ball going away — slowly return to center
        const center = h / 2
        if (aiCenter < center - 30) ai.y += AI_SPEED * 0.4
        else if (aiCenter > center + 30) ai.y -= AI_SPEED * 0.4
      }
      ai.y = Math.max(0, Math.min(h - PADDLE_H, ai.y))

      // Ball movement
      ball.x += ball.vx
      ball.y += ball.vy

      // Top/bottom bounce
      if (ball.y - BALL_R <= 0) {
        ball.y = BALL_R
        ball.vy = Math.abs(ball.vy)
      }
      if (ball.y + BALL_R >= h) {
        ball.y = h - BALL_R
        ball.vy = -Math.abs(ball.vy)
      }

      // Player paddle collision
      const pLeft = PADDLE_MARGIN
      const pRight = PADDLE_MARGIN + PADDLE_W
      if (
        ball.vx < 0 &&
        ball.x - BALL_R <= pRight &&
        ball.x + BALL_R >= pLeft &&
        ball.y >= player.y - BALL_R &&
        ball.y <= player.y + PADDLE_H + BALL_R
      ) {
        // Where on paddle did it hit? -1 to 1
        const hitPos = (ball.y - (player.y + PADDLE_H / 2)) / (PADDLE_H / 2)
        const newAngle = hitPos * (Math.PI / 3) // max 60 degree deflection
        ball.speed = Math.min(BALL_SPEED_MAX, ball.speed + 0.15)
        ball.vx = Math.cos(newAngle) * ball.speed
        ball.vy = Math.sin(newAngle) * ball.speed
        ball.x = pRight + BALL_R
        s.rallies++
        s.lastHit = 'player'
      }

      // AI paddle collision
      const aiLeft = w - PADDLE_MARGIN - PADDLE_W
      const aiRight = w - PADDLE_MARGIN
      if (
        ball.vx > 0 &&
        ball.x + BALL_R >= aiLeft &&
        ball.x - BALL_R <= aiRight &&
        ball.y >= ai.y - BALL_R &&
        ball.y <= ai.y + PADDLE_H + BALL_R
      ) {
        const hitPos = (ball.y - (ai.y + PADDLE_H / 2)) / (PADDLE_H / 2)
        const newAngle = Math.PI - hitPos * (Math.PI / 3)
        ball.speed = Math.min(BALL_SPEED_MAX, ball.speed + 0.15)
        ball.vx = Math.cos(newAngle) * ball.speed
        ball.vy = Math.sin(newAngle) * ball.speed
        ball.x = aiLeft - BALL_R
        s.rallies++
        s.lastHit = 'ai'
      }

      // Scoring
      if (ball.x + BALL_R < 0) {
        s.aiScore++
        if (s.aiScore >= WINNING_SCORE && s.aiScore - s.playerScore >= 2) {
          s.over = true
          setFinal({ player: s.playerScore, ai: s.aiScore })
          submitLoss('tabletennis')
          setScreen('gameover')
        } else {
          resetBall(s, 1) // serve toward player
        }
        s.rallies = 0
      }
      if (ball.x - BALL_R > w) {
        s.playerScore++
        if (s.playerScore >= WINNING_SCORE && s.playerScore - s.aiScore >= 2) {
          s.over = true
          setFinal({ player: s.playerScore, ai: s.aiScore })
          submitWin('tabletennis')
          setScreen('gameover')
        } else {
          resetBall(s, -1) // serve toward AI
        }
        s.rallies = 0
      }
    }

    const draw = () => {
      const s = stateRef.current
      if (!s) return
      const { w, h, ball, player, ai } = s

      // Table background — dark green
      ctx.fillStyle = '#1B5E20'
      ctx.fillRect(0, 0, w, h)

      // Table border
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 2
      ctx.strokeRect(2, 2, w - 4, h - 4)

      // Center line (net)
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'
      ctx.lineWidth = 2
      ctx.setLineDash([])
      ctx.beginPath()
      ctx.moveTo(w / 2, 0)
      ctx.lineTo(w / 2, h)
      ctx.stroke()

      // Net posts
      ctx.fillStyle = '#888'
      ctx.fillRect(w / 2 - 2, 0, 4, 6)
      ctx.fillRect(w / 2 - 2, h - 6, 4, 6)

      // Center circle
      ctx.strokeStyle = 'rgba(255,255,255,0.2)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(w / 2, h / 2, 40, 0, Math.PI * 2)
      ctx.stroke()

      // Score display — top center
      ctx.font = 'bold 32px "Courier New", monospace'
      ctx.textAlign = 'center'
      ctx.fillStyle = 'rgba(255,255,255,0.9)'
      ctx.fillText(`${s.playerScore}`, w / 2 - 36, 36)
      ctx.fillStyle = 'rgba(255,255,255,0.4)'
      ctx.fillText(':', w / 2, 36)
      ctx.fillStyle = 'rgba(255,255,255,0.9)'
      ctx.fillText(`${s.aiScore}`, w / 2 + 36, 36)

      // Player/CPU labels
      ctx.font = '10px monospace'
      ctx.fillStyle = 'rgba(255,255,255,0.3)'
      ctx.textAlign = 'left'
      ctx.fillText('YOU', 10, h - 8)
      ctx.textAlign = 'right'
      ctx.fillText('CPU', w - 10, h - 8)

      // Paddles — white with rounded ends
      ctx.fillStyle = '#fff'
      // Player paddle
      const pr = PADDLE_W / 2
      ctx.beginPath()
      ctx.arc(PADDLE_MARGIN + pr, player.y + pr, pr, Math.PI, 0)
      ctx.arc(PADDLE_MARGIN + pr, player.y + PADDLE_H - pr, pr, 0, Math.PI)
      ctx.closePath()
      ctx.fill()

      // AI paddle
      ctx.beginPath()
      ctx.arc(w - PADDLE_MARGIN - pr, ai.y + pr, pr, Math.PI, 0)
      ctx.arc(w - PADDLE_MARGIN - pr, ai.y + PADDLE_H - pr, pr, 0, Math.PI)
      ctx.closePath()
      ctx.fill()

      // Ball — white with shadow
      ctx.fillStyle = '#fff'
      ctx.shadowColor = 'rgba(0,0,0,0.4)'
      ctx.shadowBlur = 6
      ctx.shadowOffsetX = 2
      ctx.shadowOffsetY = 2
      ctx.beginPath()
      ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowColor = 'transparent'
      ctx.shadowBlur = 0
      ctx.shadowOffsetX = 0
      ctx.shadowOffsetY = 0

      // Ball highlight
      ctx.fillStyle = 'rgba(255,255,255,0.5)'
      ctx.beginPath()
      ctx.arc(ball.x - 2, ball.y - 2, 2.5, 0, Math.PI * 2)
      ctx.fill()

      // Serve indicator
      if (s.serveDelay > 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.5)'
        ctx.font = '12px monospace'
        ctx.textAlign = 'center'
        ctx.fillText('SERVE', w / 2, h / 2 + 30)
      }

      // Rally counter
      if (s.rallies > 2) {
        ctx.fillStyle = 'rgba(255,255,255,0.2)'
        ctx.font = '10px monospace'
        ctx.textAlign = 'center'
        ctx.fillText(`Rally: ${s.rallies}`, w / 2, h - 8)
      }
    }

    const loop = () => {
      if (!stateRef.current) return
      if (activeRef.current) update()
      draw()
      raf = requestAnimationFrame(loop)
    }

    const onKey = (e) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (e.type === 'keyup') {
        keysRef.current[key] = false
        return
      }
      if (!activeRef.current || isTypingTarget(e.target)) return
      if (GAME_KEYS.includes(key)) e.preventDefault()
      keysRef.current[key] = true
    }

    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKey)
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKey)
    }
  }, [initState, resetBall, screen])

  const pointerY = (e) => {
    const rect = canvasRef.current?.getBoundingClientRect()
    return rect ? e.clientY - rect.top : null
  }
  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    pointerYRef.current = pointerY(e)
  }
  const onPointerMove = (e) => {
    if (pointerYRef.current === null) return
    pointerYRef.current = pointerY(e)
  }
  const onPointerUp = () => { pointerYRef.current = null }

  return (
    <div className="flex flex-col h-full" style={{ background: '#1B5E20' }}>
      <div
        className="relative flex-1"
        style={{ minHeight: 0, touchAction: 'none' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

        {(screen === 'start' || screen === 'gameover') && (
          <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ zIndex: 2, background: 'rgba(0,0,0,0.7)' }}>
            <div className="text-center" style={{ fontFamily: 'monospace' }}>
              {screen === 'gameover' ? (
                <>
                  <div className="text-xl font-bold mb-1" style={{ color: '#fff' }}>
                    {final && final.player > final.ai ? 'You Win!' : 'CPU Wins'}
                  </div>
                  <div className="text-lg mb-1" style={{ color: '#8BC34A' }}>
                    {final ? `${final.player} - ${final.ai}` : ''}
                  </div>
                  <div className="text-xs mb-1" style={{ color: '#666' }}>
                    First to {WINNING_SCORE}, win by 2
                  </div>
                  <div className="text-xs mb-4" style={{ color: '#555' }}>
                    Record: {getGameScore('tabletennis').wins || 0}W - {getGameScore('tabletennis').losses || 0}L
                  </div>
                </>
              ) : (
                <>
                  <div className="text-2xl font-bold mb-1" style={{ color: '#fff' }}>
                    TABLE TENNIS
                  </div>
                  <div className="text-xs mb-1" style={{ color: '#8BC34A' }}>
                    First to {WINNING_SCORE}, win by 2
                  </div>
                  <div className="text-xs mb-1" style={{ color: '#666' }}>
                    ↑ ↓ or W/S to move paddle, or drag
                  </div>
                  <div className="text-xs mb-4" style={{ color: '#555' }}>
                    Record: {getGameScore('tabletennis').wins || 0}W - {getGameScore('tabletennis').losses || 0}L
                  </div>
                </>
              )}
              <button
                onClick={startGame}
                className="px-5 py-2 text-sm font-bold cursor-pointer border-none rounded"
                style={{ background: '#8BC34A', color: '#1B5E20', fontFamily: 'monospace' }}
              >
                {screen === 'gameover' ? 'Play Again' : 'Start Game'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
