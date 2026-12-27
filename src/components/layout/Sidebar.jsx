import {
  BookOpen,
  Clapperboard,
  Eraser,
  Home,
  Languages,
  Layers,
  LayoutGrid,
  Moon,
  Palette,
  ScanFace,
  ScanLine,
  ShieldCheck,
  Smile,
  Sparkles,
  Sun,
  Trash2,
  UserRound,
  Wand2,
  Wrench,
} from 'lucide-react'
import { t } from '../../lib/i18n'

const NAV_ITEMS = [
  { id: 'hub', shortLabel: 'Home', icon: Home },
  { id: 'ai-create', shortLabel: 'Create AI', icon: Sparkles },
  { id: 'studio', shortLabel: 'Photo', icon: Wand2 },
  { id: 'beauty', shortLabel: 'Beauty', icon: Smile },
  { id: 'scanner', shortLabel: 'Scan', icon: ScanLine },
  { id: 'enhance', shortLabel: 'Enhance', icon: Sparkles },
  { id: 'background', shortLabel: 'BG AI', icon: Eraser },
  { id: 'avatars', shortLabel: 'Avatars', icon: UserRound },
  { id: 'creator', shortLabel: 'Collage', icon: LayoutGrid },
  { id: 'video', shortLabel: 'Video', icon: Clapperboard },
  { id: 'exam', shortLabel: 'Exam', icon: ScanFace },
  { id: 'toolkit', shortLabel: 'Toolkit', icon: Wrench },
  { id: 'suite', shortLabel: 'Suite', icon: Palette },
  { id: 'batch', shortLabel: 'Batch', icon: Layers },
]

export function Sidebar({
  activeView,
  onSelectView,
  theme,
  onToggleTheme,
  lang = 'en',
  onToggleLang,
  onOpenTutorials,
  onClearSession,
  processedCount,
  totalSavedBytes,
  formatBytes,
}) {
  const strings = t(lang)
  return (
    <>
      {/* Desktop / Laptop Sticky Glass Left Rail */}
      <aside className="rail" aria-label="Studio navigation">
        <div
          className="rail-brand"
          onClick={() => onSelectView('hub')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && onSelectView('hub')}
        >
          <div className="brand-cube">
            <Sparkles size={17} strokeWidth={2.3} />
          </div>
          <div className="brand-copy">
            <strong>ResizePhoto</strong>
            <small>{strings.brandSub}</small>
          </div>
        </div>

        <nav className="rail-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = activeView === item.id
            return (
              <button
                key={item.id}
                type="button"
                className={`rail-item ${active ? 'active' : ''}`}
                onClick={() => onSelectView(item.id)}
                aria-current={active ? 'page' : undefined}
              >
                <span className="rail-icon"><Icon size={17} strokeWidth={active ? 2.2 : 1.75} /></span>
                <span className="rail-label">{strings.nav[item.id] || item.shortLabel}</span>
                {active && <i className="rail-active-dot" />}
              </button>
            )
          })}
          <button
            type="button"
            className="rail-item"
            onClick={onOpenTutorials}
          >
            <span className="rail-icon"><BookOpen size={17} strokeWidth={1.75} /></span>
            <span className="rail-label">{strings.tutorials}</span>
          </button>
        </nav>

        <div className="rail-spacer" />

        {(processedCount > 0 || totalSavedBytes > 0) && (
          <div className="rail-metrics">
            <div className="rail-metric">
              <small>EXPORTED</small>
              <strong>{processedCount}</strong>
            </div>
            <div className="rail-metric">
              <small>SAVED</small>
              <strong>{totalSavedBytes > 0 ? formatBytes(totalSavedBytes) : '—'}</strong>
            </div>
          </div>
        )}

        <div className="rail-footer rail-footer-stack">
          <div className="rail-privacy-row">
            <div className="rail-privacy" title={strings.privacyNote}>
              <ShieldCheck size={14} />
              <span>{strings.localOnly}</span>
            </div>
            <button
              type="button"
              className="rail-mini-btn"
              onClick={onClearSession}
              title={strings.clearSession}
              aria-label={strings.clearSession}
            >
              <Trash2 size={13} />
            </button>
          </div>
          <div className="rail-util-row">
            <button
              type="button"
              className="rail-lang-btn"
              onClick={onToggleLang}
              title="Switch English / Hindi"
              aria-label="Switch language between English and Hindi"
            >
              <Languages size={13} />
              <span>{lang === 'hi' ? 'EN / हिं ✓' : 'EN ✓ / हिं'}</span>
            </button>
            <button
              type="button"
              className="rail-theme-btn"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Top Header */}
      <header className="mobile-header">
        <button type="button" className="mobile-brand" onClick={() => onSelectView('hub')}>
          <span className="brand-cube mobile-cube">
            <Sparkles size={14} strokeWidth={2.4} />
          </span>
          <strong>ResizePhoto</strong>
        </button>
        <div className="mobile-header-actions">
          <button
            type="button"
            className="mobile-local-pill"
            onClick={onOpenTutorials}
            title={strings.tutorials}
            style={{ cursor: 'pointer' }}
          >
            <BookOpen size={11} /> {strings.tutorials}
          </button>
          <button
            type="button"
            className="rail-theme-btn"
            onClick={onToggleLang}
            aria-label="Switch language"
            title="EN / Hindi"
            style={{ width: 'auto', padding: '0 8px', fontSize: 10, fontWeight: 700 }}
          >
            {lang === 'hi' ? 'EN' : 'हिं'}
          </button>
          <button
            type="button"
            className="rail-theme-btn"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </header>

      {/* Mobile Frosted-Glass Bottom Tab Navigation */}
      <nav className="mobile-bottom-nav" aria-label="Mobile studio navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = activeView === item.id
          return (
            <button
              key={item.id}
              type="button"
              className={`m-tab ${active ? 'active' : ''}`}
              onClick={() => onSelectView(item.id)}
              aria-current={active ? 'page' : undefined}
            >
              <span className="m-tab-icon">
                <Icon size={18} strokeWidth={active ? 2.3 : 1.75} />
              </span>
              <span className="m-tab-label">{item.shortLabel}</span>
            </button>
          )
        })}
      </nav>
    </>
  )
}
