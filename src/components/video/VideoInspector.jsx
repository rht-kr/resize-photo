import { useRef, useState } from 'react'
import {
  ArrowDownToLine,
  Camera,
  Clapperboard,
  FlipHorizontal,
  FlipVertical,
  Image as ImageIcon,
  Music,
  Palette,
  Plus,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react'
import {
  AUDIO_EQ_PRESETS,
  CAPTION_FONTS,
  CINEMATIC_LUTS,
  VIDEO_BITRATES,
  VIDEO_PRESETS,
  VIDEO_STICKERS,
  ZOOM_PRESETS,
  formatTimecode,
} from '../../lib/videoProcessor'
import {
  TEXT_ANIMATIONS,
  VIDEO_FILTER_GROUPS,
  VIDEO_RESOLUTIONS,
  VIDEO_TRANSITIONS,
  VIDEO_VFX,
  playSynthSfx,
} from '../../lib/videoCatalog'
import { AI_MUSIC_MOODS } from '../../lib/smartVideoTools'
import { CINEMATIC_STYLES, STYLISH_MOTION_PRESETS, VIDEO_TEMPLATES } from '../../lib/videoTemplates'
import { formatBytes } from '../../lib/presets'

const TABS = [
  { id: 'frame', label: 'Frame', icon: Clapperboard },
  { id: 'color', label: 'Filters', icon: Palette },
  { id: 'fx', label: 'FX', icon: Sparkles },
  { id: 'audio', label: 'Audio', icon: Music },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'logo', label: 'Logo', icon: ImageIcon },
]

