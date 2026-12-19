import { useEffect, useRef } from 'react'

const SIGNS = [
  'aries',
  'taurus',
  'gemini',
  'cancer',
  'leo',
  'virgo',
  'libra',
  'scorpio',
  'sagittarius',
  'capricorn',
  'aquarius',
  'pisces',
]

function mulberry32(seed) {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

function strokePath(ctx, points, close = false) {
  if (!points.length) return
  ctx.beginPath()
  ctx.moveTo(points[0][0], points[0][1])
  for (let i = 1; i < points.length; i += 1) {
    ctx.lineTo(points[i][0], points[i][1])
  }
  if (close) ctx.closePath()
  ctx.stroke()
}

function drawGlyph(ctx, sign, s) {
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = Math.max(1.1, s * 0.045)

  switch (sign) {
    case 'aries': {
      ctx.beginPath()
      ctx.moveTo(-s * 0.42, s * 0.38)
      ctx.bezierCurveTo(-s * 0.55, -s * 0.05, -s * 0.28, -s * 0.52, 0, -s * 0.18)
      ctx.bezierCurveTo(s * 0.28, -s * 0.52, s * 0.55, -s * 0.05, s * 0.42, s * 0.38)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0, -s * 0.18)
      ctx.lineTo(0, s * 0.42)
      ctx.stroke()
      break
    }
    case 'taurus': {
      ctx.beginPath()
      ctx.arc(0, s * 0.12, s * 0.28, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-s * 0.42, -s * 0.08)
      ctx.bezierCurveTo(-s * 0.5, -s * 0.48, -s * 0.12, -s * 0.55, -s * 0.08, -s * 0.22)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(s * 0.42, -s * 0.08)
      ctx.bezierCurveTo(s * 0.5, -s * 0.48, s * 0.12, -s * 0.55, s * 0.08, -s * 0.22)
      ctx.stroke()
      break
    }
    case 'gemini': {
      ctx.beginPath()
      ctx.moveTo(-s * 0.28, -s * 0.42)
      ctx.lineTo(-s * 0.28, s * 0.42)
      ctx.moveTo(s * 0.28, -s * 0.42)
      ctx.lineTo(s * 0.28, s * 0.42)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-s * 0.42, -s * 0.38)
      ctx.quadraticCurveTo(0, -s * 0.52, s * 0.42, -s * 0.38)
      ctx.moveTo(-s * 0.42, s * 0.38)
      ctx.quadraticCurveTo(0, s * 0.52, s * 0.42, s * 0.38)
      ctx.stroke()
      break
    }
    case 'cancer': {
      ctx.beginPath()
      ctx.arc(-s * 0.16, -s * 0.08, s * 0.2, Math.PI * 0.15, Math.PI * 1.55)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(s * 0.16, s * 0.08, s * 0.2, Math.PI * 1.15, Math.PI * 0.55, true)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(-s * 0.16, -s * 0.08, s * 0.055, 0, Math.PI * 2)
      ctx.arc(s * 0.16, s * 0.08, s * 0.055, 0, Math.PI * 2)
      ctx.stroke()
      break
    }
    case 'leo': {
      ctx.beginPath()
      ctx.arc(-s * 0.16, s * 0.08, s * 0.2, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(s * 0.02, s * 0.02)
      ctx.bezierCurveTo(s * 0.18, -s * 0.42, s * 0.52, -s * 0.28, s * 0.38, s * 0.08)
      ctx.bezierCurveTo(s * 0.28, s * 0.32, s * 0.48, s * 0.42, s * 0.52, s * 0.22)
      ctx.stroke()
      break
    }
    case 'virgo': {
      strokePath(ctx, [
        [-s * 0.42, -s * 0.38],
        [-s * 0.42, s * 0.32],
      ])
      ctx.beginPath()
      ctx.moveTo(-s * 0.42, -s * 0.08)
      ctx.quadraticCurveTo(-s * 0.22, -s * 0.42, -s * 0.08, -s * 0.08)
      ctx.lineTo(-s * 0.08, s * 0.32)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-s * 0.08, -s * 0.08)
      ctx.quadraticCurveTo(s * 0.12, -s * 0.42, s * 0.26, -s * 0.08)
      ctx.lineTo(s * 0.26, s * 0.18)
      ctx.quadraticCurveTo(s * 0.26, s * 0.48, s * 0.48, s * 0.28)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(s * 0.18, s * 0.02)
      ctx.lineTo(s * 0.42, -s * 0.18)
      ctx.stroke()
      break
    }
    case 'libra': {
      ctx.beginPath()
      ctx.moveTo(-s * 0.46, s * 0.28)
      ctx.lineTo(s * 0.46, s * 0.28)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-s * 0.38, s * 0.08)
      ctx.quadraticCurveTo(0, -s * 0.42, s * 0.38, s * 0.08)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-s * 0.46, s * 0.42)
      ctx.lineTo(s * 0.46, s * 0.42)
      ctx.stroke()
      break
    }
    case 'scorpio': {
      strokePath(ctx, [
        [-s * 0.46, -s * 0.32],
        [-s * 0.46, s * 0.28],
      ])
      ctx.beginPath()
      ctx.moveTo(-s * 0.46, -s * 0.04)
      ctx.quadraticCurveTo(-s * 0.26, -s * 0.38, -s * 0.1, -s * 0.04)
      ctx.lineTo(-s * 0.1, s * 0.28)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-s * 0.1, -s * 0.04)
      ctx.quadraticCurveTo(s * 0.1, -s * 0.38, s * 0.24, -s * 0.04)
      ctx.lineTo(s * 0.24, s * 0.22)
      ctx.quadraticCurveTo(s * 0.24, s * 0.46, s * 0.46, s * 0.28)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(s * 0.34, s * 0.18)
      ctx.lineTo(s * 0.5, s * 0.08)
      ctx.lineTo(s * 0.38, s * 0.02)
      ctx.stroke()
      break
    }
    case 'sagittarius': {
      ctx.beginPath()
      ctx.moveTo(-s * 0.38, s * 0.38)
      ctx.lineTo(s * 0.34, -s * 0.34)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(s * 0.08, -s * 0.38)
      ctx.lineTo(s * 0.4, -s * 0.4)
      ctx.lineTo(s * 0.38, -s * 0.08)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-s * 0.08, -s * 0.02)
      ctx.lineTo(s * 0.12, s * 0.18)
      ctx.stroke()
      break
    }
    case 'capricorn': {
      ctx.beginPath()
      ctx.moveTo(-s * 0.42, -s * 0.28)
      ctx.quadraticCurveTo(-s * 0.18, -s * 0.5, -s * 0.08, -s * 0.12)
      ctx.lineTo(-s * 0.08, s * 0.22)
      ctx.quadraticCurveTo(-s * 0.08, s * 0.46, s * 0.18, s * 0.32)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-s * 0.08, -s * 0.02)
      ctx.quadraticCurveTo(s * 0.18, -s * 0.28, s * 0.38, 0)
      ctx.quadraticCurveTo(s * 0.5, s * 0.22, s * 0.28, s * 0.38)
      ctx.stroke()
      break
    }
    case 'aquarius': {
      for (const y of [-s * 0.16, s * 0.16]) {
        ctx.beginPath()
        ctx.moveTo(-s * 0.48, y)
        ctx.quadraticCurveTo(-s * 0.32, y - s * 0.16, -s * 0.16, y)
        ctx.quadraticCurveTo(0, y + s * 0.16, s * 0.16, y)
        ctx.quadraticCurveTo(s * 0.32, y - s * 0.16, s * 0.48, y)
        ctx.stroke()
      }
      break
    }
    case 'pisces': {
      ctx.beginPath()
      ctx.moveTo(-s * 0.18, -s * 0.42)
      ctx.bezierCurveTo(-s * 0.52, -s * 0.18, -s * 0.52, s * 0.18, -s * 0.18, s * 0.42)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(s * 0.18, -s * 0.42)
      ctx.bezierCurveTo(s * 0.52, -s * 0.18, s * 0.52, s * 0.18, s * 0.18, s * 0.42)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-s * 0.42, 0)
      ctx.lineTo(s * 0.42, 0)
      ctx.stroke()
      break
    }
    default:
      break
  }

  ctx.restore()
}

