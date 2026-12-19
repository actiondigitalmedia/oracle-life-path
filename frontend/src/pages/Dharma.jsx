import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import StarField from '../components/StarField'
import FlowerOfLifeLoader from '../components/FlowerOfLifeLoader'
import { dharmaQuestions, dharmaContent } from '../data/dharmaData'
import { apiFetch } from '../lib/api'

function Dharma() {
  const navigate = useNavigate()
  const userId = localStorage.getItem('userId')
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState([])
  const [selected, setSelected] = useState([])
  const [result, setResult] = useState(null)
  const [saving, setSaving] = useState(false)

  const question = dharmaQuestions[current]

  const toggleOption = (archetype) => {
    setSelected((prev) =>
      prev.includes(archetype)
        ? prev.filter((a) => a !== archetype)
        : [...prev, archetype]
    )
  }

  const handleNext = () => {
    if (!selected.length) return
    const nextAnswers = [...answers, selected]
    if (current === dharmaQuestions.length - 1) {
      const scores = {}
      nextAnswers.flat().forEach((a) => { scores[a] = (scores[a] || 0) + 1 })
      const top = Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0]
      setResult({ archetype: top, scores, answers: nextAnswers })
    } else {
      setAnswers(nextAnswers)
      setCurrent(current + 1)
      setSelected([])
    }
  }

  const handleBack = () => {
    if (current === 0) return
    const prev = answers[answers.length - 1] || []
    setSelected(Array.isArray(prev) ? prev : [prev])
    setAnswers(answers.slice(0, -1))
    setCurrent(current - 1)
  }

  const saveAndContinue = async () => {
    if (!userId) {
      navigate('/login')
      return
    }
    setSaving(true)
    try {
      const content = dharmaContent[result.archetype] || {}
      await apiFetch('/api/dharma', {
        method: 'POST',
        body: JSON.stringify({
          userId: Number(userId),
          archetype: result.archetype,
          scores: result.scores,
          answers: result.answers,
          purpose_statement: content.description || '',
          key_strengths: content.callings || [],
          recommended_path: content.inspiration || '',
        }),
      })
      navigate('/readings')
    } catch (err) {
      console.error(err)
      navigate('/readings')
    } finally {
      setSaving(false)
    }
  }

  const progress = useMemo(
    () => ((current + (result ? 1 : 0)) / dharmaQuestions.length) * 100,
    [current, result]
  )

  if (saving) {
    return (
      <div className="cosmic-page">
        <StarField />
        <FlowerOfLifeLoader text="Saving your dharma…" />
      </div>
    )
  }

  if (result) {
    const content = dharmaContent[result.archetype] || {}
    return (
      <div className="cosmic-page">
        <StarField />
        <div className="cosmic-panel" style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
          <p className="step-eyebrow">Step 3 of 3 · Dharma</p>
          <h1>{content.symbol || '✧'} {content.name || result.archetype}</h1>
          <div className="gold-divider" />
          <p className="reveal-blurb" style={{ fontStyle: 'italic' }}>{content.mantra}</p>
          <p style={{ marginTop: '1rem', lineHeight: 1.7 }}>{content.description}</p>
          <button style={{ width: '100%', marginTop: '1.75rem' }} onClick={saveAndContinue}>
            See Your Full Profile
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="cosmic-page">
      <StarField />
      <div className="cosmic-panel" style={{ position: 'relative', zIndex: 1 }}>
        <p className="step-eyebrow">Step 3 of 3 · Dharma Exploration</p>
        <h1>Discover Your Dharma</h1>
        <div className="gold-divider" />
        <div className="progress-track" style={{ marginBottom: '1.5rem' }}>
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
          Question {current + 1} of {dharmaQuestions.length} — select all that resonate
        </p>
        <AnimatePresence mode="wait">
          <motion.div
            key={question.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
          >
            <h2 style={{ fontSize: '1.35rem', marginBottom: '1.25rem' }}>{question.question}</h2>
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {question.options.map((opt) => (
                <button
                  key={opt.archetype + opt.text}
                  type="button"
                  className={selected.includes(opt.archetype) ? 'option-selected' : 'option-card'}
                  onClick={() => toggleOption(opt.archetype)}
                >
                  {opt.text}
                </button>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
          <button type="button" className="secondary" onClick={handleBack} disabled={current === 0}>
            Back
          </button>
          <button type="button" style={{ flex: 1 }} onClick={handleNext} disabled={!selected.length}>
            {current === dharmaQuestions.length - 1 ? 'Reveal Dharma' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default Dharma
