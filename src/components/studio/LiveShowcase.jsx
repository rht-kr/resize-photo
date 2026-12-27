import { useEffect, useState } from 'react'
import { ArrowRight, CheckCircle2, Clapperboard, Eraser, ScanFace, ScanLine, Sparkles } from 'lucide-react'

const SCENARIOS = [
  {
    id: 'exam',
    label: 'Exam Photo',
    prompt: 'SSC photo under 50kb',
    icon: ScanFace,
    tone: 'indigo',
    view: 'exam',
    steps: [
      'Detected exam preset: SSC Photo',
      'Smart framing face center · 413 × 531 px',
      'Compressed JPG → 44 KB (✓ under 50 KB)',
    ],
    output: 'ssc_photo_44kb.jpg',
    meta: '413 × 531 · 44 KB',
  },
  {
    id: 'bg',
    label: 'BG Cutout',
    prompt: 'background hatao blue',
    icon: Eraser,
    tone: 'cyan',
    view: 'background',
    steps: [
      'Loading local WebGPU segmentation model',
      'Isolating subject edges & hair detail',
      'Applying Passport Blue backdrop cleanly',
    ],
    output: 'portrait_passport_blue.jpg',
    meta: 'Cutout Ready · 0 Uploads',
  },
  {
    id: 'video',
    label: 'Video Reel',
    prompt: 'reel video 9:16 + cinematic LUT',
    icon: Clapperboard,
    tone: 'violet',
    view: 'video',
    steps: [
      'Switching canvas to 9:16 Blur Pad Fit',
      'Applying Teal & Orange LUT + Film Grain',
      'Audio EQ: Vocal Crisp · Ready to export',
    ],
    output: 'reel_9x16_hd.mp4',
    meta: '1080 × 1920 · 30 FPS',
  },
  {
    id: 'scan',
    label: 'Doc → PDF',
    prompt: 'scan invoice to crisp pdf',
    icon: ScanLine,
    tone: 'emerald',
    view: 'scanner',
    steps: [
      'Flattening shadows with Magic Color',
      'Preserving blue stamp & crisp dark ink',
      'Compiling pure-JS multi-page PDF 1.4',
    ],
    output: 'scanned_invoice.pdf',
    meta: 'A4 Portrait · 142 KB',
  },
]

export function LiveShowcase({ onSelectView }) {
  const [idx, setIdx] = useState(0)
  const [typed, setTyped] = useState('')
  const [stepShown, setStepShown] = useState(0)
  const active = SCENARIOS[idx]
  const Icon = active.icon

  // Auto-cycle scenarios gently every 6.5s
  useEffect(() => {
    const cycle = window.setInterval(() => {
      setIdx((cur) => (cur + 1) % SCENARIOS.length)
    }, 6500)
    return () => window.clearInterval(cycle)
  }, [])

  // Smooth typewriter effect for the active command prompt
  useEffect(() => {
    setTyped('')
    setStepShown(0)
    const full = active.prompt
    let i = 0
    const typer = window.setInterval(() => {
      i += 1
      setTyped(full.slice(0, i))
      if (i >= full.length) window.clearInterval(typer)
    }, 42)
    const t1 = window.setTimeout(() => setStepShown(1), 700)
    const t2 = window.setTimeout(() => setStepShown(2), 1400)
    const t3 = window.setTimeout(() => setStepShown(3), 2100)
    return () => {
      window.clearInterval(typer)
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.clearTimeout(t3)
    }
  }, [active])

  return (
    <section className="live-sim-section">
      <div className="live-sim-head">
        <div>
          <span className="hub-demos-label mono">INTERACTIVE AI ENGINE</span>
          <h2>Just type it. Watch the studio execute.</h2>
        </div>
        <div className="live-sim-tabs" role="tablist" aria-label="AI demo scenarios">
          {SCENARIOS.map((sc, i) => {
            const ScIcon = sc.icon
            return (
              <button
                key={sc.id}
                type="button"
                role="tab"
                aria-selected={i === idx}
                className={i === idx ? 'active' : ''}
                onClick={() => setIdx(i)}
              >
                <ScIcon size={13} />
                <span>{sc.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className={`live-sim-card tone-${active.tone}`}>
        <div className="sim-beam" aria-hidden="true" />

        {/* Left: Animated Prompt + Orbiting Neural Orb */}
        <div className="sim-left">
          <div className="sim-orb-wrap" aria-hidden="true">
            <span className="sim-ring r1" />
            <span className="sim-ring r2" />
            <div className="sim-orb">
              <Icon size={26} />
            </div>
          </div>

          <div className="sim-prompt-box mono">
            <Sparkles size={13} />
            <span className="sim-typed">{typed}</span>
            <i className="wf-cursor" />
          </div>

          <button
            type="button"
            className="btn-hero-primary sim-launch-btn"
            onClick={() => onSelectView(active.view)}
          >
            Try {active.label} Live <ArrowRight size={15} />
          </button>
        </div>

        {/* Right: Animated Execution Steps + Output Badge */}
        <div className="sim-right">
          <div className="sim-steps">
            {active.steps.map((line, sIdx) => {
              const visible = stepShown > sIdx
              return (
                <div key={line} className={`sim-step-row ${visible ? 'shown' : ''}`}>
                  <span className={`sim-step-dot ${visible ? 'done' : ''}`}>
                    {visible ? <CheckCircle2 size={14} /> : <i />}
                  </span>
                  <span>{line}</span>
                </div>
              )
            })}
          </div>

          <div className={`sim-output-card ${stepShown >= 3 ? 'ready' : ''}`}>
            <span className="sim-out-icon"><Icon size={16} /></span>
            <div>
              <strong className="mono">{active.output}</strong>
              <small>{active.meta}</small>
            </div>
            <span className="sim-ready-pill mono">READY</span>
          </div>
        </div>
      </div>
    </section>
  )
}
