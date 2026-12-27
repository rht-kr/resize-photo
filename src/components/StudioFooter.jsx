import { useEffect, useState } from 'react'
import { ShieldCheck, Sparkles, X } from 'lucide-react'

const INFO_DOCS = {
  shortcuts: {
    title: 'Keyboard Shortcuts',
    body: [
      '⌘K / Ctrl+K — Open AI Command Omni-Bar (English & Hinglish)',
      '⌘V / Ctrl+V — Paste any photo directly from clipboard',
      'Space — Play / Pause in Video Lab',
      'S — Split clip at playhead in Video Lab',
      'D — Duplicate selected clip in Video Lab',
      'Ctrl+Z / Ctrl+Shift+Z — Undo / Redo edits',
    ],
  },
  guide: {
    title: 'How Local AI Works',
    body: [
      'Resize, compression, HEIC conversion, filters, smart crop, collage, meme maker, spot inpainting, and multi-track video editing run 100% inside your browser.',
      'AI Background Removal downloads a quantized segmentation model (~50 MB) once and caches it locally on your device.',
      'Optional Gemini Live AI in the Command Bar uses a secure server proxy (GEMINI_API_KEY stays strictly on the server).',
    ],
  },
  faq: {
    title: 'Help & FAQ',
    body: [
      'Is everything free without watermarks? Yes — every photo, collage, meme, avatar, and video exports with zero ResizePhoto branding.',
      'Does it open iPhone HEIC photos? Yes! HEIC/HEIF photos auto-convert locally to JPG in Chrome, Edge, Firefox, Android & Windows.',
      'Are exam preset sizes guaranteed? Starter values are editable starting points. Always verify dimensions, KB limits, format, and background rules against the latest official notification.',
    ],
  },
  install: {
    title: 'Install Mobile & Desktop App',
    body: [
      'Android (Chrome / Edge): Open Menu (⋮) → "Install app" or "Add to Home screen".',
      'iPhone / iPad (Safari): Tap Share (□↑) → "Add to Home Screen".',
      'Laptop (Chrome / Edge): Click the install icon in the address bar for standalone desktop app mode.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    body: [
      'Your images, selfies, signatures, collages, memes, and videos are processed locally in browser memory — never uploaded for editing or export.',
      'When live Gemini AI is enabled by the operator and Vision is toggled on, only a compact 384px thumbnail is sent via the server route to generate your requested command.',
      'Theme, export count, and saved-bytes counters stay in localStorage and can be cleared anytime.',
    ],
  },
  terms: {
    title: 'Terms of Use',
    body: [
      'ResizePhoto is provided "as is" for personal, educational, and creative editing.',
      'You keep 100% ownership and copyright of every exported photo, collage, meme, avatar, and video.',
      'Verify official portal specifications independently before submitting government or passport applications.',
    ],
  },
  cookies: {
    title: 'Local Storage & Advertising',
    body: [
      'Your theme preference, exported counter, and saved-bytes counter are stored locally in browser localStorage.',
      'When Google AdSense is enabled on the deployed site, Google and third-party vendors may use cookies to serve ads based on prior visits. You can manage ad preferences anytime at Google Ad Settings (adssettings.google.com).',
    ],
  },
  security: {
    title: 'Security & Transparency',
    body: [
      'All core photo, video, and creator tools run client-side with zero cloud uploads.',
      'Optional server AI credentials live strictly inside server environment variables with input sanitization and per-IP rate limiting.',
    ],
  },
}

export function StudioFooter({ onSelectView, onOpenCreatorTool, onInstallApp }) {
  const [activeDocKey, setActiveDocKey] = useState(null)
  const doc = activeDocKey ? INFO_DOCS[activeDocKey] : null

  useEffect(() => {
    if (!activeDocKey) return undefined
    const onKey = (e) => { if (e.key === 'Escape') setActiveDocKey(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeDocKey])

  const go = (view) => {
    onSelectView(view)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const goCreator = (tab) => {
    onOpenCreatorTool(tab)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <>
      <footer className="studio-footer" aria-label="Site footer">
        <div className="footer-grid">
          <div className="footer-brand-col">
            <button type="button" className="footer-logo" onClick={() => go('hub')}>
              <span className="brand-cube mobile-cube">
                <Sparkles size={14} strokeWidth={2.4} />
              </span>
              <strong>ResizePhoto</strong>
            </button>
            <p>
              Free AI studio for photos, videos, collages, memes &amp; spot removal — built for
              laptop &amp; mobile with zero watermarks.
            </p>
            <span className="footer-trust">
              <ShieldCheck size={13} /> Private · Browser Native · HEIC Ready
            </span>
          </div>

          <div className="footer-col">
            <h4>Popular Tools</h4>
            <ul>
              <li><button type="button" onClick={() => go('ai-create')}>AI Create (Reel, Wallpaper, Story)</button></li>
              <li><button type="button" onClick={() => go('studio')}>Photo Resizer &amp; Compressor</button></li>
              <li><button type="button" onClick={() => go('background')}>AI Background Remover</button></li>
              <li><button type="button" onClick={() => go('enhance')}>HD Enhance &amp; Photo Restore</button></li>
              <li><button type="button" onClick={() => go('scanner')}>Doc Scanner &amp; Photo to PDF</button></li>
              <li><button type="button" onClick={() => go('video')}>Multi-Track Video Editor</button></li>
              <li><button type="button" onClick={() => go('exam')}>Exam &amp; Passport Studio</button></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Explore</h4>
            <ul>
              <li><button type="button" onClick={() => goCreator('collage')}>Collage Maker</button></li>
              <li><button type="button" onClick={() => goCreator('meme')}>Meme Maker</button></li>
              <li><button type="button" onClick={() => goCreator('inpaint')}>Spot &amp; Watermark Remover</button></li>
              <li><button type="button" onClick={() => go('avatars')}>AI Avatars &amp; Headshots</button></li>
              <li><button type="button" onClick={() => go('batch')}>Batch ZIP (100 Photos)</button></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Resources</h4>
            <ul>
              <li><button type="button" onClick={() => setActiveDocKey('guide')}>How Local AI Works</button></li>
              <li><button type="button" onClick={() => setActiveDocKey('shortcuts')}>Keyboard Shortcuts</button></li>
              <li><button type="button" onClick={() => setActiveDocKey('faq')}>Help &amp; FAQ</button></li>
              <li><button type="button" onClick={onInstallApp}>Install Mobile App (PWA)</button></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Legal &amp; Privacy</h4>
            <ul>
              <li><button type="button" onClick={() => setActiveDocKey('privacy')}>Privacy Policy</button></li>
              <li><button type="button" onClick={() => setActiveDocKey('terms')}>Terms of Use</button></li>
              <li><button type="button" onClick={() => setActiveDocKey('cookies')}>Local Storage Notice</button></li>
              <li><button type="button" onClick={() => setActiveDocKey('security')}>Security &amp; Transparency</button></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 ResizePhoto Neural Studio. Free forever · No watermarks.</span>
          <span className="mono footer-note">Verify official exam notice specs before uploading.</span>
        </div>
      </footer>

      {doc && (
        <div
          className="doc-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={doc.title}
          onClick={() => setActiveDocKey(null)}
        >
          <div className="doc-modal" onClick={(e) => e.stopPropagation()}>
            <header className="doc-modal-head">
              <h3>{doc.title}</h3>
              <button type="button" onClick={() => setActiveDocKey(null)} aria-label="Close modal">
                <X size={16} />
              </button>
            </header>
            <div className="doc-modal-body">
              {doc.body.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
