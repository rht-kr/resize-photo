import {
  ArrowDownToLine,
  History,
  Palette,
  PenTool,
  RotateCcw,
  Smile,
  Sparkles,
  SunMedium,
  Upload,
  Zap,
} from 'lucide-react'
import { CompareCanvas } from '../studio/CompareCanvas'
import { PHOTO_FILTERS, formatBytes } from '../../lib/presets'

export function EnhanceView({
  file,
  sourceUrl,
  resultUrl,
  resultBytes,
  resultDims,
  dimensions,
  analysis,
  analyzing,
  cssFilter,
  manualCrop,
  onManualCropChange,
  onApplyManualCrop,
  brightness,
  setBrightness,
  contrast,
  setContrast,
  saturation,
  setSaturation,
  hueRotate = 0,
  setHueRotate,
  vignette = 0,
  setVignette,
  grain = 0,
  setGrain,
  blur,
  setBlur,
  sharpen,
  setSharpen,
  denoise,
  setDenoise,
  beautify,
  setBeautify,
  restore,
  setRestore,
  colorize,
  setColorize,
  autoWB,
  setAutoWB,
  grayscale,
  setGrayscale,
  sepia,
  setSepia,
  signatureMode,
  setSignatureMode,
  upscaleFactor,
  setUpscaleFactor,
  onAutoEnhance,
  onResetFilters,
  onLoadFile,
  onLoadDemo,
  onOpenPicker,
  onExport,
  onDownload,
  busy,
  error,
}) {
  const outW = dimensions.width ? Math.round(dimensions.width * upscaleFactor) : 0
  const outH = dimensions.height ? Math.round(dimensions.height * upscaleFactor) : 0

  const runQuickTool = (patch, setter, nextValue) => {
    setter(nextValue)
    if (file && !busy) {
      window.setTimeout(() => onExport?.(patch), 20)
    }
  }

  return (
    <div className="split-view">
      <div className="split-main">
        <CompareCanvas
          file={file}
          sourceUrl={sourceUrl}
          resultUrl={resultUrl}
          resultBytes={resultBytes}
          resultDims={resultDims}
          dimensions={dimensions}
          analysis={analysis}
          analyzing={analyzing}
          cssFilter={cssFilter}
          vignette={vignette}
          grain={grain}
          cropRatio={0}
          smartCrop={false}
          manualCrop={manualCrop}
          onManualCropChange={onManualCropChange}
          onApplyManualCrop={onApplyManualCrop}
          rotation={0}
          flipH={false}
          flipV={false}
          stampEnabled={false}
          stampName=""
          stampDate=""
          onLoadFile={onLoadFile}
          onLoadDemo={onLoadDemo}
          onOpenPicker={onOpenPicker}
          signatureMode={signatureMode}
        />
      </div>

      <aside className="inspector">
        <section className="ins-card glow-card">
          <div className="ins-head">
            <span className="ins-kicker"><Sparkles size={11} /> AI CLARITY ENGINE</span>
            <span className="chip-cyan mono">LOCAL</span>
          </div>
          <p className="ins-muted">
            Real pixel-level Unsharp Mask, adaptive denoise, auto-levels exposure fix &amp; multi-pass resampling.
          </p>
          <div className="quick-enhance-grid">
            <button
              type="button"
              className="action-tile lime"
              disabled={!file || busy}
              onClick={() => {
                onAutoEnhance()
                window.setTimeout(() => onExport?.({ view: 'enhance', sharpen: 55, denoise: 16, autoWB: 55 }), 40)
              }}
            >
              <Zap size={15} />
              <strong>HD Upscale Boost</strong>
              <small>Sharp eyes, hair &amp; detail</small>
            </button>
            <button
              type="button"
              className={`action-tile ${beautify > 0 ? 'cyan-active' : ''}`}
              disabled={!file || busy}
              onClick={() => {
                const next = beautify > 0 ? 0 : 65
                runQuickTool({ view: 'enhance', beautify: next }, setBeautify, next)
              }}
            >
              <Smile size={15} />
              <strong>Face Beautify</strong>
              <small>Natural skin smooth</small>
            </button>
            <button
              type="button"
              className={`action-tile ${restore > 0 ? 'cyan-active' : ''}`}
              disabled={!file || busy}
              onClick={() => {
                const next = restore > 0 ? 0 : 75
                runQuickTool({ view: 'enhance', restore: next }, setRestore, next)
              }}
            >
              <History size={15} />
              <strong>Restore Old Photo</strong>
              <small>Repair dust &amp; fading</small>
            </button>
            <button
              type="button"
              className={`action-tile ${colorize > 0 ? 'cyan-active' : ''}`}
              disabled={!file || busy}
              onClick={() => {
                const next = colorize > 0 ? 0 : 70
                runQuickTool({ view: 'enhance', colorize: next }, setColorize, next)
              }}
            >
              <Palette size={15} />
              <strong>B&amp;W Colorize</strong>
              <small>Warm natural tone</small>
            </button>
            <button
              type="button"
              className={`action-tile ${autoWB > 0 ? 'cyan-active' : ''}`}
              disabled={!file || busy}
              onClick={() => {
                const next = autoWB > 0 ? 0 : 70
                runQuickTool({ view: 'enhance', autoWB: next }, setAutoWB, next)
              }}
            >
              <SunMedium size={15} />
              <strong>Auto Color &amp; Light</strong>
              <small>AI white balance fix</small>
            </button>
            <button
              type="button"
              className={`action-tile ${signatureMode ? 'cyan-active' : ''}`}
              disabled={!file || busy}
              onClick={() => {
                const next = !signatureMode
                runQuickTool({ view: 'enhance', signatureMode: next }, setSignatureMode, next)
              }}
            >
              <PenTool size={15} />
              <strong>Ink Cleaner</strong>
              <small>Pure white signature</small>
            </button>
          </div>
          {(beautify > 0 || restore > 0 || colorize > 0 || autoWB > 0) && (
            <div className="slider-stack" style={{ marginTop: 12 }}>
              {beautify > 0 && (
                <label className="slider-field">
                  <span>Face Beautify <b className="mono">{beautify}%</b></span>
                  <input type="range" min="0" max="100" value={beautify} onChange={(e) => setBeautify(Number(e.target.value))} />
                </label>
              )}
              {restore > 0 && (
                <label className="slider-field">
                  <span>Scratch &amp; Fade Restore <b className="mono">{restore}%</b></span>
                  <input type="range" min="0" max="100" value={restore} onChange={(e) => setRestore(Number(e.target.value))} />
                </label>
              )}
              {colorize > 0 && (
                <label className="slider-field">
                  <span>Warm Colorize <b className="mono">{colorize}%</b></span>
                  <input type="range" min="0" max="100" value={colorize} onChange={(e) => setColorize(Number(e.target.value))} />
                </label>
              )}
              {autoWB > 0 && (
                <label className="slider-field">
                  <span>Auto White Balance <b className="mono">{autoWB}%</b></span>
                  <input type="range" min="0" max="100" value={autoWB} onChange={(e) => setAutoWB(Number(e.target.value))} />
                </label>
              )}
            </div>
          )}
          <p className="ins-hint">Tap any AI tile to auto-render instantly and drag the Compare slider to inspect before vs after. (Local warm colorize runs free on-device; deep neural colorization needs a backend model.)</p>
        </section>

        <section className="ins-card">
          <div className="ins-head">
            <span className="ins-kicker">EFFECTS &amp; FILTERS</span>
            <small className="mono">{PHOTO_FILTERS.length}</small>
          </div>
          <div className="lut-grid photo-filter-scroll">
            {PHOTO_FILTERS.map((fx) => {
              const isActive =
                brightness === fx.brightness &&
                contrast === fx.contrast &&
                saturation === fx.saturation &&
                hueRotate === (fx.hueRotate || 0) &&
                vignette === (fx.vignette || 0) &&
                grain === (fx.grain || 0) &&
                blur === fx.blur &&
                grayscale === fx.grayscale &&
                sepia === fx.sepia
              return (
                <button
                  key={fx.id}
                  type="button"
                  title={fx.effect}
                  className={`lut-tile ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    setBrightness(fx.brightness)
                    setContrast(fx.contrast)
                    setSaturation(fx.saturation)
                    setHueRotate?.(fx.hueRotate || 0)
                    setVignette?.(fx.vignette || 0)
                    setGrain?.(fx.grain || 0)
                    setBlur(fx.blur)
                    setGrayscale(fx.grayscale)
                    setSepia(fx.sepia)
                    setSignatureMode(false)
                  }}
                >
                  <span className="lut-swatch" style={{ background: fx.swatch }} />
                  <small>{fx.label}</small>
                </button>
              )
            })}
          </div>
        </section>

        <section className="ins-card">
          <div className="ins-head">
            <span className="ins-kicker">UPSCALE EXPORT</span>
            {outW > 0 && <small className="mono">{outW}×{outH}</small>}
          </div>
          <div className="scale-pills">
            {[1, 2, 4].map((factor) => (
              <button
                key={factor}
                type="button"
                className={upscaleFactor === factor ? 'active' : ''}
                onClick={() => setUpscaleFactor(factor)}
              >
                {factor}× {factor === 1 ? 'Original' : factor === 2 ? 'HD' : 'Ultra'}
              </button>
            ))}
          </div>
          <p className="ins-hint">Multi-step resampling + sharpening improves crispness. Cannot invent details missing from the source.</p>
        </section>

        <section className="ins-card">
          <div className="ins-head">
            <span className="ins-kicker">PRECISION CONTROLS</span>
            <button type="button" className="link-reset" onClick={onResetFilters}>
              <RotateCcw size={11} /> Reset
            </button>
          </div>

          <div className="slider-stack">
            <label className="slider-field">
              <span>AI Sharpen (Unsharp Mask) <b className="mono">{sharpen}%</b></span>
              <input type="range" min="0" max="100" value={sharpen} onChange={(e) => setSharpen(Number(e.target.value))} />
            </label>
            <label className="slider-field">
              <span>Smart Denoise <b className="mono">{denoise}%</b></span>
              <input type="range" min="0" max="100" value={denoise} onChange={(e) => setDenoise(Number(e.target.value))} />
            </label>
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
              <span>Soft Blur <b className="mono">{blur}px</b></span>
              <input type="range" min="0" max="8" value={blur} onChange={(e) => setBlur(Number(e.target.value))} />
            </label>
          </div>

          <div className="toggle-pair">
            <button type="button" className={grayscale ? 'active' : ''} onClick={() => setGrayscale((v) => !v)}>B&amp;W Mono</button>
            <button type="button" className={sepia ? 'active' : ''} onClick={() => setSepia((v) => !v)}>Warm Sepia</button>
          </div>
        </section>

        {error && <p className="ins-error" role="alert">{error}</p>}

        <div className="ins-cta">
          {!file ? (
            <button type="button" className="btn-lime full" onClick={onOpenPicker}>
              <Upload size={15} /> Upload Photo to Enhance
            </button>
          ) : (
            <button type="button" className="btn-lime full" disabled={busy} onClick={() => onExport({ view: 'enhance' })}>
              {busy ? 'Rendering HD Output…' : `Render ${upscaleFactor}× Enhanced Photo →`}
            </button>
          )}
          {resultUrl && (
            <button type="button" className="btn-cyan full" onClick={onDownload}>
              <ArrowDownToLine size={15} /> Download ({formatBytes(resultBytes)})
            </button>
          )}
        </div>
      </aside>
    </div>
  )
}
