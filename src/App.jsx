import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Sidebar } from './components/layout/Sidebar'
import { StudioHub } from './components/studio/StudioHub'
import { StudioFooter } from './components/layout/StudioFooter'
import { AdSlot } from './components/layout/AdSlot'
import { CommandBar } from './components/layout/CommandBar'
import { CompareCanvas } from './components/studio/CompareCanvas'
import { RightInspector } from './components/studio/RightInspector'
import { AIAssistantChat } from './components/studio/AIAssistantChat'
import { TutorialsModal } from './components/studio/TutorialsModal'
import { ErrorBoundary } from './components/layout/ErrorBoundary'
import { loadAdSenseScript } from './lib/adsense'
import { t } from './lib/i18n'

// Lazy-load secondary studio modules so initial landing bundle stays fast on mobile
const EnhanceView = lazy(() => import('./components/photo/EnhanceView').then((m) => ({ default: m.EnhanceView })))
const BeautyStudioView = lazy(() => import('./components/photo/BeautyStudioView').then((m) => ({ default: m.BeautyStudioView })))
const BackgroundView = lazy(() => import('./components/photo/BackgroundView').then((m) => ({ default: m.BackgroundView })))
const AvatarView = lazy(() => import('./components/photo/AvatarView').then((m) => ({ default: m.AvatarView })))
const CreatorToolsView = lazy(() => import('./components/creative/CreatorToolsView').then((m) => ({ default: m.CreatorToolsView })))
const DocScannerView = lazy(() => import('./components/creative/DocScannerView').then((m) => ({ default: m.DocScannerView })))
const AICreateView = lazy(() => import('./components/creative/AICreateView').then((m) => ({ default: m.AICreateView })))
const VideoView = lazy(() => import('./components/video/VideoView').then((m) => ({ default: m.VideoView })))
const ExamView = lazy(() => import('./components/photo/ExamView').then((m) => ({ default: m.ExamView })))
const ProToolkitView = lazy(() => import('./components/creative/ProToolkitView').then((m) => ({ default: m.ProToolkitView })))
const CreativeSuiteView = lazy(() => import('./components/creative/CreativeSuiteView').then((m) => ({ default: m.CreativeSuiteView })))
const BatchView = lazy(() => import('./components/photo/BatchView').then((m) => ({ default: m.BatchView })))
import { executeAICommand, fetchLiveAIStatus } from './lib/aiClient'
import { analyzeImageAI, computeSmartCropRect, createSampleSignatureFile } from './lib/aiVision'
import { convertHeicToJpegFile, isHeicFile } from './lib/heicConverter'
import { processStudioImage } from './lib/imageProcessor'
import { EXAM_PRESETS, PHOTO_STICKERS, PHOTO_TEXT_FONTS, extensionFor, formatBytes } from './lib/presets'
import './App.css'

