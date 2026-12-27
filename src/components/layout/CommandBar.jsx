import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Command, Eye, Loader2, Sparkles, X } from 'lucide-react'
import { COMMAND_SUGGESTIONS } from '../../lib/presets'

export function CommandBar({
  onRunCommand,
  lastRecipe,
  onClearRecipe,
  aiStatus,
  aiBusy,
  useVision,
  onToggleVision,
  hasFile,
}) {
  const inputRef = useRef(null)
  const [value, setValue] = useState('')
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        inputRef.current?.focus()
        setFocused(true)
      } else if (event.key === 'Escape' && document.activeElement === inputRef.current) {
        inputRef.current?.blur()
        setFocused(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const submit = (raw) => {
    const prompt = (raw ?? value).trim()
    if (!prompt || aiBusy) return
    onRunCommand(prompt)
    setValue('')
    setFocused(false)
    inputRef.current?.blur()
  }

  const isLive = Boolean(aiStatus?.live)

  return (
    <div className={`cmd-wrap ${focused ? 'is-focused' : ''} ${aiBusy ? 'is-busy' : ''}`}>
      <form
        className="cmd-bar"
        onSubmit={(event) => {
          event.preventDefault()
          submit(value)
        }}
      >
        <span className="cmd-ai-orb" aria-hidden="true">
          {aiBusy ? <Loader2 size={14} className="spin-icon" /> : <Sparkles size={14} />}
        </span>

        <input
          ref={inputRef}
          type="text"
          value={value}
          onFocus={() => setFocused(true)}
          onBlur={() => window.setTimeout(() => setFocused(false), 160)}
          onChange={(event) => setValue(event.target.value)}
          placeholder={
            isLive
              ? 'Ask Gemini AI anything about this photo… e.g. "is photo ko SSC ke liye optimize karo"'
              : 'Ask AI in English or Hinglish… e.g. "SSC photo under 50kb" or "background hatao white"'
          }
          aria-label="AI Command Bar"
        />

        <span
          className={`engine-pill ${isLive ? 'live' : 'local'}`}
          title={
            isLive
              ? `Connected to live server AI (${aiStatus.model || 'gemini-3.5-flash-lite'}). Key stays on server.`
              : 'Running local on-device parser. Add GEMINI_API_KEY in .env.local for live Gemini AI.'
          }
        >
          <i />
          {isLive ? 'GEMINI LIVE' : 'LOCAL AI'}
        </span>

        {isLive && hasFile && (
          <button
            type="button"
            className={`vision-chip ${useVision ? 'active' : ''}`}
            onClick={onToggleVision}
            title="Send a small 384px thumbnail with your command so Gemini can inspect lighting, crop & quality"
          >
            <Eye size={12} />
            <span>Vision</span>
          </button>
        )}

        <span className="cmd-kbd" aria-hidden="true">
          <Command size={11} />K
        </span>

        <button
          type="submit"
          className="cmd-run-btn"
          disabled={!value.trim() || aiBusy}
          aria-label="Execute AI command"
        >
          <span>{aiBusy ? 'Thinking' : 'Run'}</span>
          {!aiBusy && <ArrowRight size={13} />}
        </button>
      </form>

      {focused && (
        <div className="cmd-dropdown" role="listbox" aria-label="Suggested AI commands">
          <div className="cmd-dropdown-head">
            <span>{isLive ? 'LIVE GEMINI MULTIMODAL RECIPES' : 'INSTANT AI RECIPES'}</span>
            <small>
              {isLive
                ? 'English · Hindi · Hinglish · Server-secured API'
                : 'On-device parser · Add GEMINI_API_KEY to .env.local for live AI'}
            </small>
          </div>
          <div className="cmd-chips">
            {COMMAND_SUGGESTIONS.map((item) => (
              <button
                key={item}
                type="button"
                className="cmd-chip"
                onMouseDown={(event) => {
                  event.preventDefault()
                  submit(item)
                }}
              >
                <Sparkles size={11} />
                {item}
              </button>
            ))}
          </div>
        </div>
      )}

      {lastRecipe && (
        <div className={`cmd-toast ${lastRecipe.ok ? 'ok' : 'warn'}`} role="status">
          <div className="cmd-toast-pills">
            {lastRecipe.mode === 'gemini' && (
              <span className="recipe-pill kind-gemini">GEMINI</span>
            )}
            {lastRecipe.ok && lastRecipe.actions?.map((act, i) => (
              <span key={`${act.label}-${i}`} className={`recipe-pill kind-${act.kind}`}>
                {act.label}
              </span>
            ))}
            <span className="cmd-toast-text">{lastRecipe.summary}</span>
          </div>
          <button type="button" className="cmd-toast-close" onClick={onClearRecipe} aria-label="Dismiss message">
            <X size={13} />
          </button>
        </div>
      )}
    </div>
  )
}
