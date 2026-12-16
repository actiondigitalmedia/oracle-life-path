import { Link } from 'react-router-dom'
import StarField from '../components/StarField'

function Home() {
  return (
    <>
      <section className="sky-hero">
        <StarField />
        <div className="sky-hero-copy">
          <h1>
            Welcome to
            <span>Oracle Life Path</span>
          </h1>
          <p>
            Discover your spiritual profile through ancient wisdom systems.
            Get personalized readings for numerology, astrology, Human Design, and Ayurvedic dosha.
          </p>
          <Link to="/register">
            <button type="button">Get Started</button>
          </Link>
        </div>
      </section>

      <div className="container">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem' }}>
          <div className="reading-card">
            <h3>Numerology</h3>
            <p>Discover your Life Path, Expression, Soul Urge, and Personality numbers.</p>
          </div>

          <div className="reading-card">
            <h3>Western Astrology</h3>
            <p>Explore your natal chart with planetary placements and aspects.</p>
          </div>

          <div className="reading-card">
            <h3>Jyotish Astrology</h3>
            <p>Vedic astrology with precise ayanamsha and nakshatra calculations.</p>
          </div>

          <div className="reading-card">
            <h3>Human Design</h3>
            <p>Understand your Type, Strategy, Authority, and Profile.</p>
          </div>

          <div className="reading-card">
            <h3>Ayurvedic Dosha</h3>
            <p>Determine your Vata, Pitta, and Kapha constitution.</p>
          </div>
        </div>
      </div>
    </>
  )
}

export default Home
