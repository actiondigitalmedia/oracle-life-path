import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'

function Readings() {
  const [readings, setReadings] = useState(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    const userId = localStorage.getItem('userId')
    if (!userId) {
      navigate('/login')
      return
    }

    fetch(`/api/profile/${userId}`)
      .then(res => res.json())
      .then(data => {
        setReadings(data)
        setLoading(false)
      })
      .catch(err => {
        console.error('Error fetching readings:', err)
        setLoading(false)
      })
  }, [navigate])

  if (loading) {
    return <div className="container"><p>Loading your readings...</p></div>
  }

  if (!readings) {
    return <div className="container"><p>No readings found. Please complete your profile first.</p></div>
  }

  return (
    <div className="container">
      <h1>Your Spiritual Profile</h1>
      <p className="lede">
        <Link to="/daily">Enter today's cards</Link> for guidance from the deck you flip,
        your profile, and this day's sky.
      </p>
      
      {readings.numerology && (
        <div className="reading-card">
          <h3>Numerology</h3>
          <p><strong>Life Path:</strong> {readings.numerology.life_path}</p>
          <p><strong>Expression:</strong> {readings.numerology.expression}</p>
          <p><strong>Soul Urge:</strong> {readings.numerology.soul_urge}</p>
          <p><strong>Personality:</strong> {readings.numerology.personality}</p>
          <p><strong>Birthday:</strong> {readings.numerology.birthday}</p>
        </div>
      )}
      
      {readings.astrology && (
        <div className="reading-card">
          <h3>Western Astrology</h3>
          <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
            {readings.astrology.placements && JSON.parse(readings.astrology.placements).map((p, i) => (
              <p key={i}><strong>{p.body}:</strong> {p.sign} {p.degree}°</p>
            ))}
          </div>
        </div>
      )}
      
      {readings.jyotish && (
        <div className="reading-card">
          <h3>Jyotish (Vedic) Astrology</h3>
          <p><strong>Ayanamsha:</strong> {readings.jyotish.ayanamsha_used} ({readings.jyotish.ayanamsha_value}°)</p>
          {readings.jyotish.nakshatras && (
            <p><strong>Moon Nakshatra:</strong> {JSON.parse(readings.jyotish.nakshatras).moon} Pada {JSON.parse(readings.jyotish.nakshatras).moon_pada}</p>
          )}
        </div>
      )}
      
      {readings.humanDesign && (
        <div className="reading-card">
          <h3>Human Design</h3>
          <p><strong>Type:</strong> {readings.humanDesign.type || 'Calculating...'}</p>
          <p><strong>Strategy:</strong> {readings.humanDesign.strategy || 'Calculating...'}</p>
          <p><strong>Authority:</strong> {readings.humanDesign.authority || 'Calculating...'}</p>
          <p><strong>Profile:</strong> {readings.humanDesign.profile || 'Calculating...'}</p>
        </div>
      )}
      
      {readings.doshas && (
        <div className="reading-card">
          <h3>Ayurvedic Dosha</h3>
          <p><strong>Dominant:</strong> {readings.doshas.dominant_dosha || 'Not assessed'}</p>
          <p><strong>Secondary:</strong> {readings.doshas.secondary_dosha || 'Not assessed'}</p>
          {readings.doshas.vata_score && (
            <p>Vata: {readings.doshas.vata_score} | Pitta: {readings.doshas.pitta_score} | Kapha: {readings.doshas.kapha_score}</p>
          )}
        </div>
      )}
    </div>
  )
}

export default Readings
