import { Link } from 'react-router-dom'
import HeroStarfield from '../components/HeroStarfield'

function Home() {
  const features = [
    {
      icon: '🔢',
      title: 'Numerology',
      description: 'Life Path, Expression, Soul Urge, and Personality from your name and birth date.'
    },
    {
      icon: '⭐',
      title: 'Western Astrology',
      description: 'Natal chart with planetary placements, houses, and aspects.'
    },
    {
      icon: '🕉️',
      title: 'Jyotish Astrology',
      description: 'Vedic chart with ayanamsha calculations and nakshatra themes.'
    },
    {
      icon: '◈',
      title: 'Human Design',
      description: 'A modern synthesis of Type, Strategy, Authority, and Profile for aligned living.'
    },
    {
      icon: '🍃',
      title: 'Ayurvedic Dosha',
      description: 'Vata, Pitta, and Kapha constitution with balance guidance.'
    },
    {
      icon: '✦',
      title: 'Dharma',
      description: 'Life-path archetype and purpose themes woven with the rest of your chart.'
    },
    {
      icon: '🐉',
      title: 'Cultural Zodiacs',
      description: 'Chinese, Mayan, Druidic, and Egyptian birth symbols in one narrative.'
    }
  ]

  return (
    <div className="home-page">
      <HeroStarfield>
        <div className="hero">
          <h1>Oracle Life Path</h1>
          <p className="hero-tagline">
            <span>You Are the Universe</span>
            <span>Know Thy Self</span>
          </p>
          <p>
            A woven map of your chart — numerology, Western and Jyotish astrology,
            Human Design, dosha, dharma, and cultural zodiacs — personalized in one place.
          </p>
          <Link to="/register">
            <button className="accent" style={{ fontSize: '1.1rem', padding: '1rem 2.5rem' }}>
              Begin Your Journey
            </button>
          </Link>
        </div>
      </HeroStarfield>

      <div className="home-below">
        <h2 style={{ textAlign: 'center', marginBottom: '0.5rem' }}>
          A woven map of your chart
        </h2>
        <p style={{ textAlign: 'center', marginBottom: '2rem', maxWidth: '640px', margin: '0 auto 2rem' }}>
          Multiple wisdom systems — some ancient, some modern — each offering a different lens on your nature and path.
        </p>

        <div className="feature-grid">
          {features.map((feature, index) => (
            <div className="feature-card" key={index}>
              <div className="icon">{feature.icon}</div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </div>
          ))}
        </div>

        <div style={{ textAlign: 'center', marginTop: '3rem', padding: '2rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>Ready to discover your path?</h3>
          <p style={{ marginBottom: '1.5rem', color: 'var(--color-text-muted)' }}>
            Create your free account and receive your complete spiritual profile.
          </p>
          <Link to="/register">
            <button>Create Free Account</button>
          </Link>
        </div>
      </div>
    </div>
  )
}

export default Home
