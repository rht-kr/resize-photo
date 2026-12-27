import { useState } from 'react'
import { ArrowRight, BookOpen, Clapperboard, Eraser, ScanFace, Sparkles, Wand2, X } from 'lucide-react'

const GUIDES = [
  {
    id: 'exam',
    icon: ScanFace,
    view: 'exam',
    title: { en: 'Exam & Passport Photo (Under 50 KB)', hi: 'एग्जाम व पासपोर्ट फोटो (50 KB से कम)' },
    steps: {
      en: [
        'Open Exam & ID tab and select SSC, UPSC, RRB, or Passport 35×45 mm.',
        'Upload a clear front-facing photo and align eyes with the biometric oval guide.',
        'Enable Name + Date of Photo (DOP) stamp if required by your official notice.',
        'Keep Target Size at 45 KB (JPG) and click Export to download portal-ready photo.',
      ],
      hi: [
        'एग्जाम व ID टैब खोलें और SSC, UPSC, RRB या पासपोर्ट 35×45 mm चुनें।',
        'साफ सामने से ली गई फोटो अपलोड करें और आँखों को ओवल गाइड में सेट करें।',
        'जरूरत हो तो नाम व Date of Photo (DOP) स्टैम्प चालू करें।',
        'Target Size 45 KB (JPG) रखकर Export दबाएं और पोर्टल-रेडी फोटो डाउनलोड करें।',
      ],
    },
  },
  {
    id: 'portrait',
    icon: Wand2,
    view: 'studio',
    title: { en: 'Pro Portrait Edit & 25 Filters', hi: 'प्रो पोर्ट्रेट एडिट व 25 फ़िल्टर' },
    steps: {
      en: [
        'Open Photo Studio and load your portrait (or try the built-in Portrait demo).',
        'In Edit tab, click One-Click Photo Enhancer, then tune Face Lighting & Shadow Remover.',
        'Use Portrait & Privacy sliders for Face Retouch, Skin Enhancer, Teeth Whitening, or Face Blur.',
        'Switch to Effects tab to pick any of the 25 filters (e.g. Golden Hour, Cinematic, Film Grain).',
      ],
      hi: [
        'फोटो स्टूडियो खोलें और अपनी फोटो डालें (या डेमो पोर्ट्रेट आज़माएं)।',
        'एडिट टैब में One-Click Enhancer दबाएं, फिर Face Lighting और Shadow Remover सेट करें।',
        'Portrait & Privacy से Face Retouch, Skin Enhancer या Face Blur लगाएं।',
        'फ़िल्टर टैब में 25 में से कोई भी फ़िल्टर (Golden Hour, Cinematic, Film Grain) चुनें।',
      ],
    },
  },
  {
    id: 'bg',
    icon: Eraser,
    view: 'background',
    title: { en: 'Remove & Change Background', hi: 'बैकग्राउंड हटाएं व बदलें' },
    steps: {
      en: [
        'Open BG Lab and drop any portrait or product photo.',
        'Run local AI cutout (first run downloads model once, then works completely offline).',
        'Pick Transparent PNG, Studio White, Passport Blue, or Portrait Bokeh blur.',
        'Download directly or send the cutout straight into Photo Studio for resizing.',
      ],
      hi: [
        'BG लैब खोलें और कोई भी पोर्ट्रेट या प्रोडक्ट फोटो अपलोड करें।',
        'लोकल AI कटआउट चलाएं (पहली बार मॉडल डाउनलोड होता है, फिर ऑफलाइन चलता है)।',
        'Transparent PNG, White, Passport Blue या Bokeh बैकग्राउंड चुनें।',
        'सीधे डाउनलोड करें या रिसाइज़ के लिए फोटो स्टूडियो में भेजें।',
      ],
    },
  },
  {
    id: 'batch',
    icon: Sparkles,
    view: 'batch',
    title: { en: 'Batch Resize & ZIP Download', hi: 'एक साथ कई फोटो रिसाइज़ व ZIP' },
    steps: {
      en: [
        'Open Batch ZIP and upload multiple photos at once (JPG, PNG, WEBP, HEIC supported).',
        'Pick a one-click recipe like Web Ultra-Fast, Instagram Pack, or Portal Under 50 KB.',
        'Click Run Batch to resize and compress every file locally inside your browser.',
        'Hit Download All as ZIP — zero files ever leave your device.',
      ],
      hi: [
        'बैच ZIP खोलें और एक साथ कई फोटो (JPG, PNG, WEBP, HEIC) अपलोड करें।',
        'Web Ultra-Fast, Instagram Pack या Portal Under 50 KB प्रीसेट चुनें।',
        'Run Batch दबाकर ब्राउज़र में ही सारी फोटो प्रोसेस करें।',
        'Download All as ZIP पर क्लिक करें — कोई भी फाइल सर्वर पर नहीं जाती।',
      ],
    },
  },
  {
    id: 'video',
    icon: Clapperboard,
    view: 'video',
    title: { en: 'Reels / Shorts Video Editor', hi: 'रील्स / शॉर्ट्स वीडियो एडिटर' },
    steps: {
      en: [
        'Open Video Lab and drop any MP4/WebM video (or load the built-in demo video).',
        'Use the Multi-Track Timeline to trim, split clips with the razor tool, or add timed captions.',
        'Apply cinematic LUT filters, Blur Pad Fit (9:16), BGM audio mixing, and stickers.',
        'Export MP4/WEBM locally with live ETA progress and cancel control.',
      ],
      hi: [
        'वीडियो लैब खोलें और कोई भी MP4/WebM वीडियो चुनें (या डेमो वीडियो चलाएं)।',
        'मल्टी-ट्रैक टाइमलाइन से ट्रिम, स्प्लिट (कट) और टाइम्ड कैप्शन जोड़ें।',
        'सिनेमैटिक LUT फ़िल्टर, 9:16 Blur Fit, BGM म्यूजिक और स्टिकर लगाएं।',
        'लाइव ETA प्रोग्रेस के साथ MP4/WEBM लोकली एक्सपोर्ट करें।',
      ],
    },
  },
]

