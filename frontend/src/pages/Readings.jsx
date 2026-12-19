import { useState, useEffect, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import FlowerOfLifeLoader from '../components/FlowerOfLifeLoader'
import StarField from '../components/StarField'
import ProfileActions from '../components/ProfileActions'
import { apiFetch } from '../lib/api'

function Readings() {
  const [readings, setReadings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState(false)
  const printRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    const userId = localStorage.getItem('userId')
    if (!userId) {
      navigate('/login')
      return
    }
    if (!localStorage.getItem('token')) {
      navigate('/login')
      return
    }

    let cancelled = false
    let pollTimer = null

    const load = () =>
      apiFetch(`/api/profile/${userId}`)
        .then(async (res) => {
          if (res.status === 401) {
            navigate('/login')
            return null
          }
          return res.json()
        })
        .then(data => {
          if (cancelled || !data) return data
          setReadings(data)
          setLoading(false)
          return data
        })
        .catch(err => {
          console.error('Error fetching readings:', err)
          if (!cancelled) setLoading(false)
          return null
        })

    load().then(data => {
      if (!data) return
      const needsLlm =
        !data.numerology?.llm_interpretation ||
        !data.astrology?.llm_interpretation ||
        !data.humanDesign?.llm_interpretation ||
        !data.master?.llm_interpretation
      if (!needsLlm) return

      let attempts = 0
      pollTimer = setInterval(async () => {
        attempts += 1
        const next = await load()
        const done =
          next?.numerology?.llm_interpretation &&
          next?.astrology?.llm_interpretation &&
          next?.humanDesign?.llm_interpretation &&
          next?.master?.llm_interpretation
        if (done || attempts >= 36) {
          clearInterval(pollTimer)
        }
      }, 5000)
    })

    return () => {
      cancelled = true
      if (pollTimer) clearInterval(pollTimer)
    }
  }, [navigate])

  const handleDownloadPdf = async () => {
    if (!printRef.current) return
    setDownloading(true)
    try {
      const html2pdf = (await import('html2pdf.js')).default
      const name = (readings?.profile?.full_name || 'oracle').replace(/\s+/g, '-')
      await html2pdf()
        .set({
          margin: [14, 12, 14, 12],
          filename: `oracle-life-path-${name}.pdf`,
          image: { type: 'jpeg', quality: 0.92 },
          html2canvas: { scale: 2, useCORS: true, letterRendering: true },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
          pagebreak: { mode: ['css', 'legacy'], before: '.pdf-break', avoid: ['.reading-card', 'h3', 'h4'] },
        })
        .from(printRef.current)
        .save()
    } catch (err) {
      console.error('PDF error', err)
    } finally {
      setDownloading(false)
    }
  }

  if (loading) {
    return (
      <div className="cosmic-page">
        <StarField />
        <FlowerOfLifeLoader text="Loading your spiritual profile…" />
      </div>
    )
  }

  if (!readings || !readings.profile) {
    return (
      <div className="cosmic-page">
        <StarField />
        <div className="cosmic-panel" style={{ textAlign: 'center', position: 'relative', zIndex: 1 }}>
          <h2>No Readings Yet</h2>
          <p style={{ marginBottom: '1.5rem' }}>
            Complete your profile to generate your personalized spiritual readings.
          </p>
          <Link to="/profile">
            <button>Enter Birth Data</button>
          </Link>
        </div>
      </div>
    )
  }

  const parseJSON = (str) => {
    if (typeof str === 'object') return str
    try {
      return JSON.parse(str)
    } catch {
      return null
    }
  }

  const numerology = readings.numerology
  const astrology = readings.astrology
  const jyotish = readings.jyotish
  const humanDesign = readings.humanDesign
  const doshas = readings.doshas
  const dharma = readings.dharma
  const cultural = readings.cultural
  const master = readings.master

  return (
    <div className="cosmic-page">
      <StarField />
      <ProfileActions onDownloadPdf={handleDownloadPdf} downloading={downloading} />
      <div className="container" style={{ position: 'relative', zIndex: 1 }} ref={printRef}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h1>Your Spiritual Profile</h1>
        <p style={{ color: 'var(--color-text-muted)' }}>
          {readings.profile?.full_name} • Born {readings.profile?.birth_date}
        </p>
        {(!numerology?.llm_interpretation || !astrology?.llm_interpretation || !humanDesign?.llm_interpretation || !master?.llm_interpretation) && (
          <p style={{ marginTop: '0.75rem', fontSize: '0.9rem', color: 'var(--color-accent)' }}>
            Personalized AI write-ups are still generating — this page will refresh them automatically.
          </p>
        )}
      </div>
      
      <div style={{ display: 'grid', gap: '1.5rem' }}>
        <div className="reading-card" style={{ borderColor: 'rgba(201, 168, 76, 0.45)' }}>
          <h3>Master Profile</h3>
          {master?.llm_interpretation ? (
            <div style={{ marginTop: '1rem', lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>
              {master.llm_interpretation}
            </div>
          ) : (
            <p style={{ marginTop: '1rem', color: 'var(--color-text-muted)', lineHeight: 1.6 }}>
              Your master synthesis (drawing from numerology, astrology, Jyotish, Human Design, and cultural zodiacs) is still generating or awaiting AI configuration.
            </p>
          )}
        </div>

        {/* Numerology Section */}
        {numerology && (
          <div className="reading-card">
            <h3>🔢 Numerology</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
              <div>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Life Path</p>
                <p style={{ fontSize: '1.5rem', fontWeight: '600', color: 'var(--color-primary)' }}>{numerology.life_path}</p>
              </div>
              <div>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Expression</p>
                <p style={{ fontSize: '1.5rem', fontWeight: '600', color: 'var(--color-primary)' }}>{numerology.expression}</p>
              </div>
              <div>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Soul Urge</p>
                <p style={{ fontSize: '1.5rem', fontWeight: '600', color: 'var(--color-primary)' }}>{numerology.soul_urge}</p>
              </div>
              <div>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Personality</p>
                <p style={{ fontSize: '1.5rem', fontWeight: '600', color: 'var(--color-primary)' }}>{numerology.personality}</p>
              </div>
              <div>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Birthday</p>
                <p style={{ fontSize: '1.5rem', fontWeight: '600', color: 'var(--color-primary)' }}>{numerology.birthday}</p>
              </div>
            </div>

            
            {/* Life Path Interpretation */}
            {numerology.life_path_interpretation && (
              <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'var(--color-background)', borderRadius: 'var(--radius-sm)' }}>
                {(() => {
                  const lp = parseJSON(numerology.life_path_interpretation) || numerology.life_path_interpretation
                  return (
                    <>
                      <p style={{ fontWeight: '600', color: 'var(--color-primary)', marginBottom: '0.5rem' }}>
                        Life Path {numerology.life_path}: {typeof lp === 'object' ? lp.name : ''}
                      </p>
                      <p style={{ lineHeight: '1.6', color: 'var(--color-text)' }}>
                        {typeof lp === 'object' ? lp.interpretation : lp}
                      </p>
                    </>
                  )
                })()}
              </div>
            )}
            
            {/* Expression Interpretation */}
            {numerology.expression_interpretation && (
              <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--color-background)', borderRadius: 'var(--radius-sm)' }}>
                <p style={{ fontWeight: '600', color: 'var(--color-primary)', marginBottom: '0.5rem' }}>
                  Expression Number {numerology.expression}
                </p>
                <p style={{ lineHeight: '1.6', color: 'var(--color-text)' }}>
                  {numerology.expression_interpretation}
                </p>
              </div>
            )}
            
            {/* Soul Urge Interpretation */}
            {numerology.soul_urge_interpretation && (
              <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--color-background)', borderRadius: 'var(--radius-sm)' }}>
                <p style={{ fontWeight: '600', color: 'var(--color-primary)', marginBottom: '0.5rem' }}>
                  Soul Urge Number {numerology.soul_urge}
                </p>
                <p style={{ lineHeight: '1.6', color: 'var(--color-text)' }}>
                  {numerology.soul_urge_interpretation}
                </p>
              </div>
            )}
          </div>
        )}
        
        {/* Western Astrology Section */}
        {astrology && (
          <div className="reading-card">
            <h3>⭐ Western Astrology</h3>
            <div style={{ marginTop: '1rem' }}>
              {astrology.placements && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
                  {(parseJSON(astrology.placements) || []).slice(0, 10).map((p, i) => (
                    <div key={i} style={{ 
                      background: 'var(--color-background)', 
                      padding: '0.75rem 1rem', 
                      borderRadius: 'var(--radius-sm)' 
                    }}>
                      <span style={{ fontWeight: '500' }}>{p.body}:</span>{' '}
                      <span style={{ color: 'var(--color-primary)' }}>{p.sign}</span>{' '}
                      <span style={{ color: 'var(--color-text-muted)' }}>{p.degree}°</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            {/* Astrology Interpretations */}
            {astrology.interpretations && (
              <div style={{ marginTop: '1.5rem' }}>
                <h4 style={{ color: 'var(--color-primary)', marginBottom: '1rem' }}>Interpretations</h4>
                {Object.entries(parseJSON(astrology.interpretations) || {}).slice(0, 4).map(([planet, interp]) => (
                  <div key={planet} style={{ marginBottom: '1rem', padding: '1rem', background: 'var(--color-background)', borderRadius: 'var(--radius-sm)' }}>
                    <p style={{ fontWeight: '600', color: 'var(--color-primary)', marginBottom: '0.5rem', textTransform: 'capitalize' }}>
                      {planet}
                    </p>
                    <p style={{ lineHeight: '1.6', color: 'var(--color-text)' }}>
                      {typeof interp === 'object' ? interp.combined : interp}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        
        {/* Jyotish (Vedic) Section */}
        {jyotish && (
          <div className="reading-card">
            <h3>Jyotish (Vedic) Astrology</h3>
            <div style={{ marginTop: '1rem' }}>
              <p><strong>Ayanamsha:</strong> {jyotish.ayanamsha_used || 'lahiri'}</p>
              {(() => {
                const placements = parseJSON(jyotish.placements) || []
                const sun = placements.find((p) => (p.body || '').toLowerCase() === 'sun')
                const moon = placements.find((p) => (p.body || '').toLowerCase() === 'moon')
                return (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem', marginTop: '0.75rem' }}>
                    <div>
                      <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>Sidereal Sun</p>
                      <p style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--color-accent)' }}>{sun?.sign || '—'}</p>
                    </div>
                    <div>
                      <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>Sidereal Moon</p>
                      <p style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--color-accent)' }}>{moon?.sign || '—'}</p>
                    </div>
                  </div>
                )
              })()}
              {jyotish.nakshatras && (
                <p style={{ marginTop: '0.75rem' }}>
                  <strong>Moon Nakshatra:</strong>{' '}
                  <span style={{ color: 'var(--color-primary)' }}>
                    {(parseJSON(jyotish.nakshatras) || {}).moon}
                  </span>{' '}
                  Pada {(parseJSON(jyotish.nakshatras) || {}).moon_pada}
                </p>
              )}
              
              {/* Nakshatra Interpretation */}
              {jyotish.nakshatra_interpretation && (
                <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'var(--color-background)', borderRadius: 'var(--radius-sm)' }}>
                  {(() => {
                    const nakshatraInterp = parseJSON(jyotish.nakshatra_interpretation)
                    return nakshatraInterp && (
                      <>
                        <p style={{ fontWeight: '600', color: 'var(--color-primary)', marginBottom: '0.5rem' }}>
                          {nakshatraInterp.name} Nakshatra
                        </p>
                        {nakshatraInterp.deity && (
                          <p style={{ fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                            <strong>Deity:</strong> {nakshatraInterp.deity} • <strong>Ruler:</strong> {nakshatraInterp.ruling_planet}
                          </p>
                        )}
                        <p style={{ lineHeight: '1.6', color: 'var(--color-text)' }}>
                          {nakshatraInterp.interpretation}
                        </p>
                      </>
                    )
                  })()}
                </div>
              )}
              {jyotish.llm_interpretation ? (
                <div style={{ marginTop: '1.5rem', padding: '1.5rem', background: 'linear-gradient(135deg, rgba(201, 168, 76, 0.12), rgba(139, 92, 246, 0.06))', borderRadius: 'var(--radius-md)', border: '1px solid rgba(201, 168, 76, 0.25)' }}>
                  <h4 style={{ color: 'var(--color-accent)', marginBottom: '1rem' }}>Your Personalized Jyotish Reading</h4>
                  <div style={{ lineHeight: '1.8', whiteSpace: 'pre-wrap' }}>{jyotish.llm_interpretation}</div>
                </div>
              ) : (
                <p style={{ marginTop: '1.25rem', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
                  Rich AI Jyotish interpretation is not available yet. Re-save your birth profile after AI is configured, or wait if generation is still running.
                </p>
              )}
            </div>
          </div>
        )}

        <div className="reading-card" style={{ borderColor: 'rgba(201, 168, 76, 0.35)' }}>
          <h3>Cultural Zodiacs</h3>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginTop: '0.35rem' }}>
            Chinese, Mayan, Druidic, and Egyptian birth traditions
          </p>
          {cultural ? (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
                {['chinese', 'mayan', 'druidic', 'egyptian'].map((key) => {
                  const item = cultural[key] || {}
                  const titles = { chinese: 'Chinese', mayan: 'Mayan', druidic: 'Druidic', egyptian: 'Egyptian' }
                  return (
                    <div key={key} style={{ padding: '0.85rem', background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--radius-sm)' }}>
                      <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>{titles[key]}</p>
                      <p style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--color-accent)' }}>
                        {item.label || item.summary || '—'}
                      </p>
                      {item.summary && item.label && (
                        <p style={{ fontSize: '0.85rem', marginTop: '0.35rem', color: 'var(--color-text-muted)' }}>{item.summary}</p>
                      )}
                    </div>
                  )
                })}
              </div>
              {cultural.llm_interpretation ? (
                <div style={{ marginTop: '1.5rem', lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>
                  {cultural.llm_interpretation}
                </div>
              ) : (
                <p style={{ marginTop: '1rem', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
                  Labels above are ready. A woven AI interpretation of these four traditions will appear here once generation completes.
                </p>
              )}
            </>
          ) : (
            <p style={{ marginTop: '1rem', color: 'var(--color-text-muted)' }}>
              No cultural zodiac data yet. Open Profile and generate your chart again to calculate Chinese, Mayan, Druidic, and Egyptian signs.
              {' '}<Link to="/profile">Enter Birth Data</Link>
            </p>
          )}
        </div>
        
        {/* Human Design Section */}
        {humanDesign && (
          <div className="reading-card">
            <h3>◈ Human Design</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
              <div>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Type</p>
                <p style={{ fontSize: '1.25rem', fontWeight: '600', color: 'var(--color-primary)' }}>
                  {humanDesign.type || 'Calculating...'}
                </p>
              </div>
              <div>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Strategy</p>
                <p style={{ fontSize: '1.1rem', fontWeight: '500' }}>
                  {humanDesign.strategy || 'Calculating...'}
                </p>
              </div>
              <div>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Authority</p>
                <p style={{ fontSize: '1.1rem', fontWeight: '500' }}>
                  {humanDesign.authority || 'Calculating...'}
                </p>
              </div>
              <div>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Profile</p>
                <p style={{ fontSize: '1.1rem', fontWeight: '500' }}>
                  {humanDesign.profile || 'Calculating...'}
                </p>
              </div>
            </div>
            
            {/* Type Interpretation */}
            {humanDesign.type_interpretation && (
              <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'var(--color-background)', borderRadius: 'var(--radius-sm)' }}>
                {(() => {
                  const typeInterp = parseJSON(humanDesign.type_interpretation)
                  return typeInterp && (
                    <>
                      <p style={{ fontWeight: '600', color: 'var(--color-primary)', marginBottom: '0.5rem' }}>
                        {humanDesign.type} Type
                      </p>
                      {typeInterp.signature && (
                        <p style={{ fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                          <strong>Signature:</strong> {typeInterp.signature} • <strong>Not-Self:</strong> {typeInterp.not_self}
                        </p>
                      )}
                      <p style={{ lineHeight: '1.6', color: 'var(--color-text)' }}>
                        {typeInterp.interpretation}
                      </p>
                    </>
                  )
                })()}
              </div>
            )}
            
            {/* Authority Interpretation */}
            {humanDesign.authority_interpretation && (
              <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--color-background)', borderRadius: 'var(--radius-sm)' }}>
                {(() => {
                  const authInterp = parseJSON(humanDesign.authority_interpretation)
                  return authInterp && (
                    <>
                      <p style={{ fontWeight: '600', color: 'var(--color-primary)', marginBottom: '0.5rem' }}>
                        {humanDesign.authority} Authority
                      </p>
                      <p style={{ lineHeight: '1.6', color: 'var(--color-text)' }}>
                        {authInterp.interpretation}
                      </p>
                    </>
                  )
                })()}
              </div>
            )}
            
            {/* Profile Interpretation */}
            {humanDesign.profile_interpretation && (
              <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--color-background)', borderRadius: 'var(--radius-sm)' }}>
                {(() => {
                  const profInterp = parseJSON(humanDesign.profile_interpretation)
                  return profInterp && (
                    <>
                      <p style={{ fontWeight: '600', color: 'var(--color-primary)', marginBottom: '0.5rem' }}>
                        Profile {humanDesign.profile}: {profInterp.name}
                      </p>
                      <p style={{ lineHeight: '1.6', color: 'var(--color-text)' }}>
                        {profInterp.interpretation}
                      </p>
                    </>
                  )
                })()}
              </div>
            )}
            
            {/* Defined Centers */}
            {humanDesign.defined_centers && (
              <div style={{ marginTop: '1rem' }}>
                <p style={{ fontWeight: '600', marginBottom: '0.5rem' }}>Defined Centers:</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {(parseJSON(humanDesign.defined_centers) || []).map(center => (
                    <span key={center} style={{ 
                      background: 'var(--color-primary)', 
                      color: 'white', 
                      padding: '0.25rem 0.75rem', 
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.85rem'
                    }}>
                      {center}
                    </span>
                  ))}
                </div>
              </div>
            )}
            
            {humanDesign.undefined_centers && (
              <div style={{ marginTop: '0.75rem' }}>
                <p style={{ fontWeight: '600', marginBottom: '0.5rem' }}>Open Centers:</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {(parseJSON(humanDesign.undefined_centers) || []).map(center => (
                    <span key={center} style={{ 
                      background: 'var(--color-background)', 
                      border: '1px solid var(--color-border)',
                      padding: '0.25rem 0.75rem', 
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.85rem'
                    }}>
                      {center}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        
        {/* Ayurvedic Dosha Section */}
        {doshas && (
          <div className="reading-card">
            <h3>🍃 Ayurvedic Dosha</h3>
            <div style={{ marginTop: '1rem' }}>
              {doshas.dominant_dosha ? (
                <>
                  <div style={{ display: 'flex', gap: '2rem', marginBottom: '1rem' }}>
                    <div>
                      <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>Primary Dosha</p>
                      <p style={{ fontSize: '1.5rem', fontWeight: '600', color: 'var(--color-primary)' }}>
                        {doshas.dominant_dosha}
                      </p>
                    </div>
                    {doshas.secondary_dosha && (
                      <div>
                        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>Secondary Dosha</p>
                        <p style={{ fontSize: '1.25rem', fontWeight: '500' }}>
                          {doshas.secondary_dosha}
                        </p>
                      </div>
                    )}
                  </div>
                  {(doshas.vata_score != null) && (
                    <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '1rem' }}>
                      <span>Vata: {doshas.vata_score}</span>
                      <span>Pitta: {doshas.pitta_score}</span>
                      <span>Kapha: {doshas.kapha_score}</span>
                    </div>
                  )}
                  {doshas.llm_interpretation && (
                    <div style={{ lineHeight: '1.8', whiteSpace: 'pre-wrap', marginTop: '0.5rem' }}>
                      {doshas.llm_interpretation}
                    </div>
                  )}
                </>
              ) : (
                <p style={{ color: 'var(--color-text-muted)' }}>
                  Complete the Dosha questionnaire to see your results.{' '}
                  <Link to="/dosha">Take Dosha Quiz</Link>
                </p>
              )}
            </div>
          </div>
        )}

        {/* Dharma Section */}
        {dharma && (
          <div className="reading-card">
            <h3>✦ Dharma</h3>
            <div style={{ marginTop: '1rem' }}>
              {dharma.archetype && (
                <p style={{ fontSize: '1.35rem', fontWeight: 600, color: 'var(--color-accent)', marginBottom: '0.75rem' }}>
                  {dharma.archetype}
                </p>
              )}
              {dharma.purpose_statement && (
                <p style={{ lineHeight: 1.7, marginBottom: '1rem' }}>{dharma.purpose_statement}</p>
              )}
              {Array.isArray(dharma.key_strengths) && dharma.key_strengths.length > 0 && (
                <div style={{ marginBottom: '1rem' }}>
                  <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginBottom: '0.35rem' }}>Callings</p>
                  <ul style={{ paddingLeft: '1.25rem', lineHeight: 1.6 }}>
                    {dharma.key_strengths.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              {dharma.recommended_path && (
                <p style={{ fontStyle: 'italic', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>{dharma.recommended_path}</p>
              )}
              {dharma.llm_interpretation && (
                <div style={{ lineHeight: '1.8', whiteSpace: 'pre-wrap' }}>
                  {dharma.llm_interpretation}
                </div>
              )}
            </div>
          </div>
        )}
        {!dharma && (
          <div className="reading-card">
            <h3>✦ Dharma</h3>
            <p style={{ color: 'var(--color-text-muted)', marginTop: '0.75rem' }}>
              Complete the Dharma quiz to reveal your life-path archetype.{' '}
              <Link to="/dharma">Take Dharma Quiz</Link>
            </p>
          </div>
        )}
      </div>
      
      <div style={{ textAlign: 'center', marginTop: '2rem', display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link to="/dosha">
          <button className="secondary">Dosha Quiz</button>
        </Link>
        <Link to="/dharma">
          <button className="secondary">Dharma Quiz</button>
        </Link>
        <Link to="/profile">
          <button className="secondary">Update Birth Data</button>
        </Link>
      </div>
      </div>
    </div>
  )
}

export default Readings
