import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import FlowerOfLifeLoader from '../components/FlowerOfLifeLoader'
import { apiFetch } from '../lib/api'

// Dosha quiz questions
const doshaQuestions = [
  {
    id: 1,
    question: "How would you describe your body frame?",
    options: [
      { text: "Slim and light — I find it hard to gain weight", dosha: "Vata" },
      { text: "Medium and muscular — my weight stays fairly balanced", dosha: "Pitta" },
      { text: "Solid and rounded — I gain weight easily", dosha: "Kapha" },
    ],
  },
  {
    id: 2,
    question: "How is your natural energy throughout the day?",
    options: [
      { text: "Comes in bursts — I'm enthusiastic but tire quickly", dosha: "Vata" },
      { text: "Intense and focused — I push hard until I burn out", dosha: "Pitta" },
      { text: "Slow to start but steady and enduring", dosha: "Kapha" },
    ],
  },
  {
    id: 3,
    question: "How do you typically sleep?",
    options: [
      { text: "Lightly — my mind races and I wake easily", dosha: "Vata" },
      { text: "Moderately — I sleep well but wake alert", dosha: "Pitta" },
      { text: "Deeply — I could sleep for hours and still feel groggy", dosha: "Kapha" },
    ],
  },
  {
    id: 4,
    question: "How would you describe your digestion?",
    options: [
      { text: "Irregular — sometimes strong, sometimes bloated or gassy", dosha: "Vata" },
      { text: "Strong — I can eat almost anything and feel good", dosha: "Pitta" },
      { text: "Slow and steady — I don't feel hungry often", dosha: "Kapha" },
    ],
  },
  {
    id: 5,
    question: "How do you respond to stress?",
    options: [
      { text: "I become anxious, scattered, and overwhelmed", dosha: "Vata" },
      { text: "I become irritable, intense, and driven to control", dosha: "Pitta" },
      { text: "I withdraw, become quiet, and feel stuck", dosha: "Kapha" },
    ],
  },
  {
    id: 6,
    question: "Which best describes your mind?",
    options: [
      { text: "Quick and creative — many ideas but hard to focus", dosha: "Vata" },
      { text: "Sharp and precise — I think in goals and solutions", dosha: "Pitta" },
      { text: "Calm and steady — I think slowly but remember deeply", dosha: "Kapha" },
    ],
  },
  {
    id: 7,
    question: "How do you feel about change?",
    options: [
      { text: "I crave it — routine bores me", dosha: "Vata" },
      { text: "I welcome it when I can plan and lead it", dosha: "Pitta" },
      { text: "I resist it — I prefer what I know", dosha: "Kapha" },
    ],
  },
  {
    id: 8,
    question: "What is your skin naturally like?",
    options: [
      { text: "Dry, rough, or cool to the touch", dosha: "Vata" },
      { text: "Warm, oily, or prone to redness", dosha: "Pitta" },
      { text: "Thick, moist, and smooth", dosha: "Kapha" },
    ],
  },
  {
    id: 9,
    question: "How do you make decisions?",
    options: [
      { text: "Impulsively — I change my mind often", dosha: "Vata" },
      { text: "Decisively — I decide fast and commit", dosha: "Pitta" },
      { text: "Deliberately — I need time to feel certain", dosha: "Kapha" },
    ],
  },
  {
    id: 10,
    question: "Which environment feels most natural to you?",
    options: [
      { text: "Warm, bright, and stimulating", dosha: "Vata" },
      { text: "Cool, fresh, and open", dosha: "Pitta" },
      { text: "Warm, cozy, and grounded", dosha: "Kapha" },
    ],
  },
]