export function TutorialsModal({ open, onClose, lang = 'en', onSelectView }) {
  const [selectedId, setSelectedId] = useState('exam')
  if (!open) return null
  const active = GUIDES.find((g) => g.id === selectedId) || GUIDES[0]
  const l = lang === 'hi' ? 'hi' : 'en'

  return (
    <div className="tut-backdrop" role="dialog" aria-modal="true" aria-label="Step-by-step editing tutorials" onClick={onClose}>
      <div className="tut-modal" onClick={(e) => e.stopPropagation()}>
        <div className="tut-head">
          <div className="tut-head-title">
            <BookOpen size={17} />
            <strong>{l === 'hi' ? 'स्टेप-बाय-स्टेप एडिटिंग ट्यूटोरियल' : 'Step-by-Step Editing Tutorials'}</strong>
          </div>
          <button type="button" className="cmd-toast-close" onClick={onClose} aria-label="Close tutorials">
            <X size={16} />
          </button>
        </div>

        <div className="tut-body">
          <nav className="tut-list">
            {GUIDES.map((g) => {
              const Icon = g.icon
              return (
                <button
                  key={g.id}
                  type="button"
                  className={g.id === selectedId ? 'active' : ''}
                  onClick={() => setSelectedId(g.id)}
                >
                  <Icon size={14} />
                  <span>{g.title[l]}</span>
                </button>
              )
            })}
          </nav>

          <div className="tut-content">
            <h3>{active.title[l]}</h3>
            <ol className="tut-steps">
              {active.steps[l].map((step, idx) => (
                <li key={idx}>
                  <span className="tut-step-num">{idx + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <button
              type="button"
              className="btn-lime"
              onClick={() => {
                onSelectView?.(active.view)
                onClose?.()
              }}
            >
              {l === 'hi' ? 'यह टूल अभी खोलें' : 'Open This Tool'} <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
