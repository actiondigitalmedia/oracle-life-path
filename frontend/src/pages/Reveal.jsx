import { Link, useLocation, useNavigate } from 'react-router-dom'
import StarField from '../components/StarField'
import { buildRevealBlurb } from '../lib/onboarding'

function Reveal() {
  const location = useLocation()
  const navigate = useNavigate()
  const chart = location.state?.chart

  if (!chart) {
    return (
      <div className="cosmic-page">
        <StarField />
        <div className="cosmic-panel" style={{ textAlign: 'center', position: 'relative', zIndex: 1 }}>
          <h1>Your first glimpse</h1>
          <p className="subtitle">Generate your birth profile first to see your short reveal.</p>
          <Link to="/profile"><button>Enter Birth Data</button></Link>
        </div>
      </div>
    )
  }

  const blurb = buildRevealBlurb(chart)

  return (
    <div className="cosmic-page">
      <StarField />
      <div className="cosmic-panel reveal-panel" style={{ position: 'relative', zIndex: 1 }}>
        <p className="step-eyebrow">Step 1 complete · Your first glimpse</p>
        <h1>A first look at your chart</h1>
        <div className="gold-divider" />
        <p className="reveal-blurb">{blurb}</p>
        <button
          style={{ width: '100%', marginTop: '1.5rem' }}
          onClick={() => navigate('/dosha')}
        >
          Continue to Dosha Quiz
        </button>
      </div>
    </div>
  )
}

export default Reveal
