import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Link, useNavigate } from 'react-router-dom'
import Home from './pages/Home'
import Register from './pages/Register'
import Login from './pages/Login'
import Profile from './pages/Profile'
import Reveal from './pages/Reveal'
import Readings from './pages/Readings'
import Dosha from './pages/Dosha'
import Dharma from './pages/Dharma'
import { clearAuth, getRefreshToken, apiFetch } from './lib/api'

function NavBar() {
  const [userId, setUserId] = useState(() => localStorage.getItem('userId'))
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const sync = () => setUserId(localStorage.getItem('userId'))
    window.addEventListener('storage', sync)
    window.addEventListener('oracle-auth', sync)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('oracle-auth', sync)
    }
  }, [])

  const closeMenu = () => setMenuOpen(false)

  const handleLogout = async () => {
    const refreshToken = getRefreshToken()
    try {
      if (refreshToken) {
        await apiFetch('/api/auth/logout', {
          method: 'POST',
          body: JSON.stringify({ refreshToken }),
        })
      }
    } catch {
      /* ignore network errors — still clear local auth */
    }
    clearAuth()
    setUserId(null)
    closeMenu()
    window.dispatchEvent(new Event('oracle-auth'))
    navigate('/')
  }

  return (
    <nav className="navbar">
      <div className="nav-brand">
        <Link to="/" onClick={closeMenu}>
          <img src="/logo.jpeg" alt="" className="nav-logo" />
          <span className="nav-title">Oracle Life Path</span>
          <span className="beta-badge">Beta</span>
        </Link>
      </div>
      <button
        type="button"
        className="nav-toggle"
        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((v) => !v)}
      >
        {menuOpen ? '✕' : '☰'}
      </button>
      <div className={`nav-links${menuOpen ? ' open' : ''}`}>
        {!userId && <Link to="/" onClick={closeMenu}>Home</Link>}
        {userId ? (
          <>
            <Link to="/readings" onClick={closeMenu}>My Readings</Link>
            <Link to="/profile" onClick={closeMenu}>Profile</Link>
            <button type="button" className="linkish nav-logout" onClick={handleLogout}>
              Log out
            </button>
          </>
        ) : (
          <>
            <Link to="/login" onClick={closeMenu}>Login</Link>
            <Link to="/register" onClick={closeMenu}>
              <button style={{ padding: '0.5rem 1.25rem', fontSize: '0.9rem' }}>
                Get Started
              </button>
            </Link>
          </>
        )}
      </div>
    </nav>
  )
}

function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <NavBar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/register" element={<Register />} />
            <Route path="/login" element={<Login />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/reveal" element={<Reveal />} />
            <Route path="/dosha" element={<Dosha />} />
            <Route path="/dharma" element={<Dharma />} />
            <Route path="/readings" element={<Readings />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App
