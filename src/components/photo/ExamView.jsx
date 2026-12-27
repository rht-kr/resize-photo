import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowDownToLine,
  Building2,
  CheckCircle2,
  ExternalLink,
  Grid2X2,
  GraduationCap,
  IdCard,
  Landmark,
  PenTool,
  Plus,
  RefreshCw,
  ScanFace,
  Search,
  Trash2,
  Type,
  X,
} from 'lucide-react'
import { CompareCanvas } from '../studio/CompareCanvas'
import { EXAM_PRESETS, formatBytes } from '../../lib/presets'

const GROUPS = [
  { id: 'exams', label: 'India Exams', match: ['India Exams'], icon: GraduationCap, tone: 'indigo' },
  { id: 'passport', label: 'Passport & ID', match: ['Passport', 'ID Docs'], icon: IdCard, tone: 'cyan' },
  { id: 'signature', label: 'Signature', match: ['Signature'], icon: PenTool, tone: 'violet' },
  { id: 'sheets', label: 'Print Sheets', match: ['Print Sheet'], icon: Grid2X2, tone: 'emerald' },
]

const CUSTOM_NOTICES_KEY = 'rp-custom-exam-notices-v1'
const CACHED_FEED_KEY = 'rp-exam-feed-cache-v1'

export function ExamView({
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
  selectedExamId,
  onSelectExamPreset,
  width,
  height,
  onWidthChange,
  onHeightChange,
  targetSize,
  setTargetSize,
  stampEnabled,
  setStampEnabled,
  stampName,
  setStampName,
  stampDate,
  setStampDate,
  signatureMode,
  setSignatureMode,
  onLoadFile,
  onLoadDemo,
  onOpenPicker,
  onExport,
  onDownload,
  busy,
  error,
}) {
  const [activeGroup, setActiveGroup] = useState('all')
  const [feedMeta, setFeedMeta] = useState({ version: '', lastUpdated: '', disclaimer: '' })
  const [notices, setNotices] = useState([])
  const [sectorFilter, setSectorFilter] = useState('all') // all | Government | Private
  const [query, setQuery] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [showAddForm, setShowAddForm] = useState(false)
  const [customNotices, setCustomNotices] = useState(() => {
    try {
      return JSON.parse(window.localStorage.getItem(CUSTOM_NOTICES_KEY) || '[]')
    } catch {
      return []
    }
  })
  const [draft, setDraft] = useState({
    name: '',
    sector: 'Government',
    year: String(new Date().getFullYear()),
    pw: 413, ph: 531, pMax: 50,
    sw: 300, sh: 100, sMax: 20,
    officialUrl: '',
    note: '',
  })

  useEffect(() => {
    window.localStorage.setItem(CUSTOM_NOTICES_KEY, JSON.stringify(customNotices))
  }, [customNotices])

  const loadNoticeFeed = async () => {
    setRefreshing(true)
    const feedUrl = import.meta.env.VITE_EXAM_NOTICES_URL || '/exam-notices.json'
    try {
      const res = await fetch(`${feedUrl}${feedUrl.includes('?') ? '&' : '?'}t=${Date.now()}`, { cache: 'no-store' })
      if (!res.ok) throw new Error('Feed unavailable')
      const data = await res.json()
      if (Array.isArray(data?.notices)) {
        setNotices(data.notices)
        setFeedMeta({
          version: data.version || '',
          lastUpdated: data.lastUpdated || '',
          disclaimer: data.disclaimer || '',
        })
        window.localStorage.setItem(CACHED_FEED_KEY, JSON.stringify(data))
      }
    } catch {
      // Fallback to cached feed for offline PWA usage
      try {
        const cached = JSON.parse(window.localStorage.getItem(CACHED_FEED_KEY) || 'null')
        if (cached?.notices) {
          setNotices(cached.notices)
          setFeedMeta({
            version: cached.version || '',
            lastUpdated: `${cached.lastUpdated || ''} (cached)`,
            disclaimer: cached.disclaimer || '',
          })
        }
      } catch {
        // ignore
      }
    } finally {
      setRefreshing(false)
    }
  }

  useEffect(() => {
    loadNoticeFeed()
  }, [])

  const activePreset = EXAM_PRESETS.find((p) => p.id === selectedExamId) || EXAM_PRESETS[0]
  const [appliedNoticeSpec, setAppliedNoticeSpec] = useState(null)
  const effectiveSpec = appliedNoticeSpec || activePreset
  const outKB = resultBytes > 0 ? Math.round(resultBytes / 1024) : 0
  const inRange = effectiveSpec.maxKB
    ? outKB > 0 && outKB <= effectiveSpec.maxKB && (!effectiveSpec.minKB || outKB >= effectiveSpec.minKB)
    : outKB > 0

  const groupedPresets = useMemo(
    () => GROUPS.map((g) => ({
      ...g,
      items: EXAM_PRESETS.filter((p) => g.match.includes(p.category)),
    })),
    []
  )

  const visibleGroups = activeGroup === 'all'
    ? groupedPresets
    : groupedPresets.filter((g) => g.id === activeGroup)

  const allNotices = useMemo(() => [...customNotices, ...notices], [customNotices, notices])
  const filteredNotices = useMemo(() => {
    const q = query.trim().toLowerCase()
    return allNotices.filter((n) => {
      if (sectorFilter !== 'all' && n.sector !== sectorFilter) return false
      if (!q) return true
      return `${n.name} ${n.sector} ${n.note || ''} ${n.year || ''}`.toLowerCase().includes(q)
    })
  }, [allNotices, sectorFilter, query])

  const applyNoticeSpec = (notice, kind) => {
    const spec = kind === 'signature' ? notice.signature : notice.photo
    if (!spec) return
    const nextSpec = {
      id: kind === 'signature' ? `${notice.id}-sig` : `${notice.id}-photo`,
      category: notice.sector,
      name: `${notice.name} (${kind === 'signature' ? 'Signature' : 'Photo'})`,
      detail: `${notice.year || 'Latest'} · Verify with official notice`,
      width: spec.width,
      height: spec.height,
      targetKB: spec.targetKB || spec.maxKB || 50,
      maxKB: spec.maxKB || 50,
      minKB: spec.minKB || 5,
      format: spec.format || 'image/jpeg',
      bgLabel: spec.bg || (kind === 'signature' ? 'Pure white paper' : 'Plain white / light'),
      bgSuggestion: '#ffffff',
      layout: 'single',
      guide: kind === 'signature' ? 'signature' : 'face',
      signatureMode: kind === 'signature',
      stampDefault: Boolean(spec.stamp),
      officialUrl: notice.officialUrl || '',
    }
    setAppliedNoticeSpec(nextSpec)
    onSelectExamPreset(nextSpec)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const saveCustomNotice = (event) => {
    event.preventDefault()
    if (!draft.name.trim()) return
    const item = {
      id: `custom-${Date.now()}`,
      custom: true,
      sector: draft.sector,
      name: draft.name.trim(),
      year: draft.year || String(new Date().getFullYear()),
      status: 'Custom Saved',
      officialUrl: draft.officialUrl.trim() || '',
      note: draft.note.trim() || 'Added manually from latest official notification.',
      photo: { width: Number(draft.pw) || 413, height: Number(draft.ph) || 531, minKB: 10, maxKB: Number(draft.pMax) || 50, targetKB: Math.max(10, (Number(draft.pMax) || 50) - 5), format: 'image/jpeg', stamp: false },
      signature: { width: Number(draft.sw) || 300, height: Number(draft.sh) || 100, minKB: 10, maxKB: Number(draft.sMax) || 20, targetKB: Math.max(10, (Number(draft.sMax) || 20) - 2), format: 'image/jpeg' },
    }
    setCustomNotices((prev) => [item, ...prev])
    setShowAddForm(false)
    setDraft({ name: '', sector: 'Government', year: String(new Date().getFullYear()), pw: 413, ph: 531, pMax: 50, sw: 300, sh: 100, sMax: 20, officialUrl: '', note: '' })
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
          cropRatio={effectiveSpec.layout === 'single' ? Number(width || effectiveSpec.width) / Math.max(1, Number(height || effectiveSpec.height)) : 0}
          smartCrop={effectiveSpec.guide === 'face'}
          manualCrop={manualCrop}
          onManualCropChange={onManualCropChange}
          onApplyManualCrop={onApplyManualCrop}
          rotation={0}
          flipH={false}
          flipV={false}
          stampEnabled={stampEnabled}
          stampName={stampName}
          stampDate={stampDate}
          guideMode={effectiveSpec.guide}
          onLoadFile={onLoadFile}
          onLoadDemo={onLoadDemo}
          onOpenPicker={onOpenPicker}
          signatureMode={signatureMode}
        />

        {/* Quick Separated Presets */}
        <div className="exam-strip">
          <div className="exam-strip-head">
            <span className="ins-kicker"><ScanFace size={12} /> QUICK PRESETS BY CATEGORY</span>
            <small className="exam-disclaimer">Editable starter values · Verify with latest official notice</small>
          </div>

          <div className="exam-cat-tabs" role="tablist" aria-label="Preset categories">
            <button type="button" role="tab" aria-selected={activeGroup === 'all'} className={activeGroup === 'all' ? 'active' : ''} onClick={() => setActiveGroup('all')}>
              All <span className="mono">{EXAM_PRESETS.length}</span>
            </button>
            {groupedPresets.map((g) => {
              const Icon = g.icon
              return (
                <button
                  key={g.id}
                  type="button"
                  role="tab"
                  aria-selected={activeGroup === g.id}
                  className={`${activeGroup === g.id ? 'active' : ''} tone-${g.tone}`}
                  onClick={() => setActiveGroup(g.id)}
                >
                  <Icon size={12} /><span>{g.label}</span><span className="mono">{g.items.length}</span>
                </button>
              )
            })}
          </div>

          <div className="exam-groups-stack">
            {visibleGroups.map((group) => {
              const Icon = group.icon
              return (
                <div className="exam-group" key={group.id}>
                  <div className={`exam-group-header tone-${group.tone}`}>
                    <span className="exam-group-icon"><Icon size={13} /></span>
                    <strong>{group.label}</strong>
                    <i className="exam-group-line" />
                    <small className="mono">{group.items.length}</small>
                  </div>
                  <div className="exam-preset-grid">
                    {group.items.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        className={`exam-tile tone-${group.tone} ${selectedExamId === preset.id ? 'active' : ''}`}
                        onClick={() => {
                          setAppliedNoticeSpec(null)
                          onSelectExamPreset(preset)
                        }}
                      >
                        <div className="exam-tile-top">
                          <span className={`exam-dot tone-${group.tone}`} />
                          <strong>{preset.name}</strong>
                        </div>
                        <small className="mono">{preset.width} × {preset.height} px{preset.maxKB ? ` · ≤${preset.maxKB}KB` : ''}</small>
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Auto-Updatable Government & Private Exam Notice Directory */}
        <section className="exam-strip notice-board">
          <div className="notice-top-bar">
            <div>
              <span className="ins-kicker"><Landmark size={12} /> GOVERNMENT &amp; PRIVATE EXAM NOTICES</span>
              <h3 className="notice-heading">Photo &amp; Signature Size Directory</h3>
              {feedMeta.lastUpdated && (
                <small className="mono notice-updated">
                  Feed v{feedMeta.version || '2026'} · Updated {feedMeta.lastUpdated} · Offline cached
                </small>
              )}
            </div>
            <div className="notice-top-actions">
              <button type="button" className="tool-pill" onClick={loadNoticeFeed} disabled={refreshing} title="Fetch latest exam-notices.json feed">
                <RefreshCw size={12} className={refreshing ? 'spin-icon' : ''} /> <span>{refreshing ? 'Checking…' : 'Check Updates'}</span>
              </button>
              <button type="button" className="tool-pill active" onClick={() => setShowAddForm((v) => !v)}>
                {showAddForm ? <X size={12} /> : <Plus size={12} />} <span>{showAddForm ? 'Close' : 'Add Notice'}</span>
              </button>
            </div>
          </div>

          {feedMeta.disclaimer && (
            <p className="notice-disclaimer">
              <AlertTriangle size={13} /> {feedMeta.disclaimer}
            </p>
          )}

          {showAddForm && (
            <form className="notice-form" onSubmit={saveCustomNotice}>
              <div className="dim-grid two">
                <label className="ins-field">
                  <span>Exam / Company Name</span>
                  <div className="ins-input"><input required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Delhi Police 2027" /></div>
                </label>
                <label className="ins-field">
                  <span>Sector</span>
                  <div className="ins-input">
                    <select className="full-select" value={draft.sector} onChange={(e) => setDraft({ ...draft, sector: e.target.value })}>
                      <option value="Government">Government</option>
                      <option value="Private">Private</option>
                    </select>
                  </div>
                </label>
              </div>
              <div className="notice-form-row">
                <label className="ins-field"><span>Photo W</span><div className="ins-input"><input type="number" value={draft.pw} onChange={(e) => setDraft({ ...draft, pw: e.target.value })} /></div></label>
                <label className="ins-field"><span>Photo H</span><div className="ins-input"><input type="number" value={draft.ph} onChange={(e) => setDraft({ ...draft, ph: e.target.value })} /></div></label>
                <label className="ins-field"><span>Photo Max KB</span><div className="ins-input"><input type="number" value={draft.pMax} onChange={(e) => setDraft({ ...draft, pMax: e.target.value })} /></div></label>
                <label className="ins-field"><span>Sign W</span><div className="ins-input"><input type="number" value={draft.sw} onChange={(e) => setDraft({ ...draft, sw: e.target.value })} /></div></label>
                <label className="ins-field"><span>Sign H</span><div className="ins-input"><input type="number" value={draft.sh} onChange={(e) => setDraft({ ...draft, sh: e.target.value })} /></div></label>
                <label className="ins-field"><span>Sign Max KB</span><div className="ins-input"><input type="number" value={draft.sMax} onChange={(e) => setDraft({ ...draft, sMax: e.target.value })} /></div></label>
              </div>
              <div className="dim-grid two">
                <label className="ins-field">
                  <span>Official Portal URL (optional)</span>
                  <div className="ins-input"><input type="url" value={draft.officialUrl} onChange={(e) => setDraft({ ...draft, officialUrl: e.target.value })} placeholder="https://..." /></div>
                </label>
                <label className="ins-field">
                  <span>Short Note (optional)</span>
                  <div className="ins-input"><input value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} placeholder="e.g. White background" /></div>
                </label>
              </div>
              <button type="submit" className="btn-lime">Save Custom Exam Notice</button>
            </form>
          )}

          <div className="notice-controls">
            <div className="notice-search">
              <Search size={14} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search SSC, UPSC, RRB, NEET, TCS, GATE, PAN…"
              />
            </div>
            <div className="exam-cat-tabs" style={{ marginBottom: 0 }}>
              {[
                { id: 'all', label: 'All', icon: Landmark },
                { id: 'Government', label: 'Government', icon: Landmark },
                { id: 'Private', label: 'Private & Entrances', icon: Building2 },
              ].map((s) => {
                const Icon = s.icon
                return (
                  <button key={s.id} type="button" className={sectorFilter === s.id ? 'active' : ''} onClick={() => setSectorFilter(s.id)}>
                    <Icon size={12} /> <span>{s.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="notice-grid">
            {filteredNotices.map((n) => (
              <article key={n.id} className={`notice-card ${n.sector === 'Private' ? 'is-private' : ''}`}>
                <div className="notice-card-head">
                  <div>
                    <span className={`notice-sector-badge mono ${n.sector === 'Private' ? 'priv' : 'gov'}`}>
                      {n.sector} · {n.year}
                    </span>
                    <h4>{n.name}</h4>
                  </div>
                  <div className="notice-card-links">
                    {n.officialUrl && (
                      <a href={n.officialUrl} target="_blank" rel="noopener noreferrer" title="Verify official notification portal">
                        <ExternalLink size={13} />
                      </a>
                    )}
                    {n.custom && (
                      <button type="button" onClick={() => setCustomNotices((prev) => prev.filter((c) => c.id !== n.id))} aria-label="Delete custom notice">
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>

                <p className="notice-note">{n.note}</p>

                <div className="notice-spec-pair">
                  <button type="button" className="spec-btn" onClick={() => applyNoticeSpec(n, 'photo')}>
                    <span className="spec-lbl">PHOTO</span>
                    <strong className="mono">{n.photo.width}×{n.photo.height}px</strong>
                    <small className="mono">{n.photo.minKB}–{n.photo.maxKB} KB · JPG</small>
                  </button>
                  <button type="button" className="spec-btn sig" onClick={() => applyNoticeSpec(n, 'signature')}>
                    <span className="spec-lbl">SIGNATURE</span>
                    <strong className="mono">{n.signature.width}×{n.signature.height}px</strong>
                    <small className="mono">{n.signature.minKB}–{n.signature.maxKB} KB · Ink</small>
                  </button>
                </div>
              </article>
            ))}
            {filteredNotices.length === 0 && (
              <p className="ins-muted" style={{ gridColumn: '1 / -1' }}>No exam notices match "{query}". Click <strong>Add Notice</strong> above to save it.</p>
            )}
          </div>
        </section>
      </div>

      <aside className="inspector">
        <section className="ins-card glow-card">
          <div className="ins-head">
            <span className="ins-kicker">AUTO-APPLIED SPEC</span>
            <span className="chip-cyan mono">{effectiveSpec.category.toUpperCase()}</span>
          </div>
          <h3 className="exam-title">{effectiveSpec.name}</h3>
          <p className="ins-muted">{effectiveSpec.detail}</p>

          <div className="auto-spec-summary">
            <div><span>Dimensions</span><strong className="mono">{effectiveSpec.width} × {effectiveSpec.height} px</strong></div>
            <div><span>KB Limit</span><strong className="mono">{effectiveSpec.maxKB ? `${effectiveSpec.minKB || 5}–${effectiveSpec.maxKB} KB` : 'Print Full HD'}</strong></div>
            <div><span>Format</span><strong className="mono">{(effectiveSpec.format || 'image/jpeg').split('/')[1].replace('jpeg', 'JPG').toUpperCase()}</strong></div>
            <div><span>Background</span><strong>{effectiveSpec.bgLabel || 'Plain white'}</strong></div>
            <div><span>Mode</span><strong>{effectiveSpec.signatureMode ? 'Signature Ink Clean' : 'Portrait Face Guide'}</strong></div>
          </div>

          {effectiveSpec.officialUrl && (
            <a
              href={effectiveSpec.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="official-verify-link"
            >
              <ExternalLink size={12} /> Verify latest official notification
            </a>
          )}

          {resultBytes > 0 && (
            <div className={`compliance-box ${inRange ? 'pass' : 'warn'}`}>
              {inRange ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
              <div>
                <strong>{inRange ? 'Size Check Passed' : 'Check Size Limit'}</strong>
                <small className="mono">{formatBytes(resultBytes)} · {resultDims?.width}×{resultDims?.height} px</small>
              </div>
            </div>
          )}
        </section>

        <section className="ins-card">
          <div className="ins-head"><span className="ins-kicker">DIMENSIONS &amp; LIMIT</span></div>
          <div className="dim-grid two">
            <label className="ins-field">
              <span>Width</span>
              <div className="ins-input"><input type="number" min="1" value={width} onChange={(e) => onWidthChange(e.target.value)} /><small>px</small></div>
            </label>
            <label className="ins-field">
              <span>Height</span>
              <div className="ins-input"><input type="number" min="1" value={height} onChange={(e) => onHeightChange(e.target.value)} /><small>px</small></div>
            </label>
          </div>
          <label className="ins-field" style={{ marginTop: 10 }}>
            <span>Target Max File Size (KB)</span>
            <div className="ins-input"><input type="number" min="0" max="5000" value={targetSize} onChange={(e) => setTargetSize(Number(e.target.value))} /><small>KB</small></div>
          </label>
          <div className="kb-pills">
            {[18, 20, 45, 50, 100, 200].map((kb) => (
              <button key={kb} type="button" className={targetSize === kb ? 'active' : ''} onClick={() => setTargetSize(kb)}>{kb}KB</button>
            ))}
          </div>
        </section>

        <section className="ins-card">
          <div className="ins-head">
            <span className="ins-kicker"><Type size={11} /> NAME &amp; DATE STAMP</span>
            <label className="switch-mini">
              <input type="checkbox" checked={stampEnabled} onChange={(e) => setStampEnabled(e.target.checked)} />
              <span />
            </label>
          </div>
          {stampEnabled ? (
            <div className="stamp-fields">
              <label className="ins-field">
                <span>Candidate Name</span>
                <div className="ins-input"><input type="text" value={stampName} onChange={(e) => setStampName(e.target.value)} placeholder="e.g. ROHIT KUMAR" /></div>
              </label>
              <label className="ins-field">
                <span>Date of Photo (DOP)</span>
                <div className="ins-input"><input type="text" value={stampDate} onChange={(e) => setStampDate(e.target.value)} placeholder="e.g. 26-12-2026" /></div>
              </label>
            </div>
          ) : (
            <p className="ins-muted">Add a clean white bottom strip with your Name &amp; Date of Photo for SSC/exam applications.</p>
          )}

          <label className="check-row">
            <input type="checkbox" checked={signatureMode} onChange={(e) => setSignatureMode(e.target.checked)} />
            <span>Signature Ink Enhancer (pure white paper)</span>
          </label>
        </section>

        {error && <p className="ins-error" role="alert">{error}</p>}

        <div className="ins-cta">
          <button type="button" className="btn-lime full" disabled={!file || busy} onClick={onExport}>
            {busy ? 'Generating…' : `Generate ${effectiveSpec.name} →`}
          </button>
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