// Dosha content for results
const doshaContent = {
  Vata: {
    name: "Vata",
    element: "Air & Ether",
    symbol: "wind",
    mantra: "I am the wind that carries seeds of possibility",
    description: "Vata is the energy of movement and change. Like the wind and ether from which it is born, Vata people are quick, creative, and full of ideas. They move through the world with lightness and enthusiasm, always seeking novelty and connection. When in balance, Vata is the spark of inspiration, the gift of adaptability, and the joy of discovery.",
    traits: ["Creative", "Enthusiastic", "Quick-minded", "Intuitive", "Adaptable", "Expressive"],
    imbalance: "Anxiety, scattered focus, insomnia, dry skin, digestive irregularity",
    practices: {
      diet: [
        "Favor warm, cooked, oily, and nourishing foods",
        "Root vegetables, ghee, soups, stews, and warm milk",
        "Eat at regular times — consistency grounds Vata",
      ],
      movement: [
        "Gentle, grounding yoga (Yin, restorative, Hatha)",
        "Walking in nature, especially on earth or sand",
        "Tai chi or qigong for fluid, flowing movement",
      ],
      rituals: [
        "Warm oil self-massage (Abhyanga) before bathing",
        "Wake and sleep at consistent times",
        "Warm herbal tea in the morning (ginger, ashwagandha)",
      ],
    },
  },
  Pitta: {
    name: "Pitta",
    element: "Fire & Water",
    symbol: "fire",
    mantra: "I am the flame that illuminates and transforms",
    description: "Pitta is the energy of transformation and intelligence. Born of fire and water, Pitta people are driven, perceptive, and powerfully purposeful. They have the gift of focus — the ability to cut through confusion and move toward their goals with burning clarity. When in balance, Pitta is the light of discernment, the fire of leadership, and the warmth of passionate love.",
    traits: ["Focused", "Driven", "Intelligent", "Courageous", "Organized", "Passionate"],
    imbalance: "Anger, inflammation, perfectionism, burnout, skin redness, acidity",
    practices: {
      diet: [
        "Favor cooling, sweet, and bitter foods",
        "Cucumber, coconut, leafy greens, sweet fruits",
        "Avoid excessive spice, alcohol, caffeine, and red meat",
      ],
      movement: [
        "Cooling, non-competitive exercise",
        "Swimming, moonlit walks, restorative yoga",
        "Avoid hot yoga or intense midday exercise",
      ],
      rituals: [
        "Cool rose water face wash in the morning",
        "Take breaks — schedule non-doing time daily",
        "Evening walks to release the day's fire",
      ],
    },
  },
  Kapha: {
    name: "Kapha",
    element: "Earth & Water",
    symbol: "earth",
    mantra: "I am the earth that holds and sustains all life",
    description: "Kapha is the energy of nourishment and stability. Born of earth and water, Kapha people are steady, loving, and deeply loyal. They are the foundations upon which communities are built — reliable, patient, and capable of profound devotion. When in balance, Kapha is the warmth of belonging, the strength of commitment, and the gift of unconditional love.",
    traits: ["Loving", "Patient", "Loyal", "Grounded", "Strong", "Nurturing"],
    imbalance: "Lethargy, depression, attachment, weight gain, congestion, resistance to change",
    practices: {
      diet: [
        "Favor light, warm, spiced, and stimulating foods",
        "Pungent spices like ginger, black pepper, turmeric",
        "Skip breakfast if not hungry — Kapha benefits from fasting",
      ],
      movement: [
        "Vigorous, energizing exercise daily",
        "Running, cycling, dynamic yoga (Vinyasa, Ashtanga)",
        "Morning exercise is best — it counters Kapha's heaviness",
      ],
      rituals: [
        "Dry brushing before bathing to stimulate circulation",
        "Wake before sunrise — the most energizing time for Kapha",
        "Connect with inspiring people who motivate you",
      ],
    },
  },
}

// StarField background component
function StarField() {
  const stars = useMemo(() => {
    return Array.from({ length: 80 }, (_, i) => ({
      id: i,
      top: Math.random() * 100,
      left: Math.random() * 100,
      size: Math.random() * 2 + 0.5,
      opacity: Math.random() * 0.5 + 0.1,
      animDelay: Math.random() * 4,
      animDuration: Math.random() * 3 + 2,
    }))
  }, [])

  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 0 }}>
      {stars.map((star) => (
        <div
          key={star.id}
          style={{
            position: 'absolute',
            top: `${star.top}%`,
            left: `${star.left}%`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            borderRadius: '50%',
            backgroundColor: star.id % 5 === 0 ? 'rgba(139, 92, 246, 0.7)' : 'rgba(255, 255, 255, 0.5)',
            opacity: star.opacity,
            animation: `twinkle ${star.animDuration}s ${star.animDelay}s ease-in-out infinite alternate`,
          }}
        />
      ))}
      <style>{`
        @keyframes twinkle {
          from { opacity: 0.1; transform: scale(1); }
          to { opacity: 0.7; transform: scale(1.2); }
        }
      `}</style>
    </div>
  )
}