function makeStars(width, height, rand) {
  const layers = [
    { count: Math.round((width * height) / 900), depth: 0.16, size: [0.4, 1.05], alpha: [0.28, 0.62] },
    { count: Math.round((width * height) / 1800), depth: 0.4, size: [0.85, 1.7], alpha: [0.48, 0.86] },
    { count: Math.round((width * height) / 4200), depth: 0.82, size: [1.35, 2.6], alpha: [0.7, 1] },
  ]

  return layers.flatMap((layer) =>
    Array.from({ length: Math.max(24, layer.count) }, () => ({
      x: rand() * width,
      y: rand() * height,
      z: layer.depth,
      r: layer.size[0] + rand() * (layer.size[1] - layer.size[0]),
      a: layer.alpha[0] + rand() * (layer.alpha[1] - layer.alpha[0]),
      tw: rand() * Math.PI * 2,
      tws: 0.4 + rand() * 1.1,
      hue: rand() > 0.86 ? 'gold' : rand() > 0.72 ? 'lilac' : 'white',
    })),
  )
}

function starColor(star, alpha) {
  if (star.hue === 'gold') return `rgba(232, 209, 138, ${alpha})`
  if (star.hue === 'lilac') return `rgba(196, 184, 232, ${alpha})`
  return `rgba(236, 240, 255, ${alpha})`
}

