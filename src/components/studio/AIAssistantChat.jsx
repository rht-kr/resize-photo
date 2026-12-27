import { useCallback, useEffect, useRef, useState } from 'react'
import { Bot, MessageSquare, Mic, MicOff, Send, Sparkles, Volume2, VolumeX, X } from 'lucide-react'
import { generateImageDescription } from '../../lib/aiMagic'
import { t } from '../../lib/i18n'

const QUICK_PROMPTS = [
  'Describe this photo',
  'Golden Hour filter lagao',
  'AI Shadow Remover',
  'AI Face Lighting',
  'Blur fix karo',
  'SSC photo under 50kb',
  'Remove background white',
  'Film Grain filter',
]

export function AIAssistantChat({
  file,
  dimensions,
  analysis,
  aiStatus,
  lang = 'en',
  onRunCommand,
  onOpenView,
}) {
  const strings = t(lang)
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [voiceReply, setVoiceReply] = useState(false)
  const [listening, setListening] = useState(false)
  const [voiceNote, setVoiceNote] = useState('')
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'bot',
      text: strings.chatWelcome,
    },
  ])
  const scrollRef = useRef(null)
  const recognitionRef = useRef(null)

  const speakText = useCallback((text) => {
    if (!voiceReply || typeof window === 'undefined' || !('speechSynthesis' in window)) return
    try {
      window.speechSynthesis.cancel()
      const clean = String(text || '').replace(/\s+/g, ' ').slice(0, 280)
      const utter = new SpeechSynthesisUtterance(clean)
      utter.lang = lang === 'hi' ? 'hi-IN' : 'en-IN'
      utter.rate = 1.02
      window.speechSynthesis.speak(utter)
    } catch {
      // Ignore browser TTS restriction errors
    }
  }, [voiceReply, lang])

  useEffect(() => () => {
    recognitionRef.current?.stop?.()
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  }, [])

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, open])

  const sendMessage = async (raw) => {
    const text = (raw ?? input).trim()
    if (!text || busy) return
    setInput('')
    setVoiceNote('')

    const userMsg = { id: `u-${Date.now()}`, role: 'user', text }
    setMessages((prev) => [...prev, userMsg])
    setBusy(true)

    const pushBot = (reply) => {
      setMessages((prev) => [...prev, { id: `b-${Date.now()}`, role: 'bot', text: reply }])
      speakText(reply)
    }

    try {
      const q = text.toLowerCase()

      // Built-in AI Image Description answer right inside chat!
      if (/\bdescrib|caption|alt\s*text|kya\s*hai\s*photo|about\s*photo|batao\s*photo/.test(q)) {
        const desc = generateImageDescription(analysis, dimensions, file?.name)
        const reply = desc
          ? `${desc.summary}\n\nAlt-text: "${desc.altText}"\nBest for: ${desc.useCase}\nTip: ${desc.tip}`
          : 'Pehle koi photo load karo (ya Studio Hub se Demo try karo), phir main turant uska detailed description aur alt-text bana dunga!'
        pushBot(reply)
        return
      }

      // Direct navigation shortcuts
      if (/\bgenerate\s*image|\bwallpaper\b|\bai\s*image\s*gen/.test(q)) {
        onOpenView?.('ai-create')
        pushBot('AI Create (Wallpaper / Image Generator) open kar diya!')
        return
      }
      if (/\bobject\s*remov|\bwatermark\s*remov/.test(q)) {
        onOpenView?.('creator', 'inpaint')
        pushBot('Object & Watermark Remover (brush cleanup) open kar diya!')
        return
      }

      // Execute command through main Studio AI pipeline (uses Gemini Live if configured, otherwise local AI!)
      const res = await onRunCommand?.(text)
      if (res?.ok) {
        const tags = (res.actions || []).map((a) => a.label).join(' · ')
        pushBot(`${res.summary || 'Done!'}${tags ? `\nActions: ${tags}` : ''}`)
      } else {
        pushBot(res?.summary || 'Try asking: "Describe this photo", "Cyberpunk filter", "Shadow remove karo", "Face lighting", "Blur fix karo", or "Background white".')
      }
    } catch (err) {
      pushBot(err?.message || 'Kuch error aaya — dubara try karo.')
    } finally {
      setBusy(false)
    }
  }

  const toggleVoiceInput = () => {
    const SpeechRec = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null
    if (!SpeechRec) {
      setVoiceNote(lang === 'hi' ? 'Is browser me Voice Input support nahi hai (Chrome/Edge try karo).' : 'Voice input is not supported in this browser. Try Chrome or Edge.')
      return
    }
    if (listening) {
      recognitionRef.current?.stop?.()
      setListening(false)
      return
    }
    try {
      const rec = new SpeechRec()
      rec.lang = lang === 'hi' ? 'hi-IN' : 'en-IN'
      rec.interimResults = false
      rec.maxAlternatives = 1
      rec.onstart = () => {
        setListening(true)
        setVoiceNote(strings.listening)
      }
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || ''
        if (transcript) {
          setInput(transcript)
          sendMessage(transcript)
        }
      }
      rec.onerror = () => {
        setVoiceNote(lang === 'hi' ? 'Mic permission check karo ya dobara bolo.' : 'Could not hear clearly — check mic permission and try again.')
        setListening(false)
      }
      rec.onend = () => {
        setListening(false)
      }
      recognitionRef.current = rec
      rec.start()
    } catch {
      setListening(false)
    }
  }

  return (
    <div className="ai-chat-root">
      {open && (
        <div className="ai-chat-panel" role="dialog" aria-label="AI Photo Assistant Chatbot">
          <div className="ai-chat-head">
            <div className="ai-chat-title">
              <span className="ai-chat-orb"><Bot size={15} /></span>
              <div>
                <strong>AI Photo Assistant</strong>
                <small>{aiStatus?.live ? 'Gemini Live connected' : 'On-device AI · English / Hinglish'}</small>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                className={`ai-voice-toggle ${voiceReply ? 'active' : ''}`}
                onClick={() => setVoiceReply((v) => !v)}
                title={voiceReply ? strings.voiceOn : strings.voiceOff}
                aria-label={voiceReply ? strings.voiceOn : strings.voiceOff}
              >
                {voiceReply ? <Volume2 size={14} /> : <VolumeX size={14} />}
              </button>
              <button type="button" className="cmd-toast-close" onClick={() => setOpen(false)} aria-label="Close AI Assistant">
                <X size={15} />
              </button>
            </div>
          </div>

          <div className="ai-chat-body" ref={scrollRef}>
            {messages.map((m) => (
              <div key={m.id} className={`ai-msg ${m.role === 'user' ? 'is-user' : 'is-bot'}`}>
                {m.role === 'bot' && <Sparkles size={12} className="ai-msg-icon" />}
                <span>{m.text}</span>
              </div>
            ))}
            {busy && <div className="ai-msg is-bot is-typing"><span>Thinking…</span></div>}
          </div>

          {voiceNote && <div className="ai-voice-note">{voiceNote}</div>}

          <div className="ai-chat-chips">
            {QUICK_PROMPTS.map((chip) => (
              <button key={chip} type="button" onClick={() => sendMessage(chip)} disabled={busy}>
                {chip}
              </button>
            ))}
          </div>

          <form
            className="ai-chat-form"
            onSubmit={(e) => {
              e.preventDefault()
              sendMessage(input)
            }}
          >
            <button
              type="button"
              className={`ai-mic-btn ${listening ? 'is-listening' : ''}`}
              onClick={toggleVoiceInput}
              title={listening ? strings.listening : 'Speak command'}
              aria-label={listening ? strings.listening : 'Voice input'}
            >
              {listening ? <MicOff size={14} /> : <Mic size={14} />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={strings.chatPlaceholder}
              aria-label="Message AI Photo Assistant"
            />
            <button type="submit" disabled={!input.trim() || busy} aria-label="Send message">
              <Send size={14} />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        className={`ai-chat-fab ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label="Open AI Photo Assistant Chatbot"
        title="AI Photo Assistant Chatbot"
      >
        {open ? <X size={19} /> : <MessageSquare size={18} />}
        <span>{open ? 'Close' : 'AI Chat'}</span>
      </button>
    </div>
  )
}
