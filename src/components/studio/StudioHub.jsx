import { useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clapperboard,
  Cpu,
  Download,
  Eraser,
  FileText,
  Layers,
  LayoutGrid,
  MessageSquareQuote,
  MoveHorizontal,
  Play,
  ScanFace,
  ScanLine,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Upload,
  UserRound,
  Wand2,
} from 'lucide-react'
import { LiveShowcase } from './LiveShowcase'
import { AdSlot } from '../layout/AdSlot'

const HERO_FILTERS = [
  { id: 'vivid', label: 'Vivid AI', css: 'saturate(1.38) contrast(1.18) brightness(1.06)', tag: 'AI Clarity +68%' },
  { id: 'golden', label: 'Golden Hour', css: 'sepia(0.28) saturate(1.42) contrast(1.12) brightness(1.07)', tag: 'Warm Sunset LUT' },
  { id: 'cyber', label: 'Cyber Neon', css: 'hue-rotate(24deg) saturate(1.7) contrast(1.24) brightness(1.02)', tag: 'Neon Grade' },
  { id: 'noir', label: 'Noir B&W', css: 'grayscale(1) contrast(1.42) brightness(1.02)', tag: 'Editorial Mono' },
  { id: 'matte', label: 'Soft Matte', css: 'contrast(0.88) brightness(1.1) saturate(0.92)', tag: 'Film Matte' },
]

const MARQUEE_ITEMS = [
  'Smart Crop AI',
  'Neural BG Cutout',
  'Portrait Bokeh',
  '16 Video LUTs',
  'Multi-Track Timeline',
  'Doc Scanner → PDF',
  'Old Photo Restore',
  'Face Beautify',
  'AI Avatars',
  'Collage Maker',
  'Meme Maker',
  'Spot Remover',
  'SSC · UPSC · Passport',
  'HEIC Auto-Convert',
  'Batch 100 ZIP',
  'Zero Watermarks',
]

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Drop, paste, or type',
    desc: 'Upload any JPG, PNG, iPhone HEIC, or MP4 — or just tell the AI bar what you need in English or Hinglish.',
    icon: Upload,
    tone: 'indigo',
    action: 'upload',
    actionLabel: 'Pick a file',
  },
  {
    num: '02',
    title: 'Local AI transforms it',
    desc: 'Smart saliency crop, WebGPU cutout, restoration, 16 LUTs & B&W scanning run privately on your device.',
    icon: Cpu,
    tone: 'cyan',
    action: 'enhance',
    actionLabel: 'Try Clarity Lab',
  },
  {
    num: '03',
    title: 'Export HD, zero watermark',
    desc: 'Download razor-sharp JPG, WEBP, PDF, MP4, or a 100-photo ZIP — or copy straight to clipboard.',
    icon: Download,
    tone: 'emerald',
    action: 'scanner',
    actionLabel: 'Try Doc → PDF',
  },
]

const trackSpotlight = (event) => {
  const el = event.currentTarget
  const rect = el.getBoundingClientRect()
  el.style.setProperty('--mx', `${event.clientX - rect.left}px`)
  el.style.setProperty('--my', `${event.clientY - rect.top}px`)
}

