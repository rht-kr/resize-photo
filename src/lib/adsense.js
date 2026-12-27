// Safe, lazy Google AdSense loader.
// Activates ONLY when a real Publisher ID (ca-pub-XXXXXXXXXXXX) is set via VITE_ADSENSE_CLIENT.

const ADSENSE_CLIENT = (import.meta.env.VITE_ADSENSE_CLIENT || '').trim()

export const ADSENSE_SLOTS = {
  hub: (import.meta.env.VITE_ADSENSE_SLOT_HUB || '').trim(),
  footer: (import.meta.env.VITE_ADSENSE_SLOT_FOOTER || '').trim(),
}

export function isAdSenseConfigured() {
  return /^ca-pub-\d{10,}$/.test(ADSENSE_CLIENT)
}

export function getAdSenseClient() {
  return isAdSenseConfigured() ? ADSENSE_CLIENT : ''
}

let scriptPromise = null

export function loadAdSenseScript() {
  if (!isAdSenseConfigured() || typeof document === 'undefined') return Promise.resolve(false)
  if (scriptPromise) return scriptPromise

  scriptPromise = new Promise((resolve) => {
    const existing = document.querySelector('script[data-resizephoto-adsense="true"]')
    if (existing) {
      resolve(true)
      return
    }
    const script = document.createElement('script')
    script.async = true
    script.crossOrigin = 'anonymous'
    script.dataset.resizephotoAdsense = 'true'
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(ADSENSE_CLIENT)}`
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.head.appendChild(script)
  })

  return scriptPromise
}
