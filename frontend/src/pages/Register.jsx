import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { setAuth } from '../lib/api'

function Register() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    marketing_opt_in: false,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (!formData.email?.includes('@')) {
      setError('A valid email address is required')
      setLoading(false)
      return
    }
    
    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })
      const data = await response.json()
      if (response.ok) {
        setAuth({
          userId: data.userId || data.user?.id,
          token: data.token,
          refreshToken: data.refreshToken,
        })
        navigate('/profile')
      } else {
        setError(data.error || 'Registration failed')
      }
    } catch (err) {
      setError('Connection error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="container">
        <h1>Create Account</h1>
        <p className="subtitle">Begin your journey of self-discovery</p>
        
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
            <label>Username</label>
            <input
              type="text"
              value={formData.username}
              onChange={(e) => setFormData({...formData, username: e.target.value})}
              placeholder="Choose a username"
              required
            />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              placeholder="your@email.com"
              required
            />
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.35rem' }}>
              We collect your email for your account. Verification codes come later after domain mail is set up.
            </p>
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({...formData, password: e.target.value})}
              placeholder="Create a secure password"
              required
              minLength={6}
            />
          </div>
          <div className="form-group" style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
            <input
              id="marketing_opt_in"
              type="checkbox"
              checked={formData.marketing_opt_in}
              onChange={(e) => setFormData({ ...formData, marketing_opt_in: e.target.checked })}
              style={{ marginTop: '0.25rem' }}
            />
            <label htmlFor="marketing_opt_in" style={{ fontWeight: 400, fontSize: '0.9rem' }}>
              Optional: email me occasional guidance updates (you can unsubscribe later)
            </label>
          </div>
          <button type="submit" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>
        
        <div className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  )
}

export default Register
