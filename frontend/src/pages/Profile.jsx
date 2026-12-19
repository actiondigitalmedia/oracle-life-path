import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import FlowerOfLifeLoader from '../components/FlowerOfLifeLoader'
import StarField from '../components/StarField'
import { apiFetch } from '../lib/api'

function Profile() {
  const [formData, setFormData] = useState({
    full_name: '',
    birth_date: '',
    birth_time: '',
    birth_location: '',
    latitude: '',
    longitude: '',
    utc_offset_hours: ''
  })
  const [suggestions, setSuggestions] = useState([])
  const [searching, setSearching] = useState(false)
  const [locationResolved, setLocationResolved] = useState(false)
  const [manualCoords, setManualCoords] = useState(false)
  const [timeZoneName, setTimeZoneName] = useState('')
  const [detectingTimeZone, setDetectingTimeZone] = useState(false)
  const [manualOffset, setManualOffset] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const debounceRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    const userId = localStorage.getItem('userId')
    if (!userId) {
      navigate('/login')
    }
  }, [navigate])

  useEffect(() => {
    const { latitude, longitude, birth_date, birth_time } = formData
    if (manualOffset || !latitude || !longitude || !birth_date || !birth_time) {
      return
    }

    const controller = new AbortController()
    setDetectingTimeZone(true)
    const params = new URLSearchParams({ latitude, longitude, birth_date, birth_time })

    fetch(`/api/timezone?${params}`, { signal: controller.signal })
      .then((response) => response.json().then((data) => ({ ok: response.ok, data })))
      .then(({ ok, data }) => {
        if (ok) {
          setFormData((prev) => ({ ...prev, utc_offset_hours: data.utc_offset_hours }))
          setTimeZoneName(data.time_zone)
        }
      })
      .catch(() => {})
      .finally(() => setDetectingTimeZone(false))

    return () => controller.abort()
  }, [formData.latitude, formData.longitude, formData.birth_date, formData.birth_time, manualOffset])

  const handleLocationChange = (value) => {
    setFormData({ ...formData, birth_location: value })
    setLocationResolved(false)

    if (debounceRef.current) clearTimeout(debounceRef.current)

    if (value.trim().length < 3) {
      setSuggestions([])
      return
    }

    debounceRef.current = setTimeout(async () => {
      setSearching(true)
      try {
        const response = await fetch(`/api/geocode?q=${encodeURIComponent(value)}`)
        const data = await response.json()
        setSuggestions(response.ok ? data.matches : [])
      } catch (err) {
        setSuggestions([])
      } finally {
        setSearching(false)
      }
    }, 500)
  }

  const selectSuggestion = (match) => {
    setFormData({
      ...formData,
      birth_location: match.display_name,
      latitude: match.latitude,
      longitude: match.longitude
    })
    setSuggestions([])
    setLocationResolved(true)
    setManualCoords(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const userId = localStorage.getItem('userId')
    if (!userId) {
      setError('Please log in again before generating readings.')
      navigate('/login')
      return
    }

    const lat = parseFloat(formData.latitude)
    const lng = parseFloat(formData.longitude)
    const offset = parseFloat(formData.utc_offset_hours)

    if (!formData.full_name?.trim() || !formData.birth_date || !formData.birth_time) {
      setError('Name, birth date, and birth time are required.')
      return
    }
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      setError('Select a location from the suggestions (or enter coordinates manually) so we can place your chart.')
      return
    }
    if (!Number.isFinite(offset)) {
      setError('Time zone is missing. Wait for auto-detect, or enter the UTC offset manually.')
      return
    }

    setLoading(true)

    try {
      const response = await apiFetch('/api/profile/complete', {
        method: 'POST',
        body: JSON.stringify({
          userId: Number(userId) || userId,
          ...formData,
          latitude: lat,
          longitude: lng,
          utc_offset_hours: offset
        })
      })
      const data = await response.json()
      if (response.ok) {
        navigate('/reveal', { state: { chart: data } })
      } else {
        setError(data.error || 'Failed to generate readings')
      }
    } catch (err) {
      setError('Connection error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="cosmic-page">
        <StarField />
        <FlowerOfLifeLoader text="Calculating your chart…" />
      </div>
    )
  }

  return (
    <div className="auth-container" style={{ maxWidth: '560px' }}>
      <div className="container">
        <p className="step-eyebrow">Step 1 of 3 · Birth Profile</p>
        <h1>Your Birth Data</h1>
        <p className="subtitle">Enter your details to generate your spiritual profile</p>
        
        {error && (
          <div style={{ 
            background: 'rgba(216, 90, 90, 0.1)', 
            color: 'var(--color-error)',
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius-sm)',
            marginBottom: '1.5rem',
            fontSize: '0.9rem'
          }}>
            {error}
          </div>
        )}
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full Name (as given at birth)</label>
            <input
              type="text"
              value={formData.full_name}
              onChange={(e) => setFormData({...formData, full_name: e.target.value})}
              placeholder="Enter your full birth name"
              required
            />
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label>Birth Date</label>
              <input
                type="date"
                value={formData.birth_date}
                onChange={(e) => setFormData({...formData, birth_date: e.target.value})}
                required
              />
            </div>
            <div className="form-group">
              <label>Birth Time</label>
              <input
                type="time"
                value={formData.birth_time}
                onChange={(e) => setFormData({...formData, birth_time: e.target.value})}
                required
              />
            </div>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginTop: '-0.5rem', marginBottom: '1.5rem' }}>
            Tip: Check your birth certificate for accurate time
          </p>
          
          <div className="form-group" style={{ position: 'relative' }}>
            <label>Birth Location</label>
            <input
              type="text"
              value={formData.birth_location}
              onChange={(e) => handleLocationChange(e.target.value)}
              placeholder="City, hospital, or address"
              autoComplete="off"
              required
            />
            {searching && (
              <small style={{ color: 'var(--color-text-muted)', display: 'block', marginTop: '0.25rem' }}>
                Searching...
              </small>
            )}
            {locationResolved && (
              <small style={{ color: 'var(--color-success)', display: 'block', marginTop: '0.25rem' }}>
                ✓ Coordinates found: {Number(formData.latitude).toFixed(4)}, {Number(formData.longitude).toFixed(4)}
              </small>
            )}
            {suggestions.length > 0 && (
              <ul style={{
                listStyle: 'none',
                position: 'absolute',
                zIndex: 10,
                width: '100%',
                background: 'var(--color-white)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                marginTop: '0.25rem',
                maxHeight: '220px',
                overflowY: 'auto',
                boxShadow: 'var(--shadow-md)'
              }}>
                {suggestions.map((match, i) => (
                  <li
                    key={i}
                    onClick={() => selectSuggestion(match)}
                    style={{
                      padding: '0.75rem 1rem',
                      cursor: 'pointer',
                      borderBottom: i < suggestions.length - 1 ? '1px solid var(--color-border)' : 'none',
                      fontSize: '0.9rem',
                      color: 'var(--color-text)'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-background)'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                  >
                    {match.display_name}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {!manualCoords && (
            <button
              type="button"
              className="secondary"
              onClick={() => setManualCoords(true)}
              style={{ marginBottom: '1.5rem', fontSize: '0.9rem' }}
            >
              Can't find your location? Enter coordinates manually
            </button>
          )}

          {manualCoords && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label>Latitude</label>
                <input
                  type="number"
                  step="0.0001"
                  value={formData.latitude}
                  onChange={(e) => setFormData({...formData, latitude: e.target.value})}
                  placeholder="e.g., 40.7128"
                  required
                />
              </div>
              <div className="form-group">
                <label>Longitude</label>
                <input
                  type="number"
                  step="0.0001"
                  value={formData.longitude}
                  onChange={(e) => setFormData({...formData, longitude: e.target.value})}
                  placeholder="e.g., -74.0060"
                  required
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label>Time Zone</label>
            {!manualOffset ? (
              <div>
                {detectingTimeZone && (
                  <small style={{ color: 'var(--color-text-muted)', display: 'block' }}>
                    Detecting time zone...
                  </small>
                )}
                {!detectingTimeZone && timeZoneName && (
                  <div style={{ 
                    background: 'rgba(76, 175, 124, 0.1)', 
                    padding: '0.75rem 1rem', 
                    borderRadius: 'var(--radius-sm)',
                    marginBottom: '0.75rem'
                  }}>
                    <span style={{ color: 'var(--color-success)' }}>✓</span>{' '}
                    <strong>{timeZoneName}</strong> (UTC{formData.utc_offset_hours >= 0 ? '+' : ''}{formData.utc_offset_hours})
                  </div>
                )}
                {!detectingTimeZone && !timeZoneName && (
                  <small style={{ color: 'var(--color-text-muted)', display: 'block', marginBottom: '0.5rem' }}>
                    Detected automatically once location, date, and time are filled in.
                  </small>
                )}
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setManualOffset(true)}
                  style={{ fontSize: '0.9rem' }}
                >
                  Enter UTC offset manually
                </button>
              </div>
            ) : (
              <input
                type="number"
                step="0.5"
                value={formData.utc_offset_hours}
                onChange={(e) => setFormData({...formData, utc_offset_hours: e.target.value})}
                placeholder="e.g., -5 for EST"
                required
              />
            )}
          </div>
          
          <button type="submit" style={{ width: '100%', marginTop: '1rem' }} disabled={loading}>
            Generate My Chart
          </button>
        </form>
      </div>
    </div>
  )
}

export default Profile