export function StudioHub({
  onSelectView,
  onOpenCreatorTool,
  onOpenPicker,
  onLoadDemo,
  onLoadFile,
  processedCount,
  totalSavedBytes,
  formatBytes,
  onInstallApp,
  appInstalled,
}) {
  const showcaseRef = useRef(null)
  const [heroSplit, setHeroSplit] = useState(52)
  const [activeFilterId, setActiveFilterId] = useState('vivid')
  const activeFilter = HERO_FILTERS.find((f) => f.id === activeFilterId) || HERO_FILTERS[0]

  const moveSplit = (clientX) => {
    const rect = showcaseRef.current?.getBoundingClientRect()
    if (!rect) return
    const pct = ((clientX - rect.left) / rect.width) * 100
    setHeroSplit(Math.max(6, Math.min(94, pct)))
  }

  return (
    <div
      className="hub hub-flagship"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        const dropped = e.dataTransfer.files?.[0]
        if (dropped) {
          onLoadFile(dropped)
          onSelectView('studio')
        }
      }}
    >
      {/* Living Ambient Atmosphere */}
      <div className="aurora-stage" aria-hidden="true">
        <span className="aurora-orb orb-1" />
        <span className="aurora-orb orb-2" />
        <span className="aurora-orb orb-3" />
        <div className="aurora-dots" />
      </div>

      {/* ================================================================
          1. SPATIAL 3D SPLIT HERO (Left Editorial + Right Floating Stack)
          ================================================================ */}
      <section className="flagship-hero hero-reveal">
        <div className="fh-left">
          <div className="fh-badges">
            <span className="hub-badge pulse-badge">
              <i className="dot-live" /> AI Studio v3 · Browser Native
            </span>
            {!appInstalled && (
              <button type="button" className="hub-install-pill" onClick={onInstallApp}>
                <Smartphone size={12} /> Install App
              </button>
            )}
          </div>

          <h1 className="fh-title">
            Create stunning
            <br />
            <span className="grad-text shine-text">photos, videos</span>
            <br />
            &amp; docs with AI.
          </h1>

          <p className="fh-copy">
            One cinematic studio in your browser. Smart crop, neural cutout,
            old photo restore, multi-track video editing, cam-scan to PDF,
            collages &amp; exam specs — <strong>100% free, zero watermarks.</strong>
          </p>

          <div className="fh-actions">
            <button type="button" className="btn-hero-primary btn-xl" onClick={onOpenPicker}>
              <Upload size={17} /> Start Editing Free
              <ArrowRight size={16} />
            </button>
            <button type="button" className="btn-hero-secondary btn-xl" onClick={() => onSelectView('video')}>
              <Play size={15} fill="currentColor" /> Video Lab
            </button>
          </div>

          <div className="fh-trust-row">
            <span><ShieldCheck size={14} /> Zero cloud uploads</span>
            <span><Sparkles size={14} /> 15+ pro tools</span>
            <span><CheckCircle2 size={14} /> HEIC · MP4 · PDF</span>
            {processedCount > 0 && (
              <span className="fh-live-stat mono">
                {processedCount} exported · {formatBytes(totalSavedBytes)} saved
              </span>
            )}
          </div>
        </div>

        {/* Right: 3D Floating Spatial Collage Stack */}
        <div className="fh-stage" aria-hidden="true">
          <div className="fh-halo" />

          {/* Back Card: Landscape Video Preview */}
          <div className="fh-float-card fh-card-back" onClick={() => onSelectView('video')}>
            <img src="/demo-landscape.jpg" alt="" />
            <div className="fh-card-scrim" />
            <span className="fh-chip-top mono"><Clapperboard size={10} /> 16 LUTs · 60 FPS</span>
            <div className="fh-mini-tl">
              <div className="mini-wave">
                <i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i />
              </div>
              <div className="mt-bar video" />
            </div>
          </div>

          {/* Front Hero Card: Studio Portrait with AI Scan Frame */}
          <div className="fh-float-card fh-card-front" onClick={() => onSelectView('studio')}>
            <img src="/demo-portrait.jpg" alt="" />
            <div className="fh-card-scrim" />
            <div className="fh-scan-brackets"><i /><i /><i /><i /></div>
            <div className="fh-front-footer">
              <div>
                <strong>AI Portrait Pro</strong>
                <small className="mono">413 × 531 · 44 KB</small>
              </div>
              <span className="fh-score-ring mono">96</span>
            </div>
          </div>

          {/* Floating Micro Card: Doc Scanner PDF */}
          <div className="fh-mini-badge fh-b1" onClick={() => onSelectView('scanner')}>
            <span className="fh-mb-icon cyan"><FileText size={14} /></span>
            <div>
              <strong className="mono">invoice.pdf</strong>
              <small>Magic Scan · A4</small>
            </div>
          </div>

          {/* Floating Micro Card: BG Cutout Ready */}
          <div className="fh-mini-badge fh-b2" onClick={() => onSelectView('background')}>
            <span className="fh-mb-icon violet"><Eraser size={14} /></span>
            <div>
              <strong>BG Removed</strong>
              <small>DSLR Bokeh ON</small>
            </div>
          </div>

          {/* Floating Micro Card: Zero Watermark */}
          <div className="fh-mini-badge fh-b3">
            <span className="fh-mb-icon emerald"><CheckCircle2 size={14} /></span>
            <div>
              <strong>₹0 Forever</strong>
              <small>No Watermarks</small>
            </div>
          </div>
        </div>
      </section>

      {/* Infinite Marquee Strip */}
      <div className="hub-marquee" aria-hidden="true">
        <div className="hub-marquee-track">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span key={idx} className="marquee-pill">
              <Sparkles size={11} /> {item}
            </span>
          ))}
        </div>
      </div>

      {/* ================================================================
          2. FULL-BLEED ASYMMETRIC BENTO MOSAIC
          ================================================================ */}
      <section className="mosaic-section">
        <div className="mosaic-head">
          <span className="hub-demos-label mono">COMPLETE CREATIVE SUITE</span>
          <h2>Every tool you wished lived in one tab.</h2>
        </div>

        <div className="mosaic-grid">
          {/* Wide Hero Tile: Photo Studio */}
          <button type="button" className="m-tile m-span-2 m-photo spot-card" onMouseMove={trackSpotlight} onClick={() => onSelectView('studio')}>
            <img src="/demo-portrait.jpg" alt="" className="m-bg-img" />
            <div className="m-overlay" />
            <span className="m-num mono">01</span>
            <div className="m-content">
              <span className="m-kicker"><Wand2 size={12} /> PHOTO STUDIO</span>
              <h3>Resize, Smart Crop &amp; Compress to Exact KB.</h3>
              <p>8-handle manual crop, saliency heatmap, filters, vignette, text overlay, HEIC auto-convert &amp; clipboard paste.</p>
              <span className="m-link">Open Photo Studio <ArrowUpRight size={15} /></span>
            </div>
          </button>

          {/* Tall Accent Tile: Video Lab */}
          <button type="button" className="m-tile m-video spot-card" onMouseMove={trackSpotlight} onClick={() => onSelectView('video')}>
            <img src="/demo-landscape.jpg" alt="" className="m-bg-img" />
            <div className="m-overlay video-ov" />
            <span className="m-num mono">02</span>
            <div className="m-content">
              <span className="m-kicker"><Clapperboard size={12} /> VIDEO LAB PRO</span>
              <h3>Cut Reels Like CapCut.</h3>
              <p>Multi-track split, freeze, duplicate, 16 LUTs, FX, Blur Pad Fit &amp; Audio EQ.</p>
              <span className="m-link">Launch Video Lab <ArrowUpRight size={15} /></span>
            </div>
          </button>

          {/* Vibrant Tile: BG Lab */}
          <button type="button" className="m-tile m-grad-cyan spot-card" onMouseMove={trackSpotlight} onClick={() => onSelectView('background')}>
            <span className="m-num mono">03</span>
            <div className="m-content">
              <span className="m-icon-box cyan"><Eraser size={18} /></span>
              <h3>BG Cutout &amp; Bokeh</h3>
              <p>WebGPU neural cutout with live edge feather, passport blue/white &amp; DSLR blur.</p>
              <span className="m-link">Remove Background <ArrowUpRight size={15} /></span>
            </div>
          </button>

          {/* Vibrant Tile: Doc Scanner */}
          <button type="button" className="m-tile m-grad-indigo spot-card" onMouseMove={trackSpotlight} onClick={() => onSelectView('scanner')}>
            <span className="m-num mono">04</span>
            <div className="m-content">
              <span className="m-icon-box indigo"><ScanLine size={18} /></span>
              <h3>Doc Scanner → PDF</h3>
              <p>Live camera or photos to crisp multi-page A4 PDF with Magic Color &amp; B&amp;W scan.</p>
              <span className="m-link">Scan Document <ArrowUpRight size={15} /></span>
            </div>
          </button>

          {/* Vibrant Tile: Exam & ID */}
          <button type="button" className="m-tile m-grad-emerald spot-card" onMouseMove={trackSpotlight} onClick={() => onSelectView('exam')}>
            <span className="m-num mono">05</span>
            <div className="m-content">
              <span className="m-icon-box emerald"><ScanFace size={18} /></span>
              <h3>Exam &amp; Passport</h3>
              <p>13 Gov &amp; Private exam notices, Name/DOP stamp, Signature Ink &amp; A4 sheets.</p>
              <span className="m-link">Browse Notices <ArrowUpRight size={15} /></span>
            </div>
          </button>
        </div>

        {/* Sleek Mini App Dock Strip */}
        <div className="mini-apps-dock">
          <button type="button" onClick={() => onSelectView('ai-create')}>
            <span className="bento-icon violet"><Sparkles size={15} /></span>
            <div><strong>AI Create Suite</strong><small>Photo→Video · Wallpapers · Story</small></div>
          </button>
          <button type="button" onClick={() => onSelectView('enhance')}>
            <span className="bento-icon cyan"><Wand2 size={15} /></span>
            <div><strong>Clarity &amp; Restore</strong><small>Upscale · Beautify · Colorize</small></div>
          </button>
          <button type="button" onClick={() => onSelectView('avatars')}>
            <span className="bento-icon indigo"><UserRound size={15} /></span>
            <div><strong>AI Avatars</strong><small>6 HD Headshot Looks</small></div>
          </button>
          <button type="button" onClick={() => onOpenCreatorTool('collage')}>
            <span className="bento-icon cyan"><LayoutGrid size={15} /></span>
            <div><strong>Collage Maker</strong><small>2–4 Photo Grids</small></div>
          </button>
          <button type="button" onClick={() => onOpenCreatorTool('meme')}>
            <span className="bento-icon amber"><MessageSquareQuote size={15} /></span>
            <div><strong>Meme Maker</strong><small>Impact &amp; Modern Bars</small></div>
          </button>
          <button type="button" onClick={() => onOpenCreatorTool('inpaint')}>
            <span className="bento-icon rose"><Eraser size={15} /></span>
            <div><strong>Spot Remover</strong><small>Brush-to-Erase</small></div>
          </button>
          <button type="button" onClick={() => onSelectView('batch')}>
            <span className="bento-icon emerald"><Layers size={15} /></span>
            <div><strong>Batch 100 ZIP</strong><small>Bulk Resize &amp; Rename</small></div>
          </button>
        </div>
      </section>

      {/* ================================================================
          3. INTERACTIVE BEFORE / AFTER SLIDER + LIVE LOOK SWITCHER
          ================================================================ */}
      <section className="hero-showcase-wrap">
        <div className="mosaic-head">
          <span className="hub-demos-label mono">INTERACTIVE PREVIEW</span>
          <h2>Drag the beam. Feel the AI upgrade.</h2>
        </div>
        <div className="hero-showcase-glow" aria-hidden="true" />
        <div
          className="hero-showcase"
          ref={showcaseRef}
          onPointerDown={(e) => {
            moveSplit(e.clientX)
            const onMove = (ev) => moveSplit(ev.clientX)
            const onUp = () => {
              window.removeEventListener('pointermove', onMove)
              window.removeEventListener('pointerup', onUp)
            }
            window.addEventListener('pointermove', onMove)
            window.addEventListener('pointerup', onUp)
          }}
        >
          <img src="/demo-landscape.jpg" alt="Original photo" className="hs-img hs-before" draggable={false} />
          <div className="hs-after" style={{ clipPath: `inset(0 0 0 ${heroSplit}%)` }}>
            <img
              src="/demo-landscape.jpg"
              alt="AI enhanced photo"
              className="hs-img"
              style={{ filter: activeFilter.css, transition: 'filter 0.28s ease' }}
              draggable={false}
            />
          </div>
          <span className="hs-badge left mono">BEFORE · ORIGINAL</span>
          <span className="hs-badge right mono"><Sparkles size={11} /> AFTER · {activeFilter.label.toUpperCase()}</span>
          <div className="hs-divider" style={{ left: `${heroSplit}%` }}>
            <div className="hs-knob"><MoveHorizontal size={16} /></div>
          </div>
          <div className="hs-floating-chip chip-a mono"><i className="dot-live" /> {activeFilter.tag}</div>
          <div className="hs-floating-chip chip-b mono">HEIC → JPG Auto</div>
          <div className="hs-floating-chip chip-c mono" aria-hidden="true"><Sparkles size={11} /> Zero Watermarks</div>
        </div>

        <div className="hs-filter-bar" role="tablist" aria-label="Try live AI preview looks">
          <span className="hs-filter-lbl mono">TRY LOOK:</span>
          {HERO_FILTERS.map((fx) => (
            <button
              key={fx.id}
              type="button"
              role="tab"
              aria-selected={activeFilterId === fx.id}
              className={activeFilterId === fx.id ? 'active' : ''}
              onClick={() => setActiveFilterId(fx.id)}
            >
              {fx.label}
            </button>
          ))}
        </div>
      </section>

      {/* 4. LIVE ANIMATED AI COMMAND SIMULATOR */}
      <LiveShowcase onSelectView={onSelectView} />

      {/* 5. 3-STEP WORKFLOW */}
      <section className="workflow-section">
        <div className="workflow-head">
          <span className="hub-demos-label mono">HOW IT WORKS</span>
          <h2>Pro results in three effortless steps.</h2>
          <p className="workflow-sub">Built for speed, privacy, and zero learning curve on both mobile and laptop.</p>
        </div>
        <div className="workflow-grid wf-v2">
          {WORKFLOW_STEPS.map((st, idx) => {
            const Icon = st.icon
            return (
              <div key={st.num} className="wf-step-wrap">
                <button
                  type="button"
                  className={`workflow-card wf-card-v2 tone-${st.tone} spot-card`}
                  onMouseMove={trackSpotlight}
                  onClick={() => (st.action === 'upload' ? onOpenPicker() : onSelectView(st.action))}
                >
                  <div className="workflow-top">
                    <span className={`wf-step-badge mono tone-${st.tone}`}>
                      <Icon size={13} /> STEP {st.num}
                    </span>
                    <ArrowUpRight size={15} className="wf-arrow" />
                  </div>

                  {idx === 0 && (
                    <div className="wf-visual wf-vis-input" aria-hidden="true">
                      <div className="wf-cmd-mock mono">
                        <Sparkles size={11} />
                        <span>&ldquo;SSC photo under 50kb&rdquo;</span>
                        <i className="wf-cursor" />
                      </div>
                      <div className="wf-format-chips mono">
                        <span>JPG</span><span>HEIC</span><span>MP4</span><span>PDF</span>
                      </div>
                    </div>
                  )}
                  {idx === 1 && (
                    <div className="wf-visual wf-vis-ai" aria-hidden="true">
                      <div className="wf-scan-line" />
                      <div className="wf-meter-row"><span>Clarity</span><i><b style={{ width: '92%' }} /></i><small className="mono">92</small></div>
                      <div className="wf-meter-row"><span>Lighting</span><i><b style={{ width: '86%' }} /></i><small className="mono">86</small></div>
                      <div className="wf-meter-row"><span>Focus AI</span><i><b style={{ width: '96%' }} /></i><small className="mono">96</small></div>
                    </div>
                  )}
                  {idx === 2 && (
                    <div className="wf-visual wf-vis-export" aria-hidden="true">
                      <div className="wf-file-row"><CheckCircle2 size={12} /><span className="mono">ssc_photo_44kb.jpg</span><small>DONE</small></div>
                      <div className="wf-file-row"><CheckCircle2 size={12} /><span className="mono">reel_9x16_hd.mp4</span><small>DONE</small></div>
                      <div className="wf-file-row"><CheckCircle2 size={12} /><span className="mono">scanned_doc.pdf</span><small>DONE</small></div>
                    </div>
                  )}

                  <div className="wf-copy">
                    <h3>{st.title}</h3>
                    <p>{st.desc}</p>
                  </div>
                  <span className={`wf-cta-link tone-${st.tone}`}>
                    {st.actionLabel} <ArrowRight size={13} />
                  </span>
                </button>
                {idx < 2 && <span className="wf-connector" aria-hidden="true"><ArrowRight size={14} /></span>}
              </div>
            )
          })}
        </div>
      </section>

      {/* 6. NON-INTRUSIVE SPONSOR / ADSENSE SLOT */}
      <AdSlot slotKey="hub" />

      {/* 7. ONE-CLICK LIVE DEMOS */}
      <section className="hub-demos">
        <span className="hub-demos-label mono">ONE-CLICK LIVE DEMOS</span>
        <div className="hub-demo-row">
          <button type="button" className="demo-pill-card luxe-pill" onClick={() => { onLoadDemo('portrait'); onSelectView('studio') }}>
            <img src="/demo-portrait.jpg" alt="" />
            <span><strong>Studio Portrait</strong><small>BG Lab &amp; Passport</small></span>
          </button>
          <button type="button" className="demo-pill-card luxe-pill" onClick={() => { onLoadDemo('landscape'); onSelectView('studio') }}>
            <img src="/demo-landscape.jpg" alt="" />
            <span><strong>Alpine Landscape</strong><small>Smart Crop &amp; Filters</small></span>
          </button>
          <button type="button" className="demo-pill-card luxe-pill" onClick={() => { onLoadDemo('signature'); onSelectView('exam') }}>
            <span className="demo-sig-thumb">Aa</span>
            <span><strong>Exam Signature</strong><small>Ink Cleaner ≤ 20KB</small></span>
          </button>
          <button type="button" className="demo-pill-card luxe-pill" onClick={() => onSelectView('video')}>
            <span className="demo-vid-thumb"><Clapperboard size={16} /></span>
            <span><strong>Video Lab Demo</strong><small>Timeline, LUTs &amp; Audio</small></span>
          </button>
        </div>
      </section>

      {/* 7. CLOSING GRADIENT CTA */}
      <section className="closing-cta spot-card" onMouseMove={trackSpotlight}>
        <div className="closing-cta-orb" aria-hidden="true" />
        <div className="closing-cta-copy">
          <span className="hub-badge"><Sparkles size={11} /> No sign-up · No watermark · Runs locally</span>
          <h2>Ready to make every photo, doc &amp; reel unforgettable?</h2>
          <p>Drop a photo, scan a document to PDF, cut a reel, or compress 100 images in one click.</p>
        </div>
        <div className="closing-cta-actions">
          <button type="button" className="btn-hero-primary btn-xl" onClick={onOpenPicker}>
            Open Photo Studio <ArrowRight size={16} />
          </button>
          <button type="button" className="btn-hero-secondary btn-xl" onClick={() => onSelectView('scanner')}>
            <ScanLine size={16} /> Scan to PDF
          </button>
        </div>
      </section>
    </div>
  )
}