export function VideoInspector({
  tab,
  setTab,
  file,
  outW,
  outH,
  presetId,
  onApplyPreset,
  rotation,
  setRotation,
  flipH,
  setFlipH,
  flipV,
  setFlipV,
  fitMode,
  setFitMode,
  zoomPreset,
  setZoomPreset,
  zoomScale,
  setZoomScale,
  panX,
  setPanX,
  panY,
  setPanY,
  onSnapshot,
  onSendFrameToPhoto,
  // Color & transitions
  lutId,
  setLutId,
  brightness,
  setBrightness,
  contrast,
  setContrast,
  saturation,
  setSaturation,
  hueRotate,
  setHueRotate,
  blur,
  setBlur,
  grayscale,
  setGrayscale,
  sepia,
  setSepia,
  vignette,
  setVignette,
  grain,
  setGrain,
  letterbox,
  setLetterbox,
  lightLeak,
  setLightLeak,
  progressBar,
  setProgressBar,
  sticker,
  setSticker,
  vfxId = 'none',
  setVfxId,
  transitionStyle = 'Fade In / Out',
  setTransitionStyle,
  textAnim = 'Fade Text',
  setTextAnim,
  resolutionId = '720p',
  setResolutionId,
  audioEq,
  setAudioEq,
  onAutoColor,
  onResetColor,
  fadeIn,
  setFadeIn,
  fadeOut,
  setFadeOut,
  fadeColor,
  setFadeColor,
  // Audio
  muted,
  setMuted,
  videoVolume,
  setVideoVolume,
  audioFadeIn,
  setAudioFadeIn,
  audioFadeOut,
  setAudioFadeOut,
  musicName,
  musicDuration,
  musicVolume,
  setMusicVolume,
  musicStart,
  setMusicStart,
  onUploadMusic,
  onRemoveMusic,
  // Text layers
  textLayers,
  selectedTextId,
  onSelectText,
  onAddText,
  onUpdateText,
  onDeleteText,
  currentTime,
  totalDuration,
  // Watermark logo
  watermarkUrl,
  watermarkOpacity,
  setWatermarkOpacity,
  watermarkScale,
  setWatermarkScale,
  watermarkCorner,
  setWatermarkCorner,
  onUploadWatermark,
  onRemoveWatermark,
  // Smart AI Video features
  onAutoHighlight,
  onAutoReels,
  onBeatSync,
  onGenerateAiMusic,
  onGenerateCaptions,
  smartStatus = '',
  customMotions = [],
  onSaveCustomMotion,
  onApplyCustomMotion,
  onApplyStyle,
  onApplyTemplate,
  onApplyMotionStyle,
  // Clip speed
  selectedClip,
  onUpdateClipSpeed,
  // Export
  formats,
  selectedMime,
  setSelectedMime,
  bitrate,
  setBitrate,
  fps,
  setFps,
  estimatedBytes,
  exporting,
  exportProgress,
  exportEta,
  onExport,
  resultUrl,
  resultMeta,
  onDownload,
  error,
}) {
  const musicInputRef = useRef(null)
  const logoInputRef = useRef(null)
  const [filterGroup, setFilterGroup] = useState('All')
  const [studioMode, setStudioMode] = useState('pro') // quick | pro | ai
  const [scriptText, setScriptText] = useState('')
  const [motionName, setMotionName] = useState('')
  const activeText = textLayers.find((l) => l.id === selectedTextId) || textLayers[0] || null
  const visibleLuts = filterGroup === 'All'
    ? CINEMATIC_LUTS
    : CINEMATIC_LUTS.filter((l) => l.id === 'none' || l.group === filterGroup)

  return (
    <aside className="inspector video-inspector" aria-label="Video studio controls">
      {/* 3 Editing Modes: Quick Edit / Pro Edit / AI Edit */}
      <div className="seg-mini" style={{ width: '100%', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 8 }}>
        <button type="button" className={studioMode === 'quick' ? 'active' : ''} onClick={() => setStudioMode('quick')}>Quick Edit</button>
        <button type="button" className={studioMode === 'pro' ? 'active' : ''} onClick={() => setStudioMode('pro')}>Pro Edit</button>
        <button type="button" className={studioMode === 'ai' ? 'active' : ''} onClick={() => { setStudioMode('ai'); setTab('frame') }}>AI Edit</button>
      </div>

      {/* QUICK EDIT: Trending Styles + 16 Ready-Made Templates */}
      {studioMode === 'quick' && (
        <>
          <section className="ins-card glow-card">
            <div className="ins-head">
              <span className="ins-kicker"><Sparkles size={11} /> TRENDING CINEMATIC STYLES</span>
              <small className="mono">{CINEMATIC_STYLES.length}</small>
            </div>
            <div className="beauty-filter-grid">
              {CINEMATIC_STYLES.map((st) => (
                <button key={st.id} type="button" className="beauty-filter-tile" onClick={() => onApplyStyle?.(st)}>
                  <span className="lut-swatch" style={{ background: st.swatch }} />
                  <strong>{st.label}</strong>
                  <small>{st.desc}</small>
                </button>
              ))}
            </div>
          </section>

          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker"><Clapperboard size={11} /> READY-MADE TEMPLATES</span>
              <small className="mono">{VIDEO_TEMPLATES.length}</small>
            </div>
            <div className="motion-preset-grid" style={{ maxHeight: 290 }}>
              {VIDEO_TEMPLATES.map((tpl) => (
                <button key={tpl.id} type="button" className="motion-preset-btn" onClick={() => onApplyTemplate?.(tpl)}>
                  <strong>{tpl.label}</strong>
                  <small className="mono">{tpl.tag} · {tpl.lutId}</small>
                </button>
              ))}
            </div>
          </section>

          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker">STYLISH MOTION PRESETS</span>
              <small className="mono">{STYLISH_MOTION_PRESETS.length}</small>
            </div>
            <div className="motion-preset-grid" style={{ maxHeight: 210 }}>
              {STYLISH_MOTION_PRESETS.map((ms) => (
                <button key={ms.id} type="button" className="motion-preset-btn" onClick={() => onApplyMotionStyle?.(ms)}>
                  <strong>{ms.label}</strong>
                  <small>{ms.desc} · {ms.speed}×</small>
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      {/* AI EDIT: Dedicated Smart AI Shortcut Deck */}
      {studioMode === 'ai' && (
        <section className="ins-card glow-card">
          <div className="ins-head">
            <span className="ins-kicker"><Sparkles size={11} /> AI VIDEO EDIT SUITE</span>
          </div>
          <div className="quick-jump-grid">
            <button type="button" className="quick-jump-btn" disabled={!file} onClick={onAutoHighlight}>
              <Sparkles size={13} /><span><strong>AI Highlight Maker</strong><small>Auto-select peak moments</small></span>
            </button>
            <button type="button" className="quick-jump-btn" disabled={!file} onClick={onAutoReels}>
              <Clapperboard size={13} /><span><strong>Auto Reels 9:16</strong><small>Blur Fit + Zoom + Highlights</small></span>
            </button>
            <button type="button" className="quick-jump-btn" disabled={!file} onClick={onBeatSync}>
              <Music size={13} /><span><strong>AI Beat Sync</strong><small>Cut clips on music beats</small></span>
            </button>
          </div>
          <div className="sub-row"><span className="sub-label">AI PROCEDURAL MUSIC (WAV)</span></div>
          <div className="toggle-pair" style={{ marginTop: 0 }}>
            {AI_MUSIC_MOODS.map((m) => (
              <button key={m.id} type="button" onClick={() => onGenerateAiMusic?.(m.id)}>{m.label}</button>
            ))}
          </div>
          {smartStatus && <p className="ins-hint" style={{ marginTop: 8, color: 'var(--accent)' }}>{smartStatus}</p>}
        </section>
      )}

      {/* Tab Bar (always visible in Pro Edit) */}
      {studioMode === 'pro' && (
      <div className="vinsp-tabs" role="tablist">
        {TABS.map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={tab === t.id ? 'active' : ''}
              onClick={() => setTab(t.id)}
            >
              <Icon size={13} />
              <span>{t.label}</span>
            </button>
          )
        })}
      </div>
      )}

      {/* FRAME TAB */}
      {studioMode === 'pro' && tab === 'frame' && (
        <>
          <section className="ins-card glow-card">
            <div className="ins-head">
              <span className="ins-kicker"><Sparkles size={11} /> AI SMART EDIT</span>
            </div>
            <div className="fx-toggle-grid" style={{ marginTop: 0, gridTemplateColumns: 'repeat(3, 1fr)' }}>
              <button type="button" disabled={!file} onClick={onAutoHighlight}>AI Highlight</button>
              <button type="button" disabled={!file} onClick={onAutoReels}>Auto Reels 9:16</button>
              <button type="button" disabled={!file} onClick={onBeatSync}>AI Beat Sync</button>
            </div>
            {smartStatus && <p className="ins-hint" style={{ marginTop: 8, color: 'var(--accent)' }}>{smartStatus}</p>}
          </section>

          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker">ASPECT RATIO &amp; SIZE</span>
              <span className="chip-cyan mono">{outW && outH ? `${outW}×${outH}` : 'AUTO'}</span>
            </div>
            <div className="preset-chips-scroll">
              {VIDEO_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`mini-preset ${presetId === p.id ? 'active' : ''}`}
                  onClick={() => onApplyPreset(p)}
                >
                  <strong>{p.label}</strong>
                  <small className="mono">{p.tag}</small>
                </button>
              ))}
            </div>
            <div className="transform-strip">
              <button type="button" onClick={() => setRotation((r) => (r + 270) % 360)} title="Rotate left"><RotateCcw size={13} /></button>
              <button type="button" onClick={() => setRotation((r) => (r + 90) % 360)} title="Rotate right"><RotateCw size={13} /></button>
              <button type="button" className={flipH ? 'active' : ''} onClick={() => setFlipH((v) => !v)} title="Flip horizontal"><FlipHorizontal size={13} /></button>
              <button type="button" className={flipV ? 'active' : ''} onClick={() => setFlipV((v) => !v)} title="Flip vertical"><FlipVertical size={13} /></button>
              <span className="mono rot-val">{rotation}°</span>
            </div>
            <div className="toggle-pair" style={{ marginTop: 10 }}>
              <button type="button" className={fitMode === 'cover' ? 'active' : ''} onClick={() => setFitMode('cover')}>Fill Crop</button>
              <button type="button" className={fitMode === 'blur-fit' ? 'active' : ''} onClick={() => setFitMode('blur-fit')}>Blur Pad Fit</button>
            </div>
          </section>

          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker">CLIP SPEED</span>
              <small className="mono">{selectedClip?.speed || 1}×</small>
            </div>
            <div className="speed-pills">
              {[0.5, 0.75, 1, 1.25, 1.5, 2].map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={!selectedClip || Boolean(selectedClip.freezeDuration)}
                  className={(selectedClip?.speed || 1) === s ? 'active' : ''}
                  onClick={() => onUpdateClipSpeed(s)}
                >
                  {s}×
                </button>
              ))}
            </div>
          </section>

          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker">ZOOM, PAN &amp; KEN BURNS</span>
              <button type="button" className="link-reset" onClick={() => { setZoomPreset('none'); setZoomScale(1); setPanX(0); setPanY(0) }}>Reset</button>
            </div>
            <div className="preset-chips-scroll">
              {ZOOM_PRESETS.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  className={`mini-preset ${zoomPreset === z.id ? 'active' : ''}`}
                  onClick={() => setZoomPreset(z.id)}
                >
                  <strong>{z.label}</strong>
                </button>
              ))}
            </div>
            <div className="slider-stack" style={{ marginTop: 10 }}>
              <label className="slider-field">
                <span>Crop Zoom <b className="mono">{zoomScale.toFixed(2)}×</b></span>
                <input type="range" min="1" max="2.5" step="0.05" value={zoomScale} onChange={(e) => setZoomScale(Number(e.target.value))} />
              </label>
              {zoomScale > 1.01 && (
                <>
                  <label className="slider-field">
                    <span>Pan X <b className="mono">{Math.round(panX * 100)}%</b></span>
                    <input type="range" min="-0.35" max="0.35" step="0.01" value={panX} onChange={(e) => setPanX(Number(e.target.value))} />
                  </label>
                  <label className="slider-field">
                    <span>Pan Y <b className="mono">{Math.round(panY * 100)}%</b></span>
                    <input type="range" min="-0.35" max="0.35" step="0.01" value={panY} onChange={(e) => setPanY(Number(e.target.value))} />
                  </label>
                </>
              )}
            </div>
            <form
              className="save-preset-row"
              style={{ marginTop: 10 }}
              onSubmit={(e) => {
                e.preventDefault()
                if (!motionName.trim()) return
                onSaveCustomMotion?.(motionName.trim())
                setMotionName('')
              }}
            >
              <input value={motionName} onChange={(e) => setMotionName(e.target.value)} placeholder="Save custom motion…" maxLength={24} />
              <button type="submit" disabled={!motionName.trim()}>Save</button>
            </form>
            {customMotions.length > 0 && (
              <div className="saved-preset-list">
                {customMotions.map((cm) => (
                  <button key={cm.id} type="button" className="tool-pill" onClick={() => onApplyCustomMotion?.(cm)}>
                    {cm.name}
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker"><Camera size={11} /> SNAPSHOT</span>
            </div>
            <div className="toggle-pair" style={{ marginTop: 0 }}>
              <button type="button" disabled={!file} onClick={() => onSnapshot('image/png')}>Save PNG</button>
              <button type="button" disabled={!file} onClick={() => onSnapshot('image/jpeg')}>Save JPG</button>
            </div>
            <button type="button" className="auto-enhance-inline" disabled={!file} onClick={onSendFrameToPhoto}>
              <Sparkles size={13} /> Edit Frame in AI Photo Studio
            </button>
          </section>
        </>
      )}

      {/* COLOR TAB */}
      {studioMode === 'pro' && tab === 'color' && (
        <>
          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker">50+ VIDEO FILTERS</span>
              <small className="mono">{visibleLuts.length}</small>
            </div>
            <div className="vfilter-group-bar">
              {VIDEO_FILTER_GROUPS.map((g) => (
                <button key={g} type="button" className={filterGroup === g ? 'active' : ''} onClick={() => setFilterGroup(g)}>
                  {g}
                </button>
              ))}
            </div>
            <div className="lut-grid photo-filter-scroll">
              {visibleLuts.map((lut) => (
                <button
                  key={lut.id}
                  type="button"
                  title={`${lut.group || 'Base'} · ${lut.label}`}
                  className={`lut-tile ${lutId === lut.id ? 'active' : ''}`}
                  onClick={() => setLutId(lut.id)}
                >
                  <span className="lut-swatch" style={{ background: lut.swatch }} />
                  <small>{lut.label}</small>
                </button>
              ))}
            </div>
          </section>

          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker">COLOR GRADE</span>
              <button type="button" className="link-reset" onClick={onResetColor}>Reset</button>
            </div>
            <button type="button" className="auto-enhance-inline" onClick={onAutoColor}>
              <Sparkles size={13} /> HD Video Enhancer (Auto Clarity &amp; Color)
            </button>
            <div className="slider-stack" style={{ marginTop: 10 }}>
              <label className="slider-field">
                <span>Brightness <b className="mono">{brightness}%</b></span>
                <input type="range" min="50" max="150" value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Contrast <b className="mono">{contrast}%</b></span>
                <input type="range" min="50" max="160" value={contrast} onChange={(e) => setContrast(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Saturation <b className="mono">{saturation}%</b></span>
                <input type="range" min="0" max="180" value={saturation} onChange={(e) => setSaturation(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Hue / Tone Shift <b className="mono">{hueRotate}°</b></span>
                <input type="range" min="-180" max="180" value={hueRotate} onChange={(e) => setHueRotate(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Blur <b className="mono">{blur}px</b></span>
                <input type="range" min="0" max="8" value={blur} onChange={(e) => setBlur(Number(e.target.value))} />
              </label>
            </div>
            <div className="toggle-pair">
              <button type="button" className={grayscale ? 'active' : ''} onClick={() => setGrayscale((v) => !v)}>B&amp;W Mono</button>
              <button type="button" className={sepia ? 'active' : ''} onClick={() => setSepia((v) => !v)}>Warm Sepia</button>
            </div>
          </section>

          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker">20 VIDEO TRANSITIONS</span>
            </div>
            <label className="ins-field" style={{ marginBottom: 10 }}>
              <span>Transition Style</span>
              <div className="ins-input">
                <select className="full-select" value={transitionStyle} onChange={(e) => setTransitionStyle?.(e.target.value)}>
                  {VIDEO_TRANSITIONS.map((tr) => <option key={tr} value={tr}>{tr}</option>)}
                </select>
              </div>
            </label>
            <div className="ins-head">
              <span className="ins-kicker">FADE IN / OUT</span>
              <div className="seg-mini">
                <button type="button" className={fadeColor === '#000000' ? 'active' : ''} onClick={() => setFadeColor('#000000')}>BLK</button>
                <button type="button" className={fadeColor === '#ffffff' ? 'active' : ''} onClick={() => setFadeColor('#ffffff')}>WHT</button>
              </div>
            </div>
            <div className="slider-stack">
              <label className="slider-field">
                <span>Fade In <b className="mono">{fadeIn.toFixed(1)}s</b></span>
                <input type="range" min="0" max="3" step="0.1" value={fadeIn} onChange={(e) => setFadeIn(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Fade Out <b className="mono">{fadeOut.toFixed(1)}s</b></span>
                <input type="range" min="0" max="3" step="0.1" value={fadeOut} onChange={(e) => setFadeOut(Number(e.target.value))} />
              </label>
            </div>
          </section>
        </>
      )}

      {/* FX & CREATIVE OVERLAYS TAB */}
      {studioMode === 'pro' && tab === 'fx' && (
        <>
          <section className="ins-card glow-card">
            <div className="ins-head">
              <span className="ins-kicker"><Sparkles size={11} /> CINEMATIC FX</span>
              <button
                type="button"
                className="link-reset"
                onClick={() => { setVignette(0); setGrain(0); setLetterbox(false); setLightLeak(false); setProgressBar(false); setSticker('') }}
              >
                Clear
              </button>
            </div>
            <div className="slider-stack">
              <label className="slider-field">
                <span>Vignette <b className="mono">{vignette}%</b></span>
                <input type="range" min="0" max="85" value={vignette} onChange={(e) => setVignette(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Film Grain <b className="mono">{grain}%</b></span>
                <input type="range" min="0" max="100" value={grain} onChange={(e) => setGrain(Number(e.target.value))} />
              </label>
            </div>
            <div className="fx-toggle-grid">
              <button type="button" className={letterbox ? 'active' : ''} onClick={() => setLetterbox((v) => !v)}>Cinema Bars</button>
              <button type="button" className={lightLeak ? 'active' : ''} onClick={() => setLightLeak((v) => !v)}>Light Leak</button>
              <button type="button" className={progressBar ? 'active' : ''} onClick={() => setProgressBar((v) => !v)}>Progress Bar</button>
            </div>
          </section>

          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker">20 VFX OVERLAYS</span>
              {vfxId !== 'none' && <button type="button" className="link-reset" onClick={() => setVfxId?.('none')}>Off</button>}
            </div>
            <div className="vfx-chip-grid">
              {VIDEO_VFX.map((fx) => (
                <button
                  key={fx.id}
                  type="button"
                  className={vfxId === fx.id ? 'active' : ''}
                  onClick={() => setVfxId?.(fx.id)}
                >
                  {fx.label}
                </button>
              ))}
            </div>
          </section>

          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker">CREATOR STICKERS / BADGE</span>
            </div>
            <div className="lut-grid">
              {VIDEO_STICKERS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  className={`lut-tile ${sticker === st.value ? 'active' : ''}`}
                  onClick={() => setSticker(st.value)}
                >
                  <span className="sticker-preview">{st.value || '—'}</span>
                  <small>{st.label}</small>
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      {/* AUDIO TAB */}
      {studioMode === 'pro' && tab === 'audio' && (
        <>
          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker">ORIGINAL VIDEO AUDIO</span>
              <button type="button" className={`tool-pill ${muted ? 'active' : ''}`} onClick={() => setMuted((v) => !v)}>
                {muted ? <VolumeX size={12} /> : <Volume2 size={12} />} {muted ? 'Muted' : 'On'}
              </button>
            </div>
            <label className="slider-field">
              <span>Volume <b className="mono">{Math.round(videoVolume * 100)}%</b></span>
              <input
                type="range"
                min="0"
                max="2"
                step="0.05"
                disabled={muted}
                value={videoVolume}
                onChange={(e) => setVideoVolume(Number(e.target.value))}
              />
            </label>
            <div className="toggle-pair">
              <button type="button" className={audioFadeIn ? 'active' : ''} onClick={() => setAudioFadeIn((v) => !v)}>Fade In</button>
              <button type="button" className={audioFadeOut ? 'active' : ''} onClick={() => setAudioFadeOut((v) => !v)}>Fade Out</button>
            </div>
            <div className="sub-row"><span className="sub-label">AI PROCEDURAL MUSIC (ROYALTY-FREE WAV)</span></div>
            <div className="toggle-pair" style={{ marginTop: 0 }}>
              {AI_MUSIC_MOODS.map((m) => (
                <button key={m.id} type="button" onClick={() => onGenerateAiMusic?.(m.id)}>
                  {m.label}
                </button>
              ))}
            </div>
            <div className="sub-row"><span className="sub-label">SOUND EFFECTS PREVIEW</span></div>
            <div className="toggle-pair" style={{ marginTop: 0, gridTemplateColumns: 'repeat(3, 1fr)' }}>
              <button type="button" onClick={() => playSynthSfx('whoosh')}>Whoosh</button>
              <button type="button" onClick={() => playSynthSfx('boom')}>Boom</button>
              <button type="button" onClick={() => playSynthSfx('click')}>Click</button>
            </div>
            <div className="sub-row"><span className="sub-label">AUDIO EQ (EXPORT)</span></div>
            <div className="toggle-pair" style={{ marginTop: 0 }}>
              {AUDIO_EQ_PRESETS.map((eq) => (
                <button key={eq.id} type="button" className={audioEq === eq.id ? 'active' : ''} onClick={() => setAudioEq(eq.id)}>
                  {eq.label}
                </button>
              ))}
            </div>
          </section>

          <section className="ins-card glow-card">
            <div className="ins-head">
              <span className="ins-kicker"><Music size={11} /> BACKGROUND MUSIC</span>
            </div>
            {!musicName ? (
              <button type="button" className="btn-ghost full" onClick={() => musicInputRef.current?.click()}>
                <Upload size={14} /> Upload MP3 / WAV / M4A
              </button>
            ) : (
              <>
                <div className="asset-chip">
                  <Music size={13} />
                  <span title={musicName}>{musicName}</span>
                  <button type="button" onClick={onRemoveMusic} aria-label="Remove music"><Trash2 size={12} /></button>
                </div>
                <div className="slider-stack" style={{ marginTop: 10 }}>
                  <label className="slider-field">
                    <span>Music Volume <b className="mono">{Math.round(musicVolume * 100)}%</b></span>
                    <input type="range" min="0" max="2" step="0.05" value={musicVolume} onChange={(e) => setMusicVolume(Number(e.target.value))} />
                  </label>
                  <label className="slider-field">
                    <span>Start Offset <b className="mono">{formatTimecode(musicStart)}</b></span>
                    <input
                      type="range"
                      min="0"
                      max={Math.max(0, (musicDuration || 60) - 1)}
                      step="0.2"
                      value={musicStart}
                      onChange={(e) => setMusicStart(Number(e.target.value))}
                    />
                  </label>
                </div>
              </>
            )}
            <input
              ref={musicInputRef}
              type="file"
              hidden
              accept="audio/*"
              onChange={(e) => {
                onUploadMusic(e.target.files?.[0])
                e.currentTarget.value = ''
              }}
            />
          </section>
        </>
      )}

      {/* TEXT TAB */}
      {studioMode === 'pro' && tab === 'text' && (
        <section className="ins-card">
          <div className="ins-head">
            <span className="ins-kicker"><Type size={11} /> TIMED CAPTIONS ({textLayers.length})</span>
            <button type="button" className="tool-pill active" onClick={onAddText}>
              <Plus size={12} /> Add
            </button>
          </div>
          <label className="ins-field" style={{ marginBottom: 10 }}>
            <span>Text Animation Style (16)</span>
            <div className="ins-input">
              <select className="full-select" value={textAnim} onChange={(e) => setTextAnim?.(e.target.value)}>
                {TEXT_ANIMATIONS.map((an) => <option key={an} value={an}>{an}</option>)}
              </select>
            </div>
          </label>
          <div className="sub-row"><span className="sub-label">AUTO SUBTITLE SPLITTER</span></div>
          <textarea
            rows={2}
            value={scriptText}
            onChange={(e) => setScriptText(e.target.value)}
            placeholder="Paste script lines to auto-split into timed captions…"
            style={{ width: '100%', padding: '7px 9px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text)', fontSize: 11, resize: 'vertical', marginBottom: 6 }}
          />
          <button
            type="button"
            className="btn-ghost full"
            style={{ marginBottom: 10 }}
            disabled={!scriptText.trim()}
            onClick={() => {
              onGenerateCaptions?.(scriptText)
              setScriptText('')
            }}
          >
            <Sparkles size={12} /> Generate Timed Captions
          </button>

          {textLayers.length > 0 && (
            <div className="text-layer-list">
              {textLayers.map((layer) => (
                <div
                  key={layer.id}
                  className={`text-layer-row ${activeText?.id === layer.id ? 'active' : ''}`}
                  onClick={() => onSelectText(layer.id)}
                >
                  <span>
                    <strong>{layer.text || 'Untitled caption'}</strong>
                    <small className="mono">{formatTimecode(layer.start)} → {formatTimecode(layer.end)}</small>
                  </span>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onDeleteText(layer.id) }}
                    aria-label="Delete caption"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeText ? (
            <div className="text-editor-fields">
              <label className="ins-field">
                <span>Caption Text (drag directly on video!)</span>
                <div className="ins-input" style={{ height: 'auto', padding: '7px 9px' }}>
                  <textarea
                    rows={2}
                    value={activeText.text}
                    onChange={(e) => onUpdateText(activeText.id, { text: e.target.value })}
                    placeholder="Type caption text…"
                    className="caption-textarea"
                  />
                </div>
              </label>

              <div className="dim-grid two">
                <label className="ins-field">
                  <span>Start (s)</span>
                  <div className="ins-input target-input">
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      max={totalDuration || 999}
                      value={Number(activeText.start.toFixed(1))}
                      onChange={(e) => onUpdateText(activeText.id, { start: Math.max(0, Number(e.target.value)) })}
                    />
                    <button type="button" className="mini-now" onClick={() => onUpdateText(activeText.id, { start: currentTime })}>NOW</button>
                  </div>
                </label>
                <label className="ins-field">
                  <span>End (s)</span>
                  <div className="ins-input target-input">
                    <input
                      type="number"
                      min="0.1"
                      step="0.1"
                      max={totalDuration || 999}
                      value={Number(activeText.end.toFixed(1))}
                      onChange={(e) => onUpdateText(activeText.id, { end: Math.max(activeText.start + 0.2, Number(e.target.value)) })}
                    />
                    <button type="button" className="mini-now" onClick={() => onUpdateText(activeText.id, { end: Math.max(activeText.start + 0.3, currentTime) })}>NOW</button>
                  </div>
                </label>
              </div>

              <div className="dim-grid two">
                <label className="ins-field">
                  <span>Font</span>
                  <div className="ins-input">
                    <select
                      className="full-select"
                      value={activeText.font}
                      onChange={(e) => onUpdateText(activeText.id, { font: e.target.value })}
                    >
                      {CAPTION_FONTS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                    </select>
                  </div>
                </label>
                <label className="ins-field">
                  <span>Color</span>
                  <div className="ins-input">
                    <input
                      type="color"
                      value={activeText.color}
                      onChange={(e) => onUpdateText(activeText.id, { color: e.target.value })}
                      className="caption-color-pick full-color"
                    />
                  </div>
                </label>
              </div>

              <label className="slider-field">
                <span>Font Size <b className="mono">{activeText.size}px</b></span>
                <input
                  type="range"
                  min="18"
                  max="96"
                  value={activeText.size}
                  onChange={(e) => onUpdateText(activeText.id, { size: Number(e.target.value) })}
                />
              </label>

              <div className="toggle-trio">
                <button type="button" className={activeText.bg ? 'active' : ''} onClick={() => onUpdateText(activeText.id, { bg: !activeText.bg })}>BG Pill</button>
                <button type="button" className={activeText.stroke ? 'active' : ''} onClick={() => onUpdateText(activeText.id, { stroke: !activeText.stroke })}>Stroke</button>
                <button type="button" className={activeText.shadow ? 'active' : ''} onClick={() => onUpdateText(activeText.id, { shadow: !activeText.shadow })}>Shadow</button>
              </div>
            </div>
          ) : (
            <p className="ins-muted">Click <strong>+ Add</strong> to place a timed text caption anywhere on the video.</p>
          )}
        </section>
      )}

      {/* LOGO WATERMARK TAB */}
      {studioMode === 'pro' && tab === 'logo' && (
        <section className="ins-card">
          <div className="ins-head">
            <span className="ins-kicker"><ImageIcon size={11} /> LOGO / WATERMARK</span>
          </div>
          {!watermarkUrl ? (
            <button type="button" className="btn-ghost full" onClick={() => logoInputRef.current?.click()}>
              <Upload size={14} /> Upload PNG / SVG / JPG Logo
            </button>
          ) : (
            <>
              <div className="asset-chip">
                <img src={watermarkUrl} alt="" className="logo-thumb" />
                <span>Watermark active</span>
                <button type="button" onClick={onRemoveWatermark} aria-label="Remove logo"><Trash2 size={12} /></button>
              </div>
              <div className="slider-stack" style={{ marginTop: 10 }}>
                <label className="slider-field">
                  <span>Opacity <b className="mono">{Math.round(watermarkOpacity * 100)}%</b></span>
                  <input type="range" min="0.1" max="1" step="0.05" value={watermarkOpacity} onChange={(e) => setWatermarkOpacity(Number(e.target.value))} />
                </label>
                <label className="slider-field">
                  <span>Size <b className="mono">{Math.round(watermarkScale * 100)}%</b></span>
                  <input type="range" min="0.06" max="0.4" step="0.01" value={watermarkScale} onChange={(e) => setWatermarkScale(Number(e.target.value))} />
                </label>
              </div>
              <div className="sub-row"><span className="sub-label">CORNER POSITION</span></div>
              <div className="corner-grid">
                {[
                  { id: 'tl', label: 'Top L' },
                  { id: 'tr', label: 'Top R' },
                  { id: 'center', label: 'Center' },
                  { id: 'bl', label: 'Bot L' },
                  { id: 'br', label: 'Bot R' },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={watermarkCorner === c.id ? 'active' : ''}
                    onClick={() => setWatermarkCorner(c.id)}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </>
          )}
          <input
            ref={logoInputRef}
            type="file"
            hidden
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={(e) => {
              onUploadWatermark(e.target.files?.[0])
              e.currentTarget.value = ''
            }}
          />
        </section>
      )}

      {/* ALWAYS-VISIBLE EXPORT CARD */}
      <section className="ins-card export-pin">
        <div className="ins-head">
          <span className="ins-kicker">EXPORT VIDEO</span>
          <span className="score-pill mono">~{formatBytes(estimatedBytes)}</span>
        </div>
        <div className="dim-grid two">
          <label className="ins-field">
            <div className="ins-input">
              <select value={selectedMime} onChange={(e) => setSelectedMime(e.target.value)} className="full-select">
                {formats.map((f) => <option key={f.mime} value={f.mime}>{f.label}</option>)}
              </select>
            </div>
          </label>
          <div className="scale-pills">
            {[24, 30, 60].map((rate) => (
              <button key={rate} type="button" className={fps === rate ? 'active' : ''} onClick={() => setFps(rate)}>
                {rate}
              </button>
            ))}
          </div>
        </div>
        <div className="kb-pills" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          {VIDEO_BITRATES.map((b) => (
            <button key={b.id} type="button" className={bitrate === b.bps ? 'active' : ''} onClick={() => setBitrate(b.bps)} title={b.note}>
              {b.label}
            </button>
          ))}
        </div>
        <div className="kb-pills" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginTop: 6 }}>
          {VIDEO_RESOLUTIONS.map((r) => (
            <button key={r.id} type="button" className={resolutionId === r.id ? 'active' : ''} onClick={() => setResolutionId?.(r.id)}>
              {r.id.toUpperCase()}
            </button>
          ))}
        </div>

        {error && <p className="ins-error" role="alert" style={{ marginTop: 8 }}>{error}</p>}

        <div className="ins-cta" style={{ marginTop: 10 }}>
          <button type="button" className="btn-lime full" disabled={!file || exporting} onClick={onExport}>
            {exporting ? `Exporting ${exportProgress}%${exportEta > 0 ? ` · ~${exportEta}s` : ''}…` : 'Export Edited Video →'}
          </button>
          {resultUrl && resultMeta && (
            <button type="button" className="btn-cyan full" onClick={onDownload}>
              <ArrowDownToLine size={15} /> Download .{resultMeta.ext.toUpperCase()} ({formatBytes(resultMeta.size)})
            </button>
          )}
        </div>
      </section>
    </aside>
  )
}
