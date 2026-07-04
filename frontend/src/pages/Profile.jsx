import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'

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
  const debounceRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    const userId = localStorage.getItem('userId')
    if (!userId) {
      navigate('/login')
    }
  }, [navigate])

  // Once we have coordinates and a birth date/time, auto-detect the time
  // zone and UTC offset in effect on that exact date - most people have no
  // idea what their own UTC offset is, so we work it out for them.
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
      } catch (error) {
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
    const userId = localStorage.getItem('userId')

    try {
      const response = await fetch('/api/profile/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          ...formData,
          latitude: parseFloat(formData.latitude),
          longitude: parseFloat(formData.longitude),
          utc_offset_hours: parseFloat(formData.utc_offset_hours)
        })
      })
      const data = await response.json()
      if (response.ok) {
        alert('Profile saved successfully!')
        navigate('/readings')
      } else {
        alert(data.error || 'Failed to save profile')
      }
    } catch (error) {
      alert('Error: ' + error.message)
    }
  }

  return (
    <div className="container" style={{ maxWidth: '600px' }}>
      <h1>Enter Your Birth Data</h1>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Full Name</label>
          <input
            type="text"
            value={formData.full_name}
            onChange={(e) => setFormData({...formData, full_name: e.target.value})}
            required
          />
        </div>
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
          <label>
            Birth Time{' '}
            <span style={{ fontWeight: 'normal', color: '#aaa' }}>
              (be sure to set AM or PM correctly)
            </span>
          </label>
          <input
            type="time"
            value={formData.birth_time}
            onChange={(e) => setFormData({...formData, birth_time: e.target.value})}
            required
          />
        </div>
        <div className="form-group" style={{ position: 'relative' }}>
          <label>Birth Location (city, hospital, or address)</label>
          <input
            type="text"
            value={formData.birth_location}
            onChange={(e) => handleLocationChange(e.target.value)}
            placeholder="e.g., Mount Sinai Hospital, New York, NY"
            autoComplete="off"
            required
          />
          {searching && <small style={{ color: '#aaa' }}>Searching...</small>}
          {locationResolved && (
            <small style={{ color: '#6bcB77' }}>
              Coordinates found: {Number(formData.latitude).toFixed(4)}, {Number(formData.longitude).toFixed(4)}
            </small>
          )}
          {suggestions.length > 0 && (
            <ul style={{
              listStyle: 'none',
              position: 'absolute',
              zIndex: 10,
              width: '100%',
              background: '#16213e',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '8px',
              marginTop: '0.25rem',
              maxHeight: '220px',
              overflowY: 'auto'
            }}>
              {suggestions.map((match, i) => (
                <li
                  key={i}
                  onClick={() => selectSuggestion(match)}
                  style={{
                    padding: '0.6rem 0.75rem',
                    cursor: 'pointer',
                    borderBottom: i < suggestions.length - 1 ? '1px solid rgba(255,255,255,0.08)' : 'none'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(233,69,96,0.15)'}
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
            onClick={() => setManualCoords(true)}
            style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.3)', marginBottom: '1.5rem' }}
          >
            Can't find it? Enter coordinates manually
          </button>
        )}

        {manualCoords && (
          <>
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
          </>
        )}

        <div className="form-group">
          <label>Time Zone</label>
          {!manualOffset ? (
            <div>
              {detectingTimeZone && <small style={{ color: '#aaa', display: 'block' }}>Detecting time zone...</small>}
              {!detectingTimeZone && timeZoneName && (
                <small style={{ color: '#6bcB77', display: 'block' }}>
                  {timeZoneName} (UTC{formData.utc_offset_hours >= 0 ? '+' : ''}{formData.utc_offset_hours})
                </small>
              )}
              {!detectingTimeZone && !timeZoneName && (
                <small style={{ color: '#aaa', display: 'block' }}>
                  Detected automatically once location, date, and time are filled in.
                </small>
              )}
              <button
                type="button"
                onClick={() => setManualOffset(true)}
                style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.3)', marginTop: '0.5rem' }}
              >
                Enter UTC offset manually instead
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
        <button type="submit">Generate Readings</button>
      </form>
    </div>
  )
}

export default Profile
