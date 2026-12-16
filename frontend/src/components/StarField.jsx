import { useEffect, useRef } from 'react'

const LINK_DISTANCE = 112
const GRAB_DISTANCE = 188
const MAX_PARTICLES = 140
const MIN_PARTICLES = 52

function particleCount(width, height) {
  const count = Math.round((width * height) / 7800)
  return Math.max(MIN_PARTICLES, Math.min(MAX_PARTICLES, count))
}

function makeParticle(width, height) {
  const rose = Math.random() < 0.13
  const bright = Math.random() < 0.15
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.24,
    vy: (Math.random() - 0.5) * 0.24,
    r: bright ? 1.45 + Math.random() * 1.05 : 0.4 + Math.random() * 0.95,
    rose,
    tw: Math.random() * Math.PI * 2,
    twSpeed: 0.005 + Math.random() * 0.012,
    base: bright ? 0.78 + Math.random() * 0.22 : 0.3 + Math.random() * 0.4
  }
}

function starColor(rose, alpha) {
  if (rose) return `rgba(233, 118, 140, ${alpha})`
  return `rgba(236, 238, 246, ${alpha})`
}

export default function StarField() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const parent = canvas?.parentElement
    if (!canvas || !parent) return

    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    let reduced = motionQuery.matches
    let particles = []
    let width = 0
    let height = 0
    let raf = 0
    let running = false
    let onScreen = true
    let pageVisible = document.visibilityState === 'visible'
    const mouse = { x: 0, y: 0, on: false }

    const resize = () => {
      const rect = parent.getBoundingClientRect()
      const nextW = Math.max(1, rect.width)
      const nextH = Math.max(1, rect.height)
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(nextW * dpr)
      canvas.height = Math.round(nextH * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      if (width > 0 && height > 0 && particles.length) {
        const sx = nextW / width
        const sy = nextH / height
        for (const p of particles) {
          p.x *= sx
          p.y *= sy
        }
        const target = particleCount(nextW, nextH)
        if (particles.length < target) {
          for (let i = particles.length; i < target; i += 1) {
            particles.push(makeParticle(nextW, nextH))
          }
        } else if (particles.length > target + 10) {
          particles.length = target
        }
      } else {
        const target = particleCount(nextW, nextH)
        particles = Array.from({ length: target }, () => makeParticle(nextW, nextH))
      }

      width = nextW
      height = nextH
      if (reduced) draw()
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      ctx.lineCap = 'round'
      const linkDist2 = LINK_DISTANCE * LINK_DISTANCE

      for (let i = 0; i < particles.length; i += 1) {
        const a = particles[i]
        for (let j = i + 1; j < particles.length; j += 1) {
          const b = particles[j]
          const dx = a.x - b.x
          const dy = a.y - b.y
          const d2 = dx * dx + dy * dy
          if (d2 > linkDist2) continue
          const dist = Math.sqrt(d2)
          const alpha = (1 - dist / LINK_DISTANCE) * 0.4
          ctx.strokeStyle = `rgba(214, 208, 222, ${alpha})`
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.stroke()
        }
      }

      if (!reduced && mouse.on) {
        const grab2 = GRAB_DISTANCE * GRAB_DISTANCE
        for (const p of particles) {
          const dx = p.x - mouse.x
          const dy = p.y - mouse.y
          const d2 = dx * dx + dy * dy
          if (d2 > grab2) continue
          const dist = Math.sqrt(d2)
          const alpha = (1 - dist / GRAB_DISTANCE) * 0.58
          ctx.strokeStyle = `rgba(233, 132, 152, ${alpha})`
          ctx.lineWidth = 1.05
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.lineTo(mouse.x, mouse.y)
          ctx.stroke()
        }
      }

      for (const p of particles) {
        const twinkle = reduced ? 1 : 0.8 + Math.sin(p.tw) * 0.2
        const alpha = Math.max(0.14, Math.min(1, p.base * twinkle))
        if (p.r > 1.6) {
          const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 7)
          halo.addColorStop(0, starColor(p.rose, alpha * 0.3))
          halo.addColorStop(1, starColor(p.rose, 0))
          ctx.fillStyle = halo
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r * 7, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.fillStyle = starColor(p.rose, alpha)
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }

    const step = () => {
      for (const p of particles) {
        p.x += p.vx
        p.y += p.vy
        p.tw += p.twSpeed
        if (p.x < -10) p.x = width + 10
        else if (p.x > width + 10) p.x = -10
        if (p.y < -10) p.y = height + 10
        else if (p.y > height + 10) p.y = -10
      }
      draw()
      if (running) raf = requestAnimationFrame(step)
    }

    const canAnimate = () => !reduced && onScreen && pageVisible

    const start = () => {
      if (running || !canAnimate()) return
      running = true
      raf = requestAnimationFrame(step)
    }

    const syncMotion = () => {
      if (canAnimate()) start()
      else {
        stop()
        if (onScreen && pageVisible) draw()
      }
    }

    const onMotionChange = () => {
      reduced = motionQuery.matches
      mouse.on = false
      syncMotion()
    }

    const onMove = (event) => {
      if (reduced) return
      const rect = canvas.getBoundingClientRect()
      const x = event.clientX - rect.left
      const y = event.clientY - rect.top
      mouse.x = x
      mouse.y = y
      mouse.on = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height
    }

    const onVisibility = () => {
      pageVisible = document.visibilityState === 'visible'
      syncMotion()
    }

    const resizeObserver = new ResizeObserver(() => resize())
    resizeObserver.observe(parent)
    resize()

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      syncMotion()
    })
    intersectionObserver.observe(canvas)

    syncMotion()

    motionQuery.addEventListener('change', onMotionChange)
    window.addEventListener('mousemove', onMove, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      stop()
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      motionQuery.removeEventListener('change', onMotionChange)
      window.removeEventListener('mousemove', onMove)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return (
    <div className="star-field" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  )
}
