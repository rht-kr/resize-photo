import { useEffect, useRef } from 'react'
import { ADSENSE_SLOTS, getAdSenseClient, isAdSenseConfigured, loadAdSenseScript } from '../../lib/adsense'

/**
 * Policy-compliant Google AdSense responsive ad unit.
 * - Renders live Google Ad when VITE_ADSENSE_CLIENT + slot ID are configured.
 * - In local DEV without IDs, displays a sleek preview placeholder showing exact ad placement.
 * - In PROD without IDs, renders nothing (no broken blank boxes!).
 */
export function AdSlot({ slotKey = 'footer', className = '' }) {
  const insRef = useRef(null)
  const pushedRef = useRef(false)
  const client = getAdSenseClient()
  const slotId = ADSENSE_SLOTS[slotKey] || ''
  const ready = isAdSenseConfigured() && Boolean(slotId)

  useEffect(() => {
    if (!ready || pushedRef.current) return undefined
    let cancelled = false
    loadAdSenseScript().then((loaded) => {
      if (cancelled || !loaded || !insRef.current || pushedRef.current) return
      try {
        ;(window.adsbygoogle = window.adsbygoogle || []).push({})
        pushedRef.current = true
      } catch {
        // Ignore duplicate push errors from browser extensions or StrictMode
      }
    })
    return () => { cancelled = true }
  }, [ready])

  if (!ready) {
    if (!import.meta.env.DEV) return null
    return (
      <div className={`ad-slot-shell ad-slot-dev ${className}`} aria-label="Ad placement preview">
        <span className="ad-label mono">ADVERTISEMENT · PREVIEW</span>
        <div className="ad-dev-box">
          <strong>Google AdSense Slot ({slotKey})</strong>
          <small className="mono">Add VITE_ADSENSE_CLIENT &amp; VITE_ADSENSE_SLOT_{slotKey.toUpperCase()} in .env.local to go live</small>
        </div>
      </div>
    )
  }

  return (
    <aside className={`ad-slot-shell ${className}`} aria-label="Advertisement">
      <span className="ad-label mono">ADVERTISEMENT</span>
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: 'block', minHeight: 90, width: '100%' }}
        data-ad-client={client}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  )
}