// Progress indicator
function ProgressOrbs({ current, total }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
        {Array.from({ length: total }).map((_, i) => (
          <div
            key={i}
            style={{
              width: i === current ? '24px' : '8px',
              height: '8px',
              borderRadius: '4px',
              background: i < current 
                ? 'var(--color-primary)' 
                : i === current 
                ? 'linear-gradient(90deg, var(--color-primary), var(--color-secondary))'
                : 'rgba(255,255,255,0.2)',
              transition: 'all 0.3s ease',
              boxShadow: i === current ? '0 0 10px var(--color-primary)' : 'none',
            }}
          />
        ))}
      </div>
      <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
        Question {current + 1} of {total}
      </p>
    </div>
  )
}

// Quiz phase component
function DoshaQuiz({ onComplete }) {
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState([])
  const [selected, setSelected] = useState(null)
  const [direction, setDirection] = useState(1)

  const question = doshaQuestions[current]

  const handleNext = () => {
    if (!selected) return
    const newAnswers = [...answers, selected]
    if (current === doshaQuestions.length - 1) {
      const scores = { Vata: 0, Pitta: 0, Kapha: 0 }
      newAnswers.forEach((d) => { scores[d]++ })
      onComplete(scores, newAnswers)
    } else {
      setDirection(1)
      setAnswers(newAnswers)
      setCurrent(current + 1)
      setSelected(null)
    }
  }

  const handleBack = () => {
    if (current === 0) return
    setDirection(-1)
    const prev = answers[answers.length - 1]
    setAnswers(answers.slice(0, -1))
    setCurrent(current - 1)
    setSelected(prev)
  }

  return (
    <div style={{ position: 'relative', zIndex: 10, maxWidth: '700px', margin: '0 auto', padding: '2rem 1rem' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <p className="step-eyebrow">Step 2 of 3 · Ayurvedic Dosha</p>
        <p style={{ fontSize: '0.75rem', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--color-text-muted)', marginBottom: '0.5rem' }}>
          Ayurvedic Assessment
        </p>
        <h2 style={{ fontSize: 'clamp(1.5rem, 4vw, 2.25rem)', fontWeight: '400', marginBottom: '1rem' }}>
          Discover Your Dosha
        </h2>
        <ProgressOrbs current={current} total={doshaQuestions.length} />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={current}
          initial={{ opacity: 0, x: direction * 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: direction * -30 }}
          transition={{ duration: 0.3 }}
        >
          <div className="reading-card" style={{ padding: '2rem', marginBottom: '1.5rem', textAlign: 'center' }}>
            <p style={{ fontSize: 'clamp(1.1rem, 3vw, 1.4rem)', fontWeight: '400', lineHeight: 1.5 }}>
              {question.question}
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {question.options.map((option, i) => (
              <button
                key={i}
                onClick={() => setSelected(option.dosha)}
                style={{
                  padding: '1.25rem 1.5rem',
                  textAlign: 'left',
                  background: selected === option.dosha 
                    ? 'rgba(139, 92, 246, 0.15)' 
                    : 'rgba(255, 255, 255, 0.03)',
                  border: `1px solid ${selected === option.dosha ? 'var(--color-primary)' : 'var(--color-border)'}`,
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: selected === option.dosha ? '0 0 15px rgba(139, 92, 246, 0.2)' : 'none',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                  <div
                    style={{
                      marginTop: '0.25rem',
                      width: '16px',
                      height: '16px',
                      borderRadius: '50%',
                      border: `2px solid ${selected === option.dosha ? 'var(--color-primary)' : 'var(--color-border)'}`,
                      background: selected === option.dosha 
                        ? 'radial-gradient(circle, var(--color-primary) 40%, transparent 60%)' 
                        : 'transparent',
                      flexShrink: 0,
                      transition: 'all 0.2s ease',
                    }}
                  />
                  <p style={{ color: 'var(--color-text)', lineHeight: 1.5, margin: 0 }}>
                    {option.text}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </motion.div>
      </AnimatePresence>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2rem' }}>
        <button
          onClick={handleBack}
          disabled={current === 0}
          className="secondary"
          style={{ 
            opacity: current === 0 ? 0.3 : 1, 
            cursor: current === 0 ? 'not-allowed' : 'pointer',
            padding: '0.75rem 1.5rem'
          }}
        >
          Back
        </button>

        <button
          onClick={handleNext}
          disabled={!selected}
          style={{ 
            opacity: selected ? 1 : 0.5, 
            cursor: selected ? 'pointer' : 'not-allowed',
            padding: '0.75rem 2rem'
          }}
        >
          {current === doshaQuestions.length - 1 ? 'Reveal My Dosha' : 'Continue'}
        </button>
      </div>
    </div>
  )
}

// Results phase component
function DoshaResults({ scores, answers }) {
  const navigate = useNavigate()
  const userId = localStorage.getItem('userId')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1])
  const dominant = sorted[0][0]
  const secondary = sorted[1][0]
  const content = doshaContent[dominant]

  const doshaColors = {
    Vata: { glow: 'rgba(168, 85, 247, 0.3)', border: 'rgba(168, 85, 247, 0.6)' },
    Pitta: { glow: 'rgba(251, 146, 60, 0.3)', border: 'rgba(251, 146, 60, 0.6)' },
    Kapha: { glow: 'rgba(34, 197, 94, 0.3)', border: 'rgba(34, 197, 94, 0.6)' },
  }

  const doshaSymbols = {
    Vata: '💨',
    Pitta: '🔥',
    Kapha: '🌿',
  }

  const saveResults = async () => {
    if (!userId) {
      navigate('/login')
      return
    }

    setSaving(true)
    try {
      const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1])
      const response = await apiFetch('/api/dosha', {
        method: 'POST',
        body: JSON.stringify({
          userId: parseInt(userId),
          scores,
          dominant: ranked[0]?.[0],
          secondary: ranked[1]?.[0],
          answers: answers.reduce((acc, dosha, i) => {
            acc[`q${i + 1}`] = dosha
            return acc
          }, {})
        })
      })

      if (response.ok) {
        setSaved(true)
        navigate('/dharma')
      }
    } catch (error) {
      console.error('Failed to save dosha results:', error)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ position: 'relative', zIndex: 10, maxWidth: '800px', margin: '0 auto', padding: '2rem 1rem' }}>
      {saving && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(13,13,43,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <FlowerOfLifeLoader text="Saving your dosha…" />
        </div>
      )}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <p className="step-eyebrow">Step 2 of 3 · Ayurvedic Dosha</p>
          <p style={{ fontSize: '0.75rem', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--color-text-muted)', marginBottom: '0.5rem' }}>
            Your Elemental Nature
          </p>
          <h2 style={{ fontSize: 'clamp(1.5rem, 4vw, 2.25rem)', fontWeight: '400' }}>
            Your Primary Dosha
          </h2>
        </div>

        {/* Main result card */}
        <div 
          className="reading-card"
          style={{ 
            padding: '2.5rem', 
            textAlign: 'center',
            border: `1px solid ${doshaColors[dominant].border}`,
            boxShadow: `0 0 30px ${doshaColors[dominant].glow}`,
            marginBottom: '2rem'
          }}
        >
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>
            {doshaSymbols[dominant]}
          </div>
          <h3 style={{ fontSize: '2.5rem', color: 'var(--color-primary)', marginBottom: '0.5rem' }}>
            {content.name}
          </h3>
          <p style={{ fontSize: '1rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: '1.5rem' }}>
            {content.element}
          </p>
          <p style={{ fontStyle: 'italic', color: 'var(--color-text)', marginBottom: '1.5rem', fontSize: '1.1rem' }}>
            "{content.mantra}"
          </p>
          <p style={{ lineHeight: 1.7, color: 'var(--color-text)', maxWidth: '550px', margin: '0 auto' }}>
            {content.description}
          </p>

          {/* Score bars */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '3rem', marginTop: '2rem' }}>
            {sorted.map(([dosha, score]) => (
              <div key={dosha} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>{dosha}</span>
                <div style={{ 
                  width: '8px', 
                  height: '50px', 
                  borderRadius: '4px', 
                  background: 'rgba(255,255,255,0.1)', 
                  position: 'relative',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    position: 'absolute',
                    bottom: 0,
                    width: '100%',
                    height: `${(score / 10) * 100}%`,
                    borderRadius: '4px',
                    background: dosha === dominant ? 'var(--color-primary)' : 'rgba(139, 92, 246, 0.3)',
                    transition: 'height 0.6s ease'
                  }} />
                </div>
                <span style={{ fontSize: '0.85rem', fontWeight: '600' }}>{score}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Traits */}
        <div className="reading-card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
          <h4 style={{ color: 'var(--color-primary)', marginBottom: '1rem' }}>Key Traits</h4>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {content.traits.map((trait) => (
              <span 
                key={trait}
                style={{ 
                  background: 'var(--color-primary)', 
                  color: 'white',
                  padding: '0.35rem 0.9rem', 
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.85rem'
                }}
              >
                {trait}
              </span>
            ))}
          </div>
        </div>

        {/* Imbalance signs */}
        <div className="reading-card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
          <h4 style={{ color: 'var(--color-primary)', marginBottom: '0.75rem' }}>Signs of Imbalance</h4>
          <p style={{ color: 'var(--color-text)', lineHeight: 1.6 }}>{content.imbalance}</p>
        </div>

        {/* Recommendations */}
        <div className="reading-card" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
          <h4 style={{ color: 'var(--color-primary)', marginBottom: '1.25rem' }}>Balancing Practices</h4>
          
          <div style={{ marginBottom: '1.5rem' }}>
            <h5 style={{ fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.75rem', color: 'var(--color-text-muted)' }}>
              Diet
            </h5>
            <ul style={{ paddingLeft: '1.25rem', lineHeight: 1.7 }}>
              {content.practices.diet.map((item, i) => (
                <li key={i} style={{ marginBottom: '0.35rem' }}>{item}</li>
              ))}
            </ul>
          </div>
          
          <div style={{ marginBottom: '1.5rem' }}>
            <h5 style={{ fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.75rem', color: 'var(--color-text-muted)' }}>
              Movement
            </h5>
            <ul style={{ paddingLeft: '1.25rem', lineHeight: 1.7 }}>
              {content.practices.movement.map((item, i) => (
                <li key={i} style={{ marginBottom: '0.35rem' }}>{item}</li>
              ))}
            </ul>
          </div>
          
          <div>
            <h5 style={{ fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.75rem', color: 'var(--color-text-muted)' }}>
              Daily Rituals
            </h5>
            <ul style={{ paddingLeft: '1.25rem', lineHeight: 1.7 }}>
              {content.practices.rituals.map((item, i) => (
                <li key={i} style={{ marginBottom: '0.35rem' }}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <button onClick={saveResults} disabled={saving}>
            {saving ? 'Saving…' : 'Save & Continue to Dharma'}
          </button>
        </div>
      </motion.div>
    </div>
  )
}

// Main Dosha page
export default function Dosha() {
  const [phase, setPhase] = useState('quiz') // 'quiz' or 'results'
  const [scores, setScores] = useState(null)
  const [answers, setAnswers] = useState([])

  const handleQuizComplete = (doshaScores, doshaAnswers) => {
    setScores(doshaScores)
    setAnswers(doshaAnswers)
    setPhase('results')
  }

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(160deg, #0D0D2B 0%, #12103A 60%, #0A0A1E 100%)',
      position: 'relative'
    }}>
      <StarField />
      
      {phase === 'quiz' ? (
        <DoshaQuiz onComplete={handleQuizComplete} />
      ) : (
        <DoshaResults scores={scores} answers={answers} />
      )}
    </div>
  )
}
