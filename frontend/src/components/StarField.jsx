import { useMemo } from 'react'

export default function StarField({ count = 100 }) {
  const stars = useMemo(() => {
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      top: Math.random() * 100,
      left: Math.random() * 100,
      size: Math.random() * 2 + 0.5,
      opacity: Math.random() * 0.6 + 0.15,
      animDelay: Math.random() * 4,
      animDuration: Math.random() * 3 + 2,
    }))
  }, [count])

  return (
    <div className="starfield" aria-hidden="true">
      {stars.map((star) => (
        <div
          key={star.id}
          className="starfield-star"
          style={{
            top: `${star.top}%`,
            left: `${star.left}%`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            backgroundColor:
              star.id % 7 === 0
                ? 'rgba(201,168,76,0.85)'
                : star.id % 5 === 0
                ? 'rgba(180,160,220,0.7)'
                : 'rgba(255,255,255,0.55)',
            opacity: star.opacity,
            animationDuration: `${star.animDuration}s`,
            animationDelay: `${star.animDelay}s`,
          }}
        />
      ))}
    </div>
  )
}
