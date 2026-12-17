import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

function localToday() {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}

function offsetForDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  const noon = new Date(year, month - 1, day, 12, 0, 0)
  return -noon.getTimezoneOffset() / 60
}

function emptySlots(positions) {
  return Object.fromEntries(positions.map((position) => [position.id, { name: '', reversed: false }]))
}

function Daily() {
  const navigate = useNavigate()
  const [userId] = useState(() => localStorage.getItem('userId'))
  const [date, setDate] = useState(localToday)
  const [positions, setPositions] = useState([])
  const [cardNames, setCardNames] = useState([])
  const [slots, setSlots] = useState({})
  const [reading, setReading] = useState(null)
  const [history, setHistory] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!userId) {
      navigate('/login')
      return
    }

    fetch('/api/daily/cards')
      .then((response) => response.json().then((data) => ({ ok: response.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) throw new Error(data.error || 'Could not load the deck')
        setPositions(data.positions || [])
        setCardNames(data.cards || [])
        setSlots(emptySlots(data.positions || []))
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [navigate, userId])

  useEffect(() => {
    if (!userId || positions.length === 0) return

    let cancelled = false
    fetch(`/api/daily/${userId}?date=${date}`)
      .then((response) => response.json())
      .then((data) => {
        if (cancelled) return
        const saved = data.reading
        setReading(saved)
        const next = emptySlots(positions)
        const spread = saved && saved.reading_data && saved.reading_data.spread
        if (Array.isArray(spread)) {
          for (const card of spread) {
            if (next[card.position]) {
              next[card.position] = { name: card.name, reversed: !!card.reversed }
            }
          }
        }
        setSlots(next)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [userId, date, positions])

  useEffect(() => {
    if (!userId) return
    fetch(`/api/daily/${userId}/history`)
      .then((response) => response.json())
      .then((data) => setHistory(data.days || []))
      .catch(() => {})
  }, [userId, reading])

  const updateSlot = (positionId, patch) => {
    setSlots((current) => ({
      ...current,
      [positionId]: { ...current[positionId], ...patch }
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    const cards = positions
      .map((position) => ({
        position: position.id,
        name: (slots[position.id] && slots[position.id].name || '').trim(),
        reversed: !!(slots[position.id] && slots[position.id].reversed)
      }))
      .filter((card) => card.name)

    if (cards.length === 0) {
      setError('Enter at least one card you flipped.')
      return
    }

    setSaving(true)
    try {
      const response = await fetch('/api/daily', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          date,
          utc_offset_hours: offsetForDate(date),
          cards
        })
      })
      const data = await response.json()
      if (!response.ok) {
        setError(data.message || data.error || 'Could not save this reading')
        return
      }
      setReading(data.reading)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (!userId) return null
  if (loading) return <div className="container"><p>Loading the deck...</p></div>

  const sky = reading && reading.reading_data && reading.reading_data.day_sky
  const status = reading && reading.interpretation_status

  return (
    <div className="container">
      <h1>Today's cards</h1>
      <p className="lede">
        Flip your own deck, then enter the cards. This reading uses those cards,
        your saved profile, and the sky at noon on the date you pick.
      </p>

      <form onSubmit={handleSubmit}>
        <div className="form-group" style={{ maxWidth: '16rem' }}>
          <label htmlFor="reading-date">Date</label>
          <input
            id="reading-date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            required
          />
        </div>

        <div className="daily-slots">
          {positions.map((position) => {
            const slot = slots[position.id] || { name: '', reversed: false }
            return (
              <div className="reading-card" key={position.id}>
                <h3>{position.label}</h3>
                <div className="form-group">
                  <label htmlFor={`card-${position.id}`}>Card</label>
                  <input
                    id={`card-${position.id}`}
                    list="tarot-card-names"
                    value={slot.name}
                    onChange={(event) => updateSlot(position.id, { name: event.target.value })}
                    placeholder="Type the card you flipped"
                    autoComplete="off"
                  />
                </div>
                <label className="check-line">
                  <input
                    type="checkbox"
                    checked={slot.reversed}
                    onChange={(event) => updateSlot(position.id, { reversed: event.target.checked })}
                  />
                  Reversed
                </label>
              </div>
            )
          })}
        </div>
        <datalist id="tarot-card-names">
          {cardNames.map((name) => <option key={name} value={name} />)}
        </datalist>

        {error && (
          <p className="inline-error">
            {error}{' '}
            {error.toLowerCase().includes('profile') && <Link to="/profile">Go to your profile</Link>}
          </p>
        )}
        <button type="submit" disabled={saving}>
          {saving ? 'Reading...' : 'Read this day'}
        </button>
      </form>

      {sky && (
        <div className="reading-card" style={{ marginTop: '1.5rem' }}>
          <h3>This day's sky</h3>
          <p>
            Moon in {sky.moon.sign} {sky.moon.degree}° · {sky.moon.phase}
          </p>
          {sky.transits && sky.transits.length > 0 && (
            <ul className="transit-list">
              {sky.transits.slice(0, 8).map((transit) => (
                <li key={`${transit.transit}-${transit.natal}-${transit.kind}`}>
                  {transit.transit} {transit.kind} natal {transit.natal}
                  {' '}({transit.orb}°)
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {status === 'needs_key' && (
        <div className="needs-key">
          <p>
            The cards and the sky are saved. Written guidance appears when the
            server has an interpretation key. Nothing was filled in from a book of meanings.
          </p>
        </div>
      )}

      {status === 'ready' && reading.interpretation && (
        <div className="reading-card">
          <h3>Guidance</h3>
          <p className="guidance">{reading.interpretation}</p>
        </div>
      )}

      {history.length > 0 && (
        <div style={{ marginTop: '1.5rem' }}>
          <h3>Past days</h3>
          <ul className="history-list">
            {history.map((day) => (
              <li key={day.reading_date}>
                <button type="button" className="button-quiet" onClick={() => setDate(day.reading_date)}>
                  {day.reading_date}
                </button>
                <span>
                  {(day.spread || []).map((card) => card.name).join(' · ') || 'No cards'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export default Daily