function App() {
  const fileInputRef = useRef(null)
  const sourceUrlRef = useRef('')
  const resultUrlRef = useRef('')
  const logoUrlRef = useRef('')
  const logoImgRef = useRef(null)

  const [theme, setTheme] = useState(() => window.localStorage.getItem('rp-theme') || 'dark')
  const [lang, setLang] = useState(() => window.localStorage.getItem('rp-lang') || 'en')
  const [tutorialsOpen, setTutorialsOpen] = useState(false)
  const [activeView, setActiveView] = useState('hub')
  const [creatorTab, setCreatorTab] = useState('collage')
  const [lastRecipe, setLastRecipe] = useState(null)

  const openCreatorTool = (nextTab) => {
    setCreatorTab(nextTab)
    setActiveView('creator')
    setError('')
  }

  // Live Generative AI (Gemini backend) status
  const [aiStatus, setAiStatus] = useState({ live: false, provider: 'local', model: '' })
  const [aiBusy, setAiBusy] = useState(false)
  const [useVision, setUseVision] = useState(true)

  // Source image & AI analysis
  const [file, setFile] = useState(null)
  const [sourceUrl, setSourceUrl] = useState('')
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 })
  const [analysis, setAnalysis] = useState(null)
  const [analyzing, setAnalyzing] = useState(false)

  // Output image
  const [resultUrl, setResultUrl] = useState('')
  const [resultBytes, setResultBytes] = useState(0)
  const [resultDims, setResultDims] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Resize & crop state
  const [sizeMode, setSizeMode] = useState('pixels')
  const [width, setWidth] = useState('')
  const [height, setHeight] = useState('')
  const [locked, setLocked] = useState(true)
  const [percent, setPercent] = useState(100)
  const [cropRatio, setCropRatio] = useState(0)
  const [smartCrop, setSmartCrop] = useState(true)
  const [manualCrop, setManualCrop] = useState(null)
  const [rotation, setRotation] = useState(0)
  const [fineAngle, setFineAngle] = useState(0)
  const [flipH, setFlipH] = useState(false)
  const [flipV, setFlipV] = useState(false)

  // Enhance & filter state (all 20 Pro Lightroom-style Controls)
  const [exposure, setExposure] = useState(0)
  const [brightness, setBrightness] = useState(100)
  const [contrast, setContrast] = useState(100)
  const [highlights, setHighlights] = useState(0)
  const [shadows, setShadows] = useState(0)
  const [whites, setWhites] = useState(0)
  const [blacks, setBlacks] = useState(0)
  const [temperature, setTemperature] = useState(0)
  const [tint, setTint] = useState(0)
  const [saturation, setSaturation] = useState(100)
  const [vibrance, setVibrance] = useState(0)
  const [hueRotate, setHueRotate] = useState(0)
  const [clarity, setClarity] = useState(0)
  const [texture, setTexture] = useState(0)
  const [fade, setFade] = useState(0)
  const [opacity, setOpacity] = useState(100)
  const [vignette, setVignette] = useState(0)
  const [grain, setGrain] = useState(0)
  const [blur, setBlur] = useState(0)
  const [sharpen, setSharpen] = useState(0)
  const [denoise, setDenoise] = useState(0)
  const [beautify, setBeautify] = useState(0)
  const [skinRetouch, setSkinRetouch] = useState(0)
  const [teethWhiten, setTeethWhiten] = useState(0)
  const [redEye, setRedEye] = useState(0)
  const [faceBlur, setFaceBlur] = useState(0)
  const [faceLighting, setFaceLighting] = useState(0)
  const [shadowRemove, setShadowRemove] = useState(0)
  const [restore, setRestore] = useState(0)
  const [colorize, setColorize] = useState(0)
  const [autoWB, setAutoWB] = useState(0)
  const [grayscale, setGrayscale] = useState(false)
  const [sepia, setSepia] = useState(false)
  const [artEffect, setArtEffect] = useState('none')
  const [artIntensity, setArtIntensity] = useState(75)
  const [autoClearMode, setAutoClearMode] = useState('hd')
  const [autoClearReport, setAutoClearReport] = useState(null)
  const [signatureMode, setSignatureMode] = useState(false)
  const [upscaleFactor, setUpscaleFactor] = useState(1)

  // Photo text, watermark, logo, border & shadow overlay
  const [photoText, setPhotoText] = useState('')
  const [photoTextPos, setPhotoTextPos] = useState('bottom')
  const [photoTextColor, setPhotoTextColor] = useState('#ffffff')
  const [photoTextSize, setPhotoTextSize] = useState(36)
  const [photoTextFont, setPhotoTextFont] = useState(PHOTO_TEXT_FONTS[0].stack)
  const [photoTextBg, setPhotoTextBg] = useState(true)
  const [watermarkTiled, setWatermarkTiled] = useState(false)
  const [watermarkOpacity, setWatermarkOpacity] = useState(0.3)
  const [stickerId, setStickerId] = useState('none')
  const [stickerPos, setStickerPos] = useState('tr')
  const [stickerSize, setStickerSize] = useState(64)
  const [stickerOpacity, setStickerOpacity] = useState(1)
  const [logoUrl, setLogoUrl] = useState('')
  const [logoOpacity, setLogoOpacity] = useState(0.85)
  const [logoScale, setLogoScale] = useState(0.18)
  const [logoCorner, setLogoCorner] = useState('br')
  const [borderWidth, setBorderWidth] = useState(0)
  const [borderColor, setBorderColor] = useState('#ffffff')
  const [dropShadow, setDropShadow] = useState(0)
  const [copied, setCopied] = useState(false)
  const [undoStack, setUndoStack] = useState([])
  const [redoStack, setRedoStack] = useState([])
  const [savedPresets, setSavedPresets] = useState(() => {
    try {
      const raw = window.localStorage.getItem('rp-saved-presets')
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })

  // Export state
  const [format, setFormat] = useState('image/jpeg')
  const [avifSupported] = useState(() => {
    const c = document.createElement('canvas')
    return c.toDataURL('image/avif').startsWith('data:image/avif')
  })
  const [quality, setQuality] = useState(88)
  const [targetSize, setTargetSize] = useState(0)
  const [targetUnit, setTargetUnit] = useState('KB')

  // Background Lab state
  const [bgBackdrop, setBgBackdrop] = useState('white')
  const [bgTriggerCount, setBgTriggerCount] = useState(0)

  // Exam & Passport state
  const [selectedExamId, setSelectedExamId] = useState('ssc-photo')
  const [layout, setLayout] = useState('single')
  const [stampEnabled, setStampEnabled] = useState(false)
  const [stampName, setStampName] = useState('')
  const [stampDate, setStampDate] = useState('26-12-2026')

  // Persistence, history & PWA install prompt
  const [processedCount, setProcessedCount] = useState(() => Number(window.localStorage.getItem('rp-count') || 0))
  const [totalSavedBytes, setTotalSavedBytes] = useState(() => Number(window.localStorage.getItem('rp-saved') || 0))
  const [history, setHistory] = useState([])
  const [installPrompt, setInstallPrompt] = useState(null)
  const [appInstalled, setAppInstalled] = useState(() =>
    window.matchMedia?.('(display-mode: standalone)').matches || Boolean(window.navigator.standalone)
  )

  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault()
      setInstallPrompt(e)
    }
    const onInstalled = () => {
      setAppInstalled(true)
      setInstallPrompt(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const handleInstallApp = async () => {
    if (installPrompt) {
      installPrompt.prompt()
      await installPrompt.userChoice.catch(() => {})
      setInstallPrompt(null)
      return
    }
    setLastRecipe({
      ok: true,
      summary: 'Install on mobile: Chrome/Edge → Menu → "Install App" | iPhone Safari → Share → "Add to Home Screen".',
      actions: [{ label: 'Install Mobile App', kind: 'ai' }],
    })
  }

  useEffect(() => {
    fetchLiveAIStatus().then(setAiStatus)
    loadAdSenseScript()
  }, [])

  useEffect(() => { window.localStorage.setItem('rp-theme', theme) }, [theme])
  useEffect(() => { window.localStorage.setItem('rp-lang', lang) }, [lang])
  useEffect(() => {
    try {
      window.localStorage.setItem('rp-saved-presets', JSON.stringify(savedPresets))
    } catch {
      // Ignore quota errors
    }
  }, [savedPresets])
  useEffect(() => { window.localStorage.setItem('rp-count', String(processedCount)) }, [processedCount])
  useEffect(() => { window.localStorage.setItem('rp-saved', String(totalSavedBytes)) }, [totalSavedBytes])

  const historyUrlsRef = useRef([])
  useEffect(() => {
    historyUrlsRef.current = history.map((h) => h.url)
  }, [history])

  useEffect(() => () => {
    if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current)
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current)
    if (logoUrlRef.current) URL.revokeObjectURL(logoUrlRef.current)
    historyUrlsRef.current.forEach((u) => { if (u) URL.revokeObjectURL(u) })
  }, [])

  const handleUploadLogo = useCallback(async (nextFile) => {
    if (!nextFile) return
    try {
      const ready = isHeicFile(nextFile) ? await convertHeicToJpegFile(nextFile) : nextFile
      const url = URL.createObjectURL(ready)
      const img = new Image()
      await new Promise((resolve, reject) => {
        img.onload = resolve
        img.onerror = () => reject(new Error('Could not decode logo image.'))
        img.src = url
      })
      if (logoUrlRef.current) URL.revokeObjectURL(logoUrlRef.current)
      logoUrlRef.current = url
      logoImgRef.current = img
      setLogoUrl(url)
      setError('')
    } catch (err) {
      setError(err?.message || 'Could not load logo image.')
    }
  }, [])

  const handleClearLogo = useCallback(() => {
    if (logoUrlRef.current) {
      URL.revokeObjectURL(logoUrlRef.current)
      logoUrlRef.current = ''
    }
    logoImgRef.current = null
    setLogoUrl('')
  }, [])

  const cssFilter = useMemo(
    () => `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) hue-rotate(${hueRotate}deg) blur(${blur}px) grayscale(${grayscale ? 100 : 0}%) sepia(${sepia ? 100 : 0}%)`,
    [brightness, contrast, saturation, hueRotate, blur, grayscale, sepia]
  )

  const clearResult = useCallback(() => {
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current)
      resultUrlRef.current = ''
    }
    setResultUrl('')
    setResultBytes(0)
    setResultDims(null)
  }, [])

  const loadFile = useCallback(async (nextFile) => {
    if (!nextFile) return
    const isImageMime = nextFile.type && nextFile.type.startsWith('image/')
    const isImageExt = /\.(jpe?g|png|webp|avif|gif|bmp|heic|heif)$/i.test(nextFile.name || '')
    const isHeic = /\.heic$|\.heif$/i.test(nextFile.name || '') || /image\/hei[cf]/i.test(nextFile.type || '')
    if (!isImageMime && !isImageExt) {
      setError('Please pick a valid photo (JPG, PNG, WEBP, AVIF, GIF, BMP).')
      return
    }
    if (nextFile.size > 30 * 1024 * 1024) {
      setError('Image must be smaller than 30 MB.')
      return
    }
    setError('')

    const finalize = async (url, natW, natH, fileForState) => {
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current)
      sourceUrlRef.current = url
      clearResult()
      setAutoClearReport(null)
      setFile(fileForState)
      setSourceUrl(url)
      setDimensions({ width: natW, height: natH })
      setWidth(String(natW))
      setHeight(String(natH))
      setManualCrop(null)
      setUpscaleFactor(1)
      setSignatureMode(false)
      setLayout('single')

      setAnalysis(null)
      setAnalyzing(true)
      setActiveView((prev) => (prev === 'hub' ? 'studio' : prev))
      try {
        const ai = await analyzeImageAI(url, natW, natH)
        setAnalysis(ai)
      } catch {
        setAnalysis(null)
      } finally {
        setAnalyzing(false)
      }
    }

    // Attempt 1: Native <img> decode
    const url = URL.createObjectURL(nextFile)
    const imgLoaded = await new Promise((resolve) => {
      const img = new Image()
      img.onload = () => resolve({ ok: true, w: img.naturalWidth, h: img.naturalHeight })
      img.onerror = () => resolve({ ok: false })
      img.src = url
    })
    if (imgLoaded.ok) {
      await finalize(url, imgLoaded.w, imgLoaded.h, nextFile)
      return
    }
    URL.revokeObjectURL(url)

    // Attempt 2: createImageBitmap fallback (rescues some Android/WebP/EXIF files)
    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(nextFile)
        const c = document.createElement('canvas')
        c.width = bitmap.width
        c.height = bitmap.height
        c.getContext('2d').drawImage(bitmap, 0, 0)
        const w = bitmap.width
        const h = bitmap.height
        bitmap.close()
        const blob = await new Promise((resolve) => c.toBlob(resolve, 'image/png'))
        if (blob) {
          const safeUrl = URL.createObjectURL(blob)
          const safeFile = new File([blob], `${(nextFile.name || 'photo').replace(/\.[^.]+$/, '')}.png`, { type: 'image/png' })
          await finalize(safeUrl, w, h, safeFile)
          return
        }
      } catch {
        // Fall through to clear error message
      }
    }

    // Attempt 3: Resilient multi-layer HEIC/HEIF conversion (magic bytes -> heic-to -> heic2any -> PNG!)
    if (isHeic || isHeicFile(nextFile)) {
      setLastRecipe({
        ok: true,
        summary: `Converting iPhone HEIC photo "${nextFile.name}" locally…`,
        actions: [{ label: 'HEIC Decoder', kind: 'ai' }],
      })
      try {
        const convertedFile = await convertHeicToJpegFile(nextFile)
        const convUrl = URL.createObjectURL(convertedFile)
        const dims = await new Promise((resolve) => {
          const img = new Image()
          img.onload = () => resolve({ ok: true, w: img.naturalWidth, h: img.naturalHeight })
          img.onerror = () => resolve({ ok: false })
          img.src = convUrl
        })
        if (dims.ok) {
          await finalize(convUrl, dims.w, dims.h, convertedFile)
          setLastRecipe({
            ok: true,
            summary: `Converted "${nextFile.name}" (${dims.w}×${dims.h}) locally!`,
            actions: [{ label: 'HEIC → Ready', kind: 'preset' }],
          })
          return
        }
        URL.revokeObjectURL(convUrl)
      } catch (convErr) {
        setError(convErr?.message || `Could not convert HEIC "${nextFile.name}".`)
        return
      }
    }

    // Attempt 4: Helpful actionable error message
    setError(`Could not decode "${nextFile.name}" (${nextFile.type || 'unknown format'}). Please try a JPG, PNG, or WEBP photo.`)
  }, [clearResult])

  // Global clipboard paste (Ctrl+V / Cmd+V)
  useEffect(() => {
    const onPaste = (event) => {
      const items = event.clipboardData?.items
      if (!items) return
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const pasted = item.getAsFile()
          if (pasted) {
            loadFile(pasted)
            setLastRecipe({ ok: true, summary: 'Image pasted from clipboard.', actions: [{ label: 'Clipboard Import', kind: 'nav' }] })
          }
          break
        }
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [loadFile])

  const loadDemo = async (kind) => {
    try {
      if (kind === 'signature') {
        const sigFile = await createSampleSignatureFile()
        loadFile(sigFile)
        setSignatureMode(true)
        setSelectedExamId('signature')
        setWidth('300')
        setHeight('100')
        setTargetSize(18)
        setTargetUnit('KB')
        setLastRecipe({ ok: true, summary: 'Loaded sample signature with Ink Cleaner active.', actions: [{ label: 'Demo Signature', kind: 'ai' }] })
        return
      }
      const path = kind === 'portrait' ? '/demo-portrait.jpg' : '/demo-landscape.jpg'
      const res = await fetch(path)
      const blob = await res.blob()
      const demoFile = new File([blob], `demo-${kind}.jpg`, { type: 'image/jpeg' })
      loadFile(demoFile)
      setLastRecipe({
        ok: true,
        summary: `Loaded photorealistic ${kind} demo — try "Crop", "AI Focus", "SSC photo under 50kb", or BG Lab!`,
        actions: [{ label: `Demo ${kind}`, kind: 'preset' }],
      })
    } catch {
      setError('Could not load demo photo.')
    }
  }

  const updateWidth = (value) => {
    setWidth(value)
    if (locked && dimensions.width && value) {
      setHeight(String(Math.max(1, Math.round((Number(value) * dimensions.height) / dimensions.width))))
    }
  }

  const updateHeight = (value) => {
    setHeight(value)
    if (locked && dimensions.height && value) {
      setWidth(String(Math.max(1, Math.round((Number(value) * dimensions.width) / dimensions.height))))
    }
  }

  const getEditSnapshot = useCallback(() => ({
    exposure, brightness, contrast, highlights, shadows, whites, blacks,
    temperature, tint, saturation, vibrance, hueRotate, clarity, texture, fade, opacity,
    vignette, grain, blur, sharpen, denoise,
    beautify, skinRetouch, teethWhiten, redEye, faceBlur, faceLighting, shadowRemove,
    restore, colorize, autoWB, grayscale, sepia, artEffect, artIntensity, rotation, fineAngle, flipH, flipV,
    borderWidth, borderColor, dropShadow, watermarkTiled,
  }), [
    exposure, brightness, contrast, highlights, shadows, whites, blacks,
    temperature, tint, saturation, vibrance, hueRotate, clarity, texture, fade, opacity,
    vignette, grain, blur, sharpen, denoise,
    beautify, skinRetouch, teethWhiten, redEye, faceBlur, faceLighting, shadowRemove,
    restore, colorize, autoWB, grayscale, sepia, artEffect, artIntensity, rotation, fineAngle, flipH, flipV,
    borderWidth, borderColor, dropShadow, watermarkTiled,
  ])

  const applySnapshot = useCallback((snap) => {
    if (!snap) return
    setExposure(snap.exposure ?? 0)
    setBrightness(snap.brightness ?? 100)
    setContrast(snap.contrast ?? 100)
    setHighlights(snap.highlights ?? 0)
    setShadows(snap.shadows ?? 0)
    setWhites(snap.whites ?? 0)
    setBlacks(snap.blacks ?? 0)
    setTemperature(snap.temperature ?? 0)
    setTint(snap.tint ?? 0)
    setSaturation(snap.saturation ?? 100)
    setVibrance(snap.vibrance ?? 0)
    setHueRotate(snap.hueRotate ?? 0)
    setClarity(snap.clarity ?? 0)
    setTexture(snap.texture ?? 0)
    setFade(snap.fade ?? 0)
    setOpacity(snap.opacity ?? 100)
    setVignette(snap.vignette ?? 0)
    setGrain(snap.grain ?? 0)
    setBlur(snap.blur ?? 0)
    setSharpen(snap.sharpen ?? 0)
    setDenoise(snap.denoise ?? 0)
    setBeautify(snap.beautify ?? 0)
    setSkinRetouch(snap.skinRetouch ?? 0)
    setTeethWhiten(snap.teethWhiten ?? 0)
    setRedEye(snap.redEye ?? 0)
    setFaceBlur(snap.faceBlur ?? 0)
    setFaceLighting(snap.faceLighting ?? 0)
    setShadowRemove(snap.shadowRemove ?? 0)
    setRestore(snap.restore ?? 0)
    setColorize(snap.colorize ?? 0)
    setAutoWB(snap.autoWB ?? 0)
    setGrayscale(Boolean(snap.grayscale))
    setSepia(Boolean(snap.sepia))
    setArtEffect(snap.artEffect || 'none')
    setArtIntensity(snap.artIntensity ?? 75)
    setRotation(snap.rotation ?? 0)
    setFineAngle(snap.fineAngle ?? 0)
    setFlipH(Boolean(snap.flipH))
    setFlipV(Boolean(snap.flipV))
    setBorderWidth(snap.borderWidth ?? 0)
    setBorderColor(snap.borderColor || '#ffffff')
    setDropShadow(snap.dropShadow ?? 0)
    setWatermarkTiled(Boolean(snap.watermarkTiled))
  }, [])

  const pushUndo = useCallback(() => {
    const snap = getEditSnapshot()
    setUndoStack((prev) => [...prev.slice(-19), snap])
    setRedoStack([])
  }, [getEditSnapshot])

  const resetFilters = () => {
    pushUndo()
    setExposure(0)
    setBrightness(100)
    setContrast(100)
    setHighlights(0)
    setShadows(0)
    setWhites(0)
    setBlacks(0)
    setTemperature(0)
    setTint(0)
    setSaturation(100)
    setVibrance(0)
    setHueRotate(0)
    setClarity(0)
    setTexture(0)
    setFade(0)
    setOpacity(100)
    setVignette(0)
    setGrain(0)
    setBlur(0)
    setSharpen(0)
    setDenoise(0)
    setBeautify(0)
    setSkinRetouch(0)
    setTeethWhiten(0)
    setRedEye(0)
    setFaceBlur(0)
    setFaceLighting(0)
    setShadowRemove(0)
    setRestore(0)
    setColorize(0)
    setAutoWB(0)
    setGrayscale(false)
    setSepia(false)
    setArtEffect('none')
    setArtIntensity(75)
    setRotation(0)
    setFineAngle(0)
    setFlipH(false)
    setFlipV(false)
    setBorderWidth(0)
    setDropShadow(0)
    setSignatureMode(false)
    setUpscaleFactor(1)
  }

  const undoLastPhotoEdit = useCallback(() => {
    setUndoStack((prev) => {
      if (!prev.length) return prev
      const last = prev[prev.length - 1]
      setRedoStack((r) => [...r.slice(-19), getEditSnapshot()])
      applySnapshot(last)
      return prev.slice(0, -1)
    })
  }, [applySnapshot, getEditSnapshot])

  const redoPhotoEdit = useCallback(() => {
    setRedoStack((prev) => {
      if (!prev.length) return prev
      const next = prev[prev.length - 1]
      setUndoStack((u) => [...u.slice(-19), getEditSnapshot()])
      applySnapshot(next)
      return prev.slice(0, -1)
    })
  }, [applySnapshot, getEditSnapshot])

  // Keyboard Undo / Redo (Ctrl+Z / Ctrl+Shift+Z / Cmd+Z)
  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target?.tagName || '').toLowerCase()
      if (tag === 'input' || tag === 'textarea') return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (activeView !== 'studio') return
        e.preventDefault()
        if (e.shiftKey) redoPhotoEdit()
        else undoLastPhotoEdit()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeView, redoPhotoEdit, undoLastPhotoEdit])

  const handleSavePreset = (name) => {
    const entry = {
      id: `p-${Date.now()}`,
      name,
      snap: getEditSnapshot(),
    }
    setSavedPresets((prev) => [entry, ...prev].slice(0, 20))
    setLastRecipe({ ok: true, summary: `Saved custom preset "${name}".`, actions: [{ label: 'Preset Saved', kind: 'preset' }] })
  }

  const handleApplySavedPreset = (preset) => {
    pushUndo()
    applySnapshot(preset.snap)
    setLastRecipe({ ok: true, summary: `Applied preset "${preset.name}".`, actions: [{ label: preset.name, kind: 'preset' }] })
  }

  const handleDeleteSavedPreset = (id) => {
    setSavedPresets((prev) => prev.filter((p) => p.id !== id))
  }

  const handleClearSession = useCallback(() => {
    if (sourceUrlRef.current) { URL.revokeObjectURL(sourceUrlRef.current); sourceUrlRef.current = '' }
    if (resultUrlRef.current) { URL.revokeObjectURL(resultUrlRef.current); resultUrlRef.current = '' }
    if (logoUrlRef.current) { URL.revokeObjectURL(logoUrlRef.current); logoUrlRef.current = '' }
    logoImgRef.current = null
    history.forEach((h) => { if (h.url) URL.revokeObjectURL(h.url) })
    setFile(null)
    setSourceUrl('')
    setResultUrl('')
    setResultBytes(0)
    setResultDims(null)
    setLogoUrl('')
    setDimensions({ width: 0, height: 0 })
    setAnalysis(null)
    setHistory([])
    setUndoStack([])
    setRedoStack([])
    setError('')
    setLastRecipe({ ok: true, summary: t(lang).autoCleanDone, actions: [{ label: 'Privacy Clean', kind: 'ai' }] })
  }, [history, lang])

  const handleCopyImage = async () => {
    if (!resultUrl) return
    try {
      const resp = await fetch(resultUrl)
      const blob = await resp.blob()
      const pngBlob = blob.type === 'image/png' ? blob : await new Promise((resolve) => {
        const img = new Image()
        img.onload = () => {
          const c = document.createElement('canvas')
          c.width = img.naturalWidth
          c.height = img.naturalHeight
          c.getContext('2d').drawImage(img, 0, 0)
          c.toBlob(resolve, 'image/png')
        }
        img.src = resultUrl
      })
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })])
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Clipboard copy is not supported in this browser — use Save instead.')
    }
  }

  const applyAutoEnhance = useCallback(() => {
    pushUndo()
    if (analysis?.autoEnhance) {
      setBrightness(analysis.autoEnhance.brightness)
      setContrast(analysis.autoEnhance.contrast)
      setSaturation(analysis.autoEnhance.saturation)
      setSharpen(analysis.autoEnhance.sharpen)
      setDenoise(analysis.autoEnhance.denoise)
      setAutoWB(55)
    } else {
      setBrightness(106)
      setContrast(112)
      setSaturation(108)
      setSharpen(45)
      setDenoise(14)
      setAutoWB(55)
    }
    setSignatureMode(false)
    setLastRecipe({
      ok: true,
      summary: 'AI Auto-Enhance tuned exposure, contrast, saturation & sharpness.',
      actions: [{ label: 'AI Auto-Enhance', kind: 'ai' }],
    })
  }, [analysis, pushUndo])

  const handleAutoClearAI = async (modeOverride) => {
    if (!file || busy) return
    const chosenMode = typeof modeOverride === 'string' ? modeOverride : autoClearMode
    setAutoClearMode(chosenMode)
    pushUndo()
    setSignatureMode(false)
    const res = await runExport({
      view: 'studio',
      autoClearMode: chosenMode,
      filter: 'none',
    })
    if (res?.autoClearReport) {
      setAutoClearReport(res.autoClearReport)
      const { before, after } = res.autoClearReport
      setLastRecipe({
        ok: true,
        summary: `AI ${chosenMode.toUpperCase()} Clear complete! Quality ${before.quality}→${after.quality}/100 · Sharpness ${before.sharpness}→${after.sharpness} · Drag Compare slider!`,
        actions: [{ label: `Auto Clear: ${chosenMode.toUpperCase()}`, kind: 'ai' }],
      })
    }
  }

  const applySocialPreset = (preset) => {
    setSizeMode('pixels')
    setWidth(String(preset.width))
    setHeight(String(preset.height))
    setCropRatio(preset.ratio)
    setManualCrop(null)
    setSmartCrop(true)
    setLocked(false)
    setLayout('single')
    clearResult()
  }

  const selectExamPreset = (preset) => {
    setSelectedExamId(preset.id)
    setSizeMode('pixels')
    setWidth(String(preset.width))
    setHeight(String(preset.height))
    setLocked(false)
    setFormat(preset.format)
    setLayout(preset.layout || 'single')
    setTargetSize(preset.targetKB || 0)
    setTargetUnit('KB')
    setSignatureMode(Boolean(preset.signatureMode))
    setStampEnabled(Boolean(preset.stampDefault))
    setManualCrop(null)
    setSmartCrop(preset.guide === 'face')
    clearResult()
  }

  const runExport = async (override = {}) => {
    if (!file || !sourceUrl) return
    setBusy(true)
    setError('')
    try {
      const effectiveView = override.view || activeView
      const effectiveScale = effectiveView === 'enhance' ? (override.upscaleFactor ?? upscaleFactor) : 1
      const effManualCrop = override.manualCrop !== undefined ? override.manualCrop : manualCrop

      let baseW
      let baseH
      if (effectiveView === 'enhance') {
        const srcW = effManualCrop ? effManualCrop.w * dimensions.width : dimensions.width
        const srcH = effManualCrop ? effManualCrop.h * dimensions.height : dimensions.height
        baseW = Math.max(1, Math.round(srcW * effectiveScale))
        baseH = Math.max(1, Math.round(srcH * effectiveScale))
      } else if (override.width || override.height) {
        baseW = Math.max(1, Math.round(Number(override.width ?? width) || dimensions.width))
        baseH = Math.max(1, Math.round(Number(override.height ?? height) || dimensions.height))
      } else {
        baseW = Math.max(1, Math.round(sizeMode === 'percent' ? (dimensions.width * percent) / 100 : Number(width) || dimensions.width))
        baseH = Math.max(1, Math.round(sizeMode === 'percent' ? (dimensions.height * percent) / 100 : Number(height) || dimensions.height))
      }

      const effectiveRatio = override.cropRatio !== undefined
        ? override.cropRatio
        : (effectiveView === 'exam' && layout === 'single' ? baseW / Math.max(1, baseH) : cropRatio)
      const effectiveSmart = override.smartCrop ?? smartCrop

      // Manual drag-to-crop ALWAYS wins over automatic Smart Crop when present!
      const cropRect = effManualCrop || (effectiveSmart && effectiveRatio
        ? computeSmartCropRect(dimensions.width, dimensions.height, effectiveRatio, analysis?.focusPoint)
        : null)

      const effectiveFormat = override.format || format
      const effTarget = override.targetSize !== undefined ? override.targetSize : targetSize
      const effUnit = override.targetUnit || targetUnit
      const targetBytes = effTarget > 0 ? effTarget * (effUnit === 'MB' ? 1024 * 1024 : 1024) : 0

      const res = await processStudioImage({
        file,
        sourceUrl,
        width: baseW,
        height: baseH,
        mime: effectiveFormat,
        quality: (override.quality ?? quality) / 100,
        targetBytes,
        rotation: override.rotation ?? rotation,
        fineAngle: override.fineAngle ?? fineAngle,
        flipH: override.flipH ?? flipH,
        flipV: override.flipV ?? flipV,
        cropRect,
        cropRatio: cropRect ? 0 : effectiveRatio,
        filter: override.filter || cssFilter,
        artEffect: override.artEffect ?? artEffect,
        artIntensity: override.artIntensity ?? artIntensity,
        autoClearMode: override.autoClearMode ?? '',
        exposure: override.exposure ?? exposure,
        highlights: override.highlights ?? highlights,
        shadows: override.shadows ?? shadows,
        whites: override.whites ?? whites,
        blacks: override.blacks ?? blacks,
        temperature: override.temperature ?? temperature,
        tint: override.tint ?? tint,
        vibrance: override.vibrance ?? vibrance,
        clarity: override.clarity ?? clarity,
        texture: override.texture ?? texture,
        fade: override.fade ?? fade,
        opacity: override.opacity ?? opacity,
        vignette: override.vignette ?? vignette,
        grain: override.grain ?? grain,
        sharpen: override.sharpen ?? sharpen,
        denoise: override.denoise ?? denoise,
        beautify: override.beautify ?? beautify,
        skinRetouch: override.skinRetouch ?? skinRetouch,
        teethWhiten: override.teethWhiten ?? teethWhiten,
        redEye: override.redEye ?? redEye,
        faceBlur: override.faceBlur ?? faceBlur,
        faceLighting: override.faceLighting ?? faceLighting,
        shadowRemove: override.shadowRemove ?? shadowRemove,
        focusPoint: analysis?.focusPoint,
        restore: override.restore ?? restore,
        colorize: override.colorize ?? colorize,
        autoWB: override.autoWB ?? autoWB,
        signatureMode: override.signatureMode ?? signatureMode,
        photoText: effectiveView === 'studio' ? photoText : '',
        photoTextPos,
        photoTextColor,
        photoTextSize,
        photoTextFont,
        photoTextBg,
        watermarkTiled: effectiveView === 'studio' ? watermarkTiled : false,
        watermarkOpacity,
        sticker: effectiveView === 'studio' ? PHOTO_STICKERS.find((s) => s.id === stickerId && s.id !== 'none') || null : null,
        stickerPos,
        stickerSize,
        stickerOpacity,
        logoImg: effectiveView === 'studio' ? logoImgRef.current : null,
        logoOpacity,
        logoScale,
        logoCorner,
        borderWidth: effectiveView === 'studio' ? borderWidth : 0,
        borderColor,
        dropShadow: effectiveView === 'studio' ? dropShadow : 0,
        stampEnabled: effectiveView === 'exam' ? (override.stampEnabled ?? stampEnabled) : false,
        stampName: override.stampName ?? stampName,
        stampDate: override.stampDate ?? stampDate,
        layout: effectiveView === 'exam' ? layout : 'single',
      })

      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current)
      const url = URL.createObjectURL(res.blob)
      resultUrlRef.current = url
      setResultUrl(url)
      setResultBytes(res.blob.size)
      setResultDims({ width: res.width, height: res.height })

      const saved = Math.max(0, file.size - res.blob.size)
      setProcessedCount((c) => c + 1)
      setTotalSavedBytes((s) => s + saved)

      const ext = extensionFor(effectiveFormat)
      const filename = `${file.name.replace(/\.[^.]+$/, '')}-${res.width}x${res.height}.${ext}`
      setHistory((prev) => [
        { id: `${Date.now()}`, url, filename, dims: `${res.width}×${res.height}`, size: formatBytes(res.blob.size), ext },
        ...prev,
      ].slice(0, 6))
      return res
    } catch (err) {
      setError(err.message || 'Processing failed.')
      return null
    } finally {
      setBusy(false)
    }
  }

  const handleApplyManualCrop = (box) => {
    setManualCrop(box)
    const croppedW = Math.max(1, Math.round(box.w * dimensions.width))
    const croppedH = Math.max(1, Math.round(box.h * dimensions.height))
    setSizeMode('pixels')
    setWidth(String(croppedW))
    setHeight(String(croppedH))
    setLastRecipe({
      ok: true,
      summary: `Manual crop applied (${croppedW} × ${croppedH} px).`,
      actions: [{ label: 'Manual Crop', kind: 'size' }],
    })
    runExport({
      view: activeView,
      manualCrop: box,
      width: croppedW,
      height: croppedH,
    })
  }

  const downloadOutput = () => {
    if (!resultUrl) return
    const ext = extensionFor(format)
    const link = document.createElement('a')
    link.href = resultUrl
    link.download = `${file?.name.replace(/\.[^.]+$/, '') || 'resizephoto'}-${resultDims ? `${resultDims.width}x${resultDims.height}` : 'out'}.${ext}`
    link.click()
  }

  const handleRunCommand = async (prompt) => {
    if (aiBusy) return
    setAiBusy(true)
    try {
      const parsed = await executeAICommand({
        prompt,
        dimensions: dimensions.width ? dimensions : { width: 1080, height: 1080 },
        activeView,
        sourceUrl,
        useVision,
        liveEnabled: aiStatus.live,
      })
      if (!parsed) return
      setLastRecipe(parsed)
      if (!parsed.ok) return parsed

      pushUndo()
      const { patch } = parsed
      if (patch.examPresetId) {
        const preset = EXAM_PRESETS.find((p) => p.id === patch.examPresetId)
        if (preset) selectExamPreset(preset)
      }
      if (patch.width) {
        setSizeMode('pixels')
        setWidth(String(patch.width))
      }
      if (patch.height) setHeight(String(patch.height))
      if (patch.locked !== undefined) setLocked(patch.locked)
      if (patch.cropRatio !== undefined) {
        setCropRatio(patch.cropRatio)
        setManualCrop(null)
      }
      if (patch.smartCrop !== undefined) setSmartCrop(patch.smartCrop)
      if (patch.format) setFormat(patch.format)
      if (patch.quality !== undefined) setQuality(patch.quality)
      if (patch.targetSize !== undefined) setTargetSize(patch.targetSize)
      if (patch.targetUnit) setTargetUnit(patch.targetUnit)
      if (patch.brightness !== undefined) setBrightness(patch.brightness)
      if (patch.contrast !== undefined) setContrast(patch.contrast)
      if (patch.saturation !== undefined) setSaturation(patch.saturation)
      if (patch.hueRotate !== undefined) setHueRotate(patch.hueRotate)
      if (patch.vignette !== undefined) setVignette(patch.vignette)
      if (patch.grain !== undefined) setGrain(patch.grain)
      if (patch.blur !== undefined) setBlur(patch.blur)
      if (patch.sharpen !== undefined) setSharpen(patch.sharpen)
      if (patch.denoise !== undefined) setDenoise(patch.denoise)
      if (patch.beautify !== undefined) setBeautify(patch.beautify)
      if (patch.skinRetouch !== undefined) setSkinRetouch(patch.skinRetouch)
      if (patch.faceLighting !== undefined) setFaceLighting(patch.faceLighting)
      if (patch.shadowRemove !== undefined) setShadowRemove(patch.shadowRemove)
      if (patch.colorize !== undefined) setColorize(patch.colorize)
      if (patch.grayscale !== undefined) setGrayscale(patch.grayscale)
      if (patch.sepia !== undefined) setSepia(patch.sepia)
      if (patch.signatureMode !== undefined) setSignatureMode(patch.signatureMode)
      if (patch.stampEnabled !== undefined) setStampEnabled(patch.stampEnabled)
      if (patch.stampName) setStampName(patch.stampName)
      if (patch.stampDate) setStampDate(patch.stampDate)
      if (patch.rotateDelta) setRotation((r) => (r + patch.rotateDelta + 360) % 360)
      if (patch.toggleFlipH) setFlipH((v) => !v)
      if (patch.layout) setLayout(patch.layout)
      if (parsed.upscaleFactor > 1) setUpscaleFactor(parsed.upscaleFactor)
      if (parsed.runAutoEnhance) applyAutoEnhance()
      if (parsed.bgBackdrop) setBgBackdrop(parsed.bgBackdrop)
      if (parsed.targetView) setActiveView(parsed.targetView)

      if (parsed.runBgRemoval && file) {
        setBgTriggerCount((n) => n + 1)
      } else if (parsed.autoRun && file && parsed.targetView !== 'batch' && parsed.targetView !== 'video') {
        const nextB = patch.brightness ?? brightness
        const nextC = patch.contrast ?? contrast
        const nextS = patch.saturation ?? saturation
        const nextH = patch.hueRotate ?? hueRotate
        const nextBl = patch.blur ?? blur
        const nextG = patch.grayscale ?? grayscale
        const nextSep = patch.sepia ?? sepia
        const nextFilter = `brightness(${nextB}%) contrast(${nextC}%) saturate(${nextS}%) hue-rotate(${nextH}deg) blur(${nextBl}px) grayscale(${nextG ? 100 : 0}%) sepia(${nextSep ? 100 : 0}%)`
        window.setTimeout(() => {
          runExport({
            view: parsed.targetView || activeView,
            width: patch.width,
            height: patch.height,
            format: patch.format,
            quality: patch.quality,
            targetSize: patch.targetSize,
            targetUnit: patch.targetUnit,
            cropRatio: patch.cropRatio,
            smartCrop: patch.smartCrop,
            vignette: patch.vignette,
            grain: patch.grain,
            sharpen: patch.sharpen,
            denoise: patch.denoise,
            beautify: patch.beautify,
            skinRetouch: patch.skinRetouch,
            faceLighting: patch.faceLighting,
            shadowRemove: patch.shadowRemove,
            colorize: patch.colorize,
            signatureMode: patch.signatureMode,
            stampEnabled: patch.stampEnabled,
            stampName: patch.stampName,
            stampDate: patch.stampDate,
            filter: nextFilter,
            upscaleFactor: parsed.upscaleFactor > 1 ? parsed.upscaleFactor : undefined,
          })
        }, 60)
      }
      return parsed
    } finally {
      setAiBusy(false)
    }
  }

  const handleSuggestion = (s) => {
    if (s.action === 'enhance') {
      applyAutoEnhance()
      setActiveView('enhance')
    } else if (s.action === 'compress') {
      setFormat('image/webp')
      setTargetSize(120)
      setTargetUnit('KB')
      runExport({ format: 'image/webp', targetSize: 120, targetUnit: 'KB' })
    } else if (s.action === 'exam') {
      const ssc = EXAM_PRESETS.find((p) => p.id === 'ssc-photo')
      if (ssc) selectExamPreset(ssc)
      setActiveView('exam')
    }
  }

  return (
    <div className={`studio-app ${theme === 'light' ? 'theme-light' : ''}`}>
      <Sidebar
        activeView={activeView}
        onSelectView={(v) => {
          setActiveView(v)
          setError('')
        }}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
        onOpenTutorials={() => setTutorialsOpen(true)}
        onClearSession={handleClearSession}
        processedCount={processedCount}
        totalSavedBytes={totalSavedBytes}
        formatBytes={formatBytes}
      />

      <input
        ref={fileInputRef}
        type="file"
        hidden
        accept="image/*"
        onChange={(e) => {
          loadFile(e.target.files?.[0])
          e.currentTarget.value = ''
        }}
      />

      <main className="studio-main">
        <header className="studio-top">
          <CommandBar
            onRunCommand={handleRunCommand}
            lastRecipe={lastRecipe}
            onClearRecipe={() => setLastRecipe(null)}
            aiStatus={aiStatus}
            aiBusy={aiBusy}
            useVision={useVision}
            onToggleVision={() => setUseVision((v) => !v)}
            hasFile={Boolean(file)}
          />
        </header>

        <section className="studio-workspace">
          <ErrorBoundary onRecover={() => setActiveView('hub')}>
            <Suspense fallback={<div className="view-loading-glass"><div className="neural-ring" /><span>Loading studio module…</span></div>}>
              {activeView === 'hub' && (
            <StudioHub
              onSelectView={(v) => {
                setActiveView(v)
                setError('')
              }}
              onOpenCreatorTool={openCreatorTool}
              onOpenPicker={() => fileInputRef.current?.click()}
              onLoadDemo={loadDemo}
              onLoadFile={loadFile}
              processedCount={processedCount}
              totalSavedBytes={totalSavedBytes}
              formatBytes={formatBytes}
              onInstallApp={handleInstallApp}
              appInstalled={appInstalled}
            />
          )}

          {activeView === 'studio' && (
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
                  cropRatio={cropRatio}
                  smartCrop={smartCrop}
                  manualCrop={manualCrop}
                  onManualCropChange={(box) => {
                    setManualCrop(box)
                    if (!box) clearResult()
                  }}
                  onApplyManualCrop={handleApplyManualCrop}
                  rotation={rotation}
                  fineAngle={fineAngle}
                  exposure={exposure}
                  temperature={temperature}
                  tint={tint}
                  fade={fade}
                  opacity={opacity}
                  vignette={vignette}
                  grain={grain}
                  artEffect={artEffect}
                  artIntensity={artIntensity}
                  photoText={photoText}
                  photoTextPos={photoTextPos}
                  photoTextColor={photoTextColor}
                  photoTextFont={photoTextFont}
                  photoTextBg={photoTextBg}
                  watermarkTiled={watermarkTiled}
                  watermarkOpacity={watermarkOpacity}
                  sticker={PHOTO_STICKERS.find((s) => s.id === stickerId && s.id !== 'none') || null}
                  stickerPos={stickerPos}
                  stickerSize={stickerSize}
                  stickerOpacity={stickerOpacity}
                  logoUrl={logoUrl}
                  logoOpacity={logoOpacity}
                  logoScale={logoScale}
                  logoCorner={logoCorner}
                  borderWidth={borderWidth}
                  borderColor={borderColor}
                  dropShadow={dropShadow}
                  flipH={flipH}
                  flipV={flipV}
                  stampEnabled={false}
                  stampName=""
                  stampDate=""
                  onLoadFile={loadFile}
                  onLoadDemo={loadDemo}
                  onOpenPicker={() => fileInputRef.current?.click()}
                  onFocusChange={(pt) => setAnalysis((prev) => (prev ? { ...prev, focusPoint: pt } : prev))}
                  signatureMode={signatureMode}
                />
              </div>
              <RightInspector
                file={file}
                analysis={analysis}
                lang={lang}
                onApplySuggestion={handleSuggestion}
                onAutoEnhance={applyAutoEnhance}
                onAutoClearAI={handleAutoClearAI}
                autoClearMode={autoClearMode}
                setAutoClearMode={setAutoClearMode}
                autoClearReport={autoClearReport}
                onResetAll={resetFilters}
                canUndo={undoStack.length > 0}
                onUndo={undoLastPhotoEdit}
                canRedo={redoStack.length > 0}
                onRedo={redoPhotoEdit}
                savedPresets={savedPresets}
                onSavePreset={handleSavePreset}
                onApplySavedPreset={handleApplySavedPreset}
                onDeleteSavedPreset={handleDeleteSavedPreset}
                onSelectExamPreset={(preset) => {
                  selectExamPreset(preset)
                  setActiveView('exam')
                }}
                onClearSession={handleClearSession}
                onSelectView={(v) => { setActiveView(v); setError('') }}
                onOpenCreatorTool={openCreatorTool}
                dimensions={dimensions}
                sizeMode={sizeMode}
                setSizeMode={setSizeMode}
                width={width}
                height={height}
                onWidthChange={updateWidth}
                onHeightChange={updateHeight}
                locked={locked}
                setLocked={setLocked}
                percent={percent}
                setPercent={setPercent}
                cropRatio={cropRatio}
                setCropRatio={(r) => {
                  setCropRatio(r)
                  setManualCrop(null)
                }}
                smartCrop={smartCrop}
                setSmartCrop={setSmartCrop}
                rotation={rotation}
                setRotation={setRotation}
                fineAngle={fineAngle}
                setFineAngle={setFineAngle}
                flipH={flipH}
                setFlipH={setFlipH}
                flipV={flipV}
                setFlipV={setFlipV}
                exposure={exposure}
                setExposure={setExposure}
                brightness={brightness}
                setBrightness={setBrightness}
                contrast={contrast}
                setContrast={setContrast}
                highlights={highlights}
                setHighlights={setHighlights}
                shadows={shadows}
                setShadows={setShadows}
                whites={whites}
                setWhites={setWhites}
                blacks={blacks}
                setBlacks={setBlacks}
                temperature={temperature}
                setTemperature={setTemperature}
                tint={tint}
                setTint={setTint}
                saturation={saturation}
                setSaturation={setSaturation}
                vibrance={vibrance}
                setVibrance={setVibrance}
                hueRotate={hueRotate}
                setHueRotate={setHueRotate}
                clarity={clarity}
                setClarity={setClarity}
                texture={texture}
                setTexture={setTexture}
                fade={fade}
                setFade={setFade}
                opacity={opacity}
                setOpacity={setOpacity}
                vignette={vignette}
                setVignette={setVignette}
                grain={grain}
                setGrain={setGrain}
                blur={blur}
                setBlur={setBlur}
                sharpen={sharpen}
                setSharpen={setSharpen}
                denoise={denoise}
                setDenoise={setDenoise}
                beautify={beautify}
                setBeautify={setBeautify}
                skinRetouch={skinRetouch}
                setSkinRetouch={setSkinRetouch}
                teethWhiten={teethWhiten}
                setTeethWhiten={setTeethWhiten}
                redEye={redEye}
                setRedEye={setRedEye}
                faceBlur={faceBlur}
                setFaceBlur={setFaceBlur}
                faceLighting={faceLighting}
                setFaceLighting={setFaceLighting}
                shadowRemove={shadowRemove}
                setShadowRemove={setShadowRemove}
                restore={restore}
                setRestore={setRestore}
                colorize={colorize}
                setColorize={setColorize}
                autoWB={autoWB}
                setAutoWB={setAutoWB}
                grayscale={grayscale}
                setGrayscale={setGrayscale}
                sepia={sepia}
                setSepia={setSepia}
                artEffect={artEffect}
                setArtEffect={setArtEffect}
                artIntensity={artIntensity}
                setArtIntensity={setArtIntensity}
                photoText={photoText}
                setPhotoText={setPhotoText}
                photoTextPos={photoTextPos}
                setPhotoTextPos={setPhotoTextPos}
                photoTextColor={photoTextColor}
                setPhotoTextColor={setPhotoTextColor}
                photoTextSize={photoTextSize}
                setPhotoTextSize={setPhotoTextSize}
                photoTextFont={photoTextFont}
                setPhotoTextFont={setPhotoTextFont}
                photoTextBg={photoTextBg}
                setPhotoTextBg={setPhotoTextBg}
                watermarkTiled={watermarkTiled}
                setWatermarkTiled={setWatermarkTiled}
                watermarkOpacity={watermarkOpacity}
                setWatermarkOpacity={setWatermarkOpacity}
                stickerId={stickerId}
                setStickerId={setStickerId}
                stickerPos={stickerPos}
                setStickerPos={setStickerPos}
                stickerSize={stickerSize}
                setStickerSize={setStickerSize}
                stickerOpacity={stickerOpacity}
                setStickerOpacity={setStickerOpacity}
                logoUrl={logoUrl}
                onUploadLogo={handleUploadLogo}
                onClearLogo={handleClearLogo}
                logoOpacity={logoOpacity}
                setLogoOpacity={setLogoOpacity}
                logoScale={logoScale}
                setLogoScale={setLogoScale}
                logoCorner={logoCorner}
                setLogoCorner={setLogoCorner}
                borderWidth={borderWidth}
                setBorderWidth={setBorderWidth}
                borderColor={borderColor}
                setBorderColor={setBorderColor}
                dropShadow={dropShadow}
                setDropShadow={setDropShadow}
                format={format}
                setFormat={setFormat}
                avifSupported={avifSupported}
                targetSize={targetSize}
                setTargetSize={setTargetSize}
                targetUnit={targetUnit}
                setTargetUnit={setTargetUnit}
                quality={quality}
                setQuality={setQuality}
                onApplySocialPreset={applySocialPreset}
                onExport={() => runExport({ view: 'studio' })}
                onDownload={downloadOutput}
                onCopyImage={handleCopyImage}
                copied={copied}
                busy={busy}
                resultUrl={resultUrl}
                resultBytes={resultBytes}
                error={error}
                history={history}
              />
            </div>
          )}

          {activeView === 'beauty' && (
            <BeautyStudioView
              file={file}
              sourceUrl={sourceUrl}
              dimensions={dimensions}
              analysis={analysis}
              analyzing={analyzing}
              onLoadFile={loadFile}
              onLoadDemo={loadDemo}
              onOpenPicker={() => fileInputRef.current?.click()}
              onFocusChange={(pt) => setAnalysis((prev) => (prev ? { ...prev, focusPoint: pt } : prev))}
            />
          )}

          {activeView === 'enhance' && (
            <EnhanceView
              file={file}
              sourceUrl={sourceUrl}
              resultUrl={resultUrl}
              resultBytes={resultBytes}
              resultDims={resultDims}
              dimensions={dimensions}
              analysis={analysis}
              analyzing={analyzing}
              cssFilter={cssFilter}
              manualCrop={manualCrop}
              onManualCropChange={(box) => {
                setManualCrop(box)
                if (!box) clearResult()
              }}
              onApplyManualCrop={handleApplyManualCrop}
              brightness={brightness}
              setBrightness={setBrightness}
              contrast={contrast}
              setContrast={setContrast}
              saturation={saturation}
              setSaturation={setSaturation}
              hueRotate={hueRotate}
              setHueRotate={setHueRotate}
              vignette={vignette}
              setVignette={setVignette}
              grain={grain}
              setGrain={setGrain}
              blur={blur}
              setBlur={setBlur}
              sharpen={sharpen}
              setSharpen={setSharpen}
              denoise={denoise}
              setDenoise={setDenoise}
              beautify={beautify}
              setBeautify={setBeautify}
              restore={restore}
              setRestore={setRestore}
              colorize={colorize}
              setColorize={setColorize}
              autoWB={autoWB}
              setAutoWB={setAutoWB}
              grayscale={grayscale}
              setGrayscale={setGrayscale}
              sepia={sepia}
              setSepia={setSepia}
              signatureMode={signatureMode}
              setSignatureMode={setSignatureMode}
              upscaleFactor={upscaleFactor}
              setUpscaleFactor={setUpscaleFactor}
              onAutoEnhance={applyAutoEnhance}
              onResetFilters={resetFilters}
              onLoadFile={loadFile}
              onLoadDemo={loadDemo}
              onOpenPicker={() => fileInputRef.current?.click()}
              onExport={(patch) => runExport({ view: 'enhance', ...(patch && !patch.nativeEvent ? patch : {}) })}
              onDownload={downloadOutput}
              busy={busy}
              error={error}
            />
          )}

          {activeView === 'background' && (
            <BackgroundView
              file={file}
              sourceUrl={sourceUrl}
              onLoadFile={loadFile}
              onLoadDemo={loadDemo}
              onOpenPicker={() => fileInputRef.current?.click()}
              backdrop={bgBackdrop}
              setBackdrop={setBgBackdrop}
              triggerRunCount={bgTriggerCount}
              onSendToStudio={(cutoutFile) => {
                loadFile(cutoutFile)
                setActiveView('studio')
              }}
            />
          )}

          {activeView === 'avatars' && (
            <AvatarView
              file={file}
              sourceUrl={sourceUrl}
              onLoadFile={loadFile}
              onLoadDemo={loadDemo}
              error={error}
            />
          )}

          {activeView === 'creator' && (
            <CreatorToolsView initialTab={creatorTab} />
          )}

          {activeView === 'scanner' && (
            <DocScannerView />
          )}

          {activeView === 'ai-create' && (
            <AICreateView />
          )}

          {activeView === 'video' && (
            <VideoView
              onSendFrameToPhoto={(frameFile) => {
                loadFile(frameFile)
                setActiveView('studio')
                setLastRecipe({
                  ok: true,
                  summary: 'Captured video frame sent to AI Photo Studio!',
                  actions: [{ label: 'Frame Snap', kind: 'ai' }],
                })
              }}
            />
          )}

          {activeView === 'exam' && (
            <ExamView
              file={file}
              sourceUrl={sourceUrl}
              resultUrl={resultUrl}
              resultBytes={resultBytes}
              resultDims={resultDims}
              dimensions={dimensions}
              analysis={analysis}
              analyzing={analyzing}
              cssFilter={cssFilter}
              manualCrop={manualCrop}
              onManualCropChange={(box) => {
                setManualCrop(box)
                if (!box) clearResult()
              }}
              onApplyManualCrop={handleApplyManualCrop}
              selectedExamId={selectedExamId}
              onSelectExamPreset={selectExamPreset}
              width={width}
              height={height}
              onWidthChange={updateWidth}
              onHeightChange={updateHeight}
              targetSize={targetSize}
              setTargetSize={setTargetSize}
              stampEnabled={stampEnabled}
              setStampEnabled={setStampEnabled}
              stampName={stampName}
              setStampName={setStampName}
              stampDate={stampDate}
              setStampDate={setStampDate}
              signatureMode={signatureMode}
              setSignatureMode={setSignatureMode}
              onLoadFile={loadFile}
              onLoadDemo={loadDemo}
              onOpenPicker={() => fileInputRef.current?.click()}
              onExport={() => runExport({ view: 'exam' })}
              onDownload={downloadOutput}
              busy={busy}
              error={error}
            />
          )}

          {activeView === 'toolkit' && (
            <ProToolkitView />
          )}

          {activeView === 'suite' && (
            <CreativeSuiteView />
          )}

          {activeView === 'batch' && (
            <BatchView
              avifSupported={avifSupported}
              onRecordBatch={(count, saved) => {
                setProcessedCount((c) => c + count)
                setTotalSavedBytes((s) => s + saved)
              }}
            />
          )}
            </Suspense>
          </ErrorBoundary>
        </section>

        {activeView !== 'hub' && activeView !== 'video' && (
          <AdSlot slotKey="footer" />
        )}

        <StudioFooter
          onSelectView={(v) => {
            setActiveView(v)
            setError('')
          }}
          onOpenCreatorTool={openCreatorTool}
          onInstallApp={handleInstallApp}
        />
      </main>

      <AIAssistantChat
        file={file}
        dimensions={dimensions}
        analysis={analysis}
        aiStatus={aiStatus}
        lang={lang}
        onRunCommand={handleRunCommand}
        onOpenView={(view, creatorSubTab) => {
          if (creatorSubTab) setCreatorTab(creatorSubTab)
          setActiveView(view)
          setError('')
        }}
      />

      <TutorialsModal
        open={tutorialsOpen}
        onClose={() => setTutorialsOpen(false)}
        lang={lang}
        onSelectView={(v) => {
          setActiveView(v)
          setError('')
        }}
      />
    </div>
  )
}

export default App
