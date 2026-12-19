import { useEffect, useRef, useState } from 'react'

/**
 * Floating tip jar + PDF download controls for Readings.
 */
export default function ProfileActions({ onDownloadPdf, downloading }) {
  const [config, setConfig] = useState({ cashAppCashtag: '', cashAppLink: '' })
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const panelRef = useRef(null)

  useEffect(() => {
    fetch('/api/config/public')
      .then((r) => r.json())
      .then(setConfig)
      .catch(() => {})
  }, [])

  useEffect(() => {
    const onDoc = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const cashtag = (config.cashAppCashtag || '').replace(/^\$/, '')
  const link = config.cashAppLink || (cashtag ? `https://cash.app/$${cashtag}` : '')

  const copyCashtag = async () => {
    if (!cashtag) return
    try {
      await navigator.clipboard.writeText(`$${cashtag}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* ignore */
    }
  }

  return (
    <div
      ref={panelRef}
      className="profile-actions-fab"
      style={{
        position: 'fixed',
        right: '1rem',
        bottom: '1rem',
        zIndex: 80,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: '0.5rem',
      }}
    >
      {open && (
        <div
          className="cosmic-panel"
          style={{
            width: 'min(320px, calc(100vw - 2rem))',
            padding: '1rem',
            marginBottom: '0.25rem',
            boxShadow: '0 12px 40px rgba(0,0,0,0.45)',
          }}
        >
          <p className="step-eyebrow" style={{ marginBottom: '0.5rem' }}>Support (optional)</p>
          <p style={{ fontSize: '0.9rem', lineHeight: 1.5, marginBottom: '0.75rem' }}>
            Oracle Life Path is free in beta. If it helped you, a Cash App tip is appreciated — never required.
          </p>
          {link ? (
            <>
              <div style={{ textAlign: 'center', marginBottom: '0.75rem' }}>
                <img
                  src="/cashapp-qr.png"
                  alt={`Cash App QR for $${cashtag || 'tip'}`}
                  width={168}
                  height={168}
                  style={{
                    width: 168,
                    height: 168,
                    borderRadius: 12,
                    background: '#fff',
                    padding: 8,
                    display: 'block',
                    margin: '0 auto',
                  }}
                />
                {cashtag && (
                  <p style={{ marginTop: '0.5rem', fontSize: '0.95rem' }}>
                    ${cashtag}{' '}
                    <button type="button" className="linkish" onClick={copyCashtag} style={{ color: 'var(--color-primary-light)' }}>
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </p>
                )}
              </div>
              <a href={link} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>
                <button type="button" style={{ width: '100%' }}>
                  Tip via Cash App{cashtag ? ` ($${cashtag})` : ''}
                </button>
              </a>
            </>
          ) : (
            <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
              Cash App link coming soon — set CASH_APP_CASHTAG on the server.
            </p>
          )}
          <button type="button" className="secondary" style={{ width: '100%', marginTop: '0.5rem' }} onClick={() => setOpen(false)}>
            Maybe later
          </button>
        </div>
      )}
      <button type="button" onClick={onDownloadPdf} disabled={downloading}>
        {downloading ? 'Building PDF…' : 'Download PDF'}
      </button>
      <button type="button" className="secondary" onClick={() => setOpen((v) => !v)}>
        Support
      </button>
    </div>
  )
}