export default function HeroStarfield({ children }) {
  const canvasRef = useRef(null)
  const wrapRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return undefined

    const ctx = canvas.getContext('2d', { alpha: false })
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const meteorRand = mulberry32(0x51f00d5e)
    let stars = []
    let width = 0
    let height = 0
    let raf = 0
    let running = true
    let start = performance.now()
    let lastPaint = start
    let meteor = null
    let nextMeteorAt = 500
    const pointer = { x: 0.5, y: 0.5 }

    const resize = () => {
      width = Math.max(1, Math.floor(window.innerWidth))
      height = Math.max(1, Math.floor(window.innerHeight))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      stars = makeStars(width, height, mulberry32(0x51a7f1e1 ^ width ^ (height << 8)))
    }

    const onPointer = (event) => {
      pointer.x = event.clientX / Math.max(window.innerWidth, 1)
      pointer.y = event.clientY / Math.max(window.innerHeight, 1)
    }

    const spawnMeteor = (t) => {
      const fromLeft = meteorRand() > 0.35
      const x = fromLeft ? -30 : width * (0.15 + meteorRand() * 0.7)
      const y = fromLeft ? height * (0.04 + meteorRand() * 0.28) : -24
      const speed = 620 + meteorRand() * 260
      const angle = fromLeft ? 0.42 + meteorRand() * 0.28 : 0.78 + meteorRand() * 0.32
      meteor = {
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        born: t,
        life: 980 + meteorRand() * 280,
        len: 110 + meteorRand() * 70,
      }
    }

    const drawMeteor = (t, dt) => {
      if (reduceMotion) return
      if (!meteor && t >= nextMeteorAt) {
        spawnMeteor(t)
        nextMeteorAt = t + 5000
      }
      if (!meteor) return
      const age = t - meteor.born
      if (age >= meteor.life) {
        meteor = null
        return
      }
      const step = Math.min(0.05, Math.max(0.001, dt / 1000))
      meteor.x += meteor.vx * step
      meteor.y += meteor.vy * step
      const fadeIn = Math.min(1, age / 90)
      const fadeOut = Math.max(0, 1 - age / meteor.life)
      const fade = fadeIn * fadeOut
      const mag = Math.hypot(meteor.vx, meteor.vy) || 1
      const tailX = meteor.x - (meteor.vx / mag) * meteor.len
      const tailY = meteor.y - (meteor.vy / mag) * meteor.len
      const trail = ctx.createLinearGradient(tailX, tailY, meteor.x, meteor.y)
      trail.addColorStop(0, 'rgba(255, 244, 214, 0)')
      trail.addColorStop(0.55, `rgba(232, 217, 168, ${0.35 * fade})`)
      trail.addColorStop(1, `rgba(255, 252, 240, ${0.95 * fade})`)
      ctx.save()
      ctx.strokeStyle = trail
      ctx.lineWidth = 2.1
      ctx.lineCap = 'round'
      ctx.shadowColor = `rgba(255, 236, 190, ${0.55 * fade})`
      ctx.shadowBlur = 10
      ctx.beginPath()
      ctx.moveTo(tailX, tailY)
      ctx.lineTo(meteor.x, meteor.y)
      ctx.stroke()
      ctx.beginPath()
      ctx.fillStyle = `rgba(255, 252, 240, ${0.95 * fade})`
      ctx.arc(meteor.x, meteor.y, 1.8, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    const drawSky = () => {
      const sky = ctx.createLinearGradient(0, 0, 0, height)
      sky.addColorStop(0, '#050514')
      sky.addColorStop(0.45, '#09091f')
      sky.addColorStop(1, '#0b0a22')
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, width, height)

      const nebulaA = ctx.createRadialGradient(width * 0.22, height * 0.28, 0, width * 0.22, height * 0.28, width * 0.42)
      nebulaA.addColorStop(0, 'rgba(78, 58, 140, 0.16)')
      nebulaA.addColorStop(1, 'rgba(78, 58, 140, 0)')
      ctx.fillStyle = nebulaA
      ctx.fillRect(0, 0, width, height)

      const nebulaB = ctx.createRadialGradient(width * 0.78, height * 0.62, 0, width * 0.78, height * 0.62, width * 0.38)
      nebulaB.addColorStop(0, 'rgba(201, 168, 76, 0.08)')
      nebulaB.addColorStop(1, 'rgba(201, 168, 76, 0)')
      ctx.fillStyle = nebulaB
      ctx.fillRect(0, 0, width, height)
    }

    const drawStars = (t) => {
      const px = (pointer.x - 0.5) * 18
      const py = (pointer.y - 0.5) * 12
      for (const star of stars) {
        const drift = reduceMotion ? 0 : t * 0.000012 * (0.35 + star.z)
        let x = star.x + drift * width * 0.08 + px * star.z
        let y = star.y + Math.sin(t * 0.00018 + star.tw) * (reduceMotion ? 0 : 4 * star.z) + py * star.z
        x = ((x % width) + width) % width
        y = ((y % height) + height) % height
        const twinkle = reduceMotion ? 1 : 0.62 + 0.38 * Math.sin(t * 0.001 * star.tws + star.tw)
        const alpha = Math.min(1, star.a * twinkle)
        ctx.beginPath()
        ctx.fillStyle = starColor(star, alpha)
        ctx.arc(x, y, star.r, 0, Math.PI * 2)
        ctx.fill()
        if (star.r > 1.5) {
          ctx.beginPath()
          ctx.fillStyle = starColor(star, alpha * 0.18)
          ctx.arc(x, y, star.r * 3.1, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }

    const drawZodiac = (t) => {
      const hero = wrap.getBoundingClientRect()
      const cx = hero.left + hero.width / 2
      const cy = hero.top + hero.height * 0.48
      const narrow = width < 720
      const radiusX = narrow ? width * 0.49 : Math.min(width, height) * 0.38
      const radiusY = narrow ? height * 0.46 : Math.min(width, height) * 0.36
      const spin = reduceMotion ? 0 : t * 0.000035

      ctx.save()
      ctx.strokeStyle = 'rgba(201, 168, 76, 0.18)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.ellipse(cx, cy, radiusX, radiusY, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(cx, cy, radiusX * 0.78, radiusY * 0.78, 0, 0, Math.PI * 2)
      ctx.stroke()

      SIGNS.forEach((sign, i) => {
        const angle = spin + (i / SIGNS.length) * Math.PI * 2 - Math.PI / 2
        const x = cx + Math.cos(angle) * radiusX
        const y = cy + Math.sin(angle) * radiusY
        const pulse = (reduceMotion ? 0.5 : 0.4 + 0.14 * Math.sin(t * 0.0007 + i)) * (narrow ? 0.72 : 1)
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(angle + Math.PI / 2)
        ctx.strokeStyle = `rgba(232, 217, 168, ${pulse})`
        ctx.shadowColor = 'rgba(201, 168, 76, 0.4)'
        ctx.shadowBlur = 8
        drawGlyph(ctx, sign, Math.max(14, Math.min(width, height) * (narrow ? 0.034 : 0.05)))
        ctx.restore()
      })
      ctx.restore()
    }

    const paint = (now) => {
      const t = now - start
      const dt = now - lastPaint
      lastPaint = now
      drawSky()
      drawStars(t)
      drawZodiac(t)
      drawMeteor(t, dt)
    }

    const frame = (now) => {
      if (!running) return
      paint(now)
      raf = window.requestAnimationFrame(frame)
    }

    resize()
    start = performance.now()
    paint(start)
    raf = window.requestAnimationFrame(frame)

    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onPointer)

    return () => {
      running = false
      window.cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointer)
    }
  }, [])

  return (
    <section className="home-hero" ref={wrapRef}>
      <canvas ref={canvasRef} className="home-hero-canvas" aria-hidden="true" />
      <div className="home-hero-copy">{children}</div>
    </section>
  )
}
