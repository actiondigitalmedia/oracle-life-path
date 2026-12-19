export default function FlowerOfLifeLoader({ text = 'Calculating your chart…' }) {
  const circles = []
  const r = 28
  const cx = 100
  const cy = 100
  circles.push({ cx, cy })
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 2
    circles.push({
      cx: cx + r * Math.cos(angle),
      cy: cy + r * Math.sin(angle),
    })
  }
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 2 + Math.PI / 6
    circles.push({
      cx: cx + r * Math.sqrt(3) * Math.cos(angle),
      cy: cy + r * Math.sqrt(3) * Math.sin(angle),
    })
  }

  return (
    <div className="flower-loader" role="status" aria-live="polite">
      <svg
        className="flower-loader-svg"
        viewBox="0 0 200 200"
        width="140"
        height="140"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="flowerGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(201,168,76,0.45)" />
            <stop offset="100%" stopColor="rgba(201,168,76,0)" />
          </radialGradient>
        </defs>
        <circle cx="100" cy="100" r="90" fill="url(#flowerGlow)" />
        {circles.map((c, i) => (
          <circle
            key={i}
            cx={c.cx}
            cy={c.cy}
            r={r}
            fill="none"
            stroke="rgba(232,217,168,0.75)"
            strokeWidth="1.25"
          />
        ))}
      </svg>
      {text && <p className="flower-loader-text">{text}</p>}
    </div>
  )
}
