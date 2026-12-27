import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Clapperboard, Sparkles, Upload } from 'lucide-react'
import {
  CINEMATIC_LUTS,
  VIDEO_BITRATES,
  buildTimelineMap,
  captureVideoFrameFile,
  createDemoVideoFile,
  drawVideoFrame,
  estimateVideoBytes,
  exportEditedVideo,
  extractAudioWaveform,
  extractVideoThumbnails,
  getSupportedVideoFormats,
  resolveTimelineTime,
} from '../lib/videoProcessor'
import {
  buildTimedCaptionsFromScript,
  detectBeatTimestampsFromAudio,
  generateProceduralMusicWav,
  pickHighlightSegments,
} from '../lib/smartVideoTools'
import { formatBytes } from '../lib/presets'
import { MultiTrackTimeline } from './video/MultiTrackTimeline'
import { VideoPreviewCanvas } from './video/VideoPreviewCanvas'
import { VideoInspector } from './video/VideoInspector'

let idCounter = 1
const nextId = (prefix) => `${prefix}-${Date.now()}-${idCounter++}`

export function VideoView({ onSendFrameToPhoto }) {
  const inputRef = useRef(null)
  const videoRef = useRef(null)
  const previewCanvasRef = useRef(null)
  const drawnBoxesRef = useRef([])
  const musicElRef = useRef(null)
  const sourceUrlRef = useRef('')
  const resultUrlRef = useRef('')
  const musicUrlRef = useRef('')
  const watermarkUrlRef = useRef('')
  const watermarkImgRef = useRef(null)
  const abortRef = useRef(null)
  const tlPlayRef = useRef({ playing: false, tlTime: 0, lastWall: 0, activeSegId: '' })

  const [formats] = useState(() => getSupportedVideoFormats())
  const [selectedMime, setSelectedMime] = useState(() => getSupportedVideoFormats()[0]?.mime || 'video/webm')
  const [tab, setTab] = useState('frame')

  // Source media
  const [file, setFile] = useState(null)
  const [sourceUrl, setSourceUrl] = useState('')
  const [srcDims, setSrcDims] = useState({ width: 0, height: 0 })
  const [srcDuration, setSrcDuration] = useState(0)
  const [thumbnails, setThumbnails] = useState([])
  const [waveform, setWaveform] = useState(null)

  // Multi-clip timeline + Undo/Redo history
  const [clips, setClips] = useState([])
  const [historyPast, setHistoryPast] = useState([])
  const [historyFuture, setHistoryFuture] = useState([])
  const [selectedClipId, setSelectedClipId] = useState('')
  const [currentTime, setCurrentTime] = useState(0)
  const [playing, setPlaying] = useState(false)

  // Frame, Transform & Zoom
  const [presetId, setPresetId] = useState('orig')
  const [outW, setOutW] = useState(0)
  const [outH, setOutH] = useState(0)
  const [rotation, setRotation] = useState(0)
  const [flipH, setFlipH] = useState(false)
  const [flipV, setFlipV] = useState(false)
  const [fitMode, setFitMode] = useState('cover')
  const [zoomPreset, setZoomPreset] = useState('none')
  const [zoomScale, setZoomScale] = useState(1)
  const [panX, setPanX] = useState(0)
  const [panY, setPanY] = useState(0)

  // Color LUTs, Grading & Fade Transitions
  const [lutId, setLutId] = useState('none')
  const [brightness, setBrightness] = useState(100)
  const [contrast, setContrast] = useState(100)
  const [saturation, setSaturation] = useState(100)
  const [hueRotate, setHueRotate] = useState(0)
  const [blur, setBlur] = useState(0)
  const [grayscale, setGrayscale] = useState(false)
  const [sepia, setSepia] = useState(false)
  const [vignette, setVignette] = useState(0)
  const [grain, setGrain] = useState(0)
  const [letterbox, setLetterbox] = useState(false)
  const [lightLeak, setLightLeak] = useState(false)
  const [progressBar, setProgressBar] = useState(false)
  const [sticker, setSticker] = useState('')
  const [vfxId, setVfxId] = useState('none')
  const [transitionStyle, setTransitionStyle] = useState('Fade In / Out')
  const [textAnim, setTextAnim] = useState('Fade Text')
  const [resolutionId, setResolutionId] = useState('720p')
  const [smartStatus, setSmartStatus] = useState('')
  const [customMotions, setCustomMotions] = useState(() => {
    try { return JSON.parse(window.localStorage.getItem('rp-custom-motions') || '[]') } catch { return [] }
  })
  const [audioEq, setAudioEq] = useState('normal')
  const [fadeIn, setFadeIn] = useState(0)
  const [fadeOut, setFadeOut] = useState(0)
  const [fadeColor, setFadeColor] = useState('#000000')

  // Audio & Background Music
  const [muted, setMuted] = useState(false)
  const [videoVolume, setVideoVolume] = useState(1)
  const [audioFadeIn, setAudioFadeIn] = useState(false)
  const [audioFadeOut, setAudioFadeOut] = useState(false)
  const [musicName, setMusicName] = useState('')
  const [musicUrl, setMusicUrl] = useState('')
  const [musicDuration, setMusicDuration] = useState(0)
  const [musicWaveform, setMusicWaveform] = useState(null)
  const [musicVolume, setMusicVolume] = useState(0.55)
  const [musicStart, setMusicStart] = useState(0)

  // Multiple Timed Text Layers
  const [textLayers, setTextLayers] = useState([])
  const [selectedTextId, setSelectedTextId] = useState(null)

  // Logo / Watermark Overlay
  const [watermarkUrl, setWatermarkUrl] = useState('')
  const [watermarkOpacity, setWatermarkOpacity] = useState(0.75)
  const [watermarkScale, setWatermarkScale] = useState(0.16)
  const [watermarkCorner, setWatermarkCorner] = useState('br')

  // Export
  const [bitrate, setBitrate] = useState(VIDEO_BITRATES[1].bps)
  const [fps, setFps] = useState(30)
  const [exporting, setExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState(0)
  const [exportEta, setExportEta] = useState(0)
  const [resultUrl, setResultUrl] = useState('')
  const [resultMeta, setResultMeta] = useState(null)
  const [demoLoading, setDemoLoading] = useState(false)
  const [error, setError] = useState('')

  const { segments, totalDuration } = useMemo(() => buildTimelineMap(clips), [clips])
  const selectedClip = useMemo(() => segments.find((s) => s.id === selectedClipId) || segments[0] || null, [segments, selectedClipId])

  const handleAutoHighlight = () => {
    if (!srcDuration) return
    const segs = pickHighlightSegments(waveform, srcDuration, Math.min(15, srcDuration), 3)
    const nextClips = segs.map((s) => ({ id: nextId('clip'), start: s.start, end: s.end, speed: 1 }))
    setClips(nextClips)
    setSelectedClipId(nextClips[0]?.id || '')
    setCurrentTime(0)
    setSmartStatus(`AI Highlight created ${nextClips.length} best-moment clips!`)
  }

  const handleAutoReels = () => {
    setPresetId('reel')
    setOutW(720)
    setOutH(1280)
    setFitMode('blur-fit')
    setZoomPreset('zoom-in')
    setFadeIn(0.4)
    setFadeOut(0.6)
    handleAutoHighlight()
    setSmartStatus('Auto Reels 9:16 ready with Blur Fit, Ken Burns Zoom & Highlight cuts!')
  }

  const handleBeatSync = async () => {
    const audioSrc = musicUrl || sourceUrl
    if (!audioSrc || !srcDuration) return
    setSmartStatus('Detecting music beats…')
    try {
      const beats = await detectBeatTimestampsFromAudio(audioSrc, 12, 0.7)
      const valid = beats.filter((b) => b > 0.4 && b < srcDuration - 0.4)
      if (!valid.length) {
        setSmartStatus('No strong beats detected — try generating or uploading an upbeat BGM track first.')
        return
      }
      const points = [0, ...valid.slice(0, 6), srcDuration]
      const nextClips = []
      for (let i = 0; i < points.length - 1; i += 1) {
        nextClips.push({ id: nextId('clip'), start: Number(points[i].toFixed(2)), end: Number(points[i + 1].toFixed(2)), speed: 1 })
      }
      setClips(nextClips)
      setSelectedClipId(nextClips[0]?.id || '')
      setCurrentTime(0)
      setSmartStatus(`Beat Sync split timeline into ${nextClips.length} rhythmic clips!`)
    } catch {
      setSmartStatus('Could not analyze beats in this audio track.')
    }
  }

  const handleGenerateAiMusic = (moodId) => {
    const dur = Math.max(8, Math.min(30, Math.round(totalDuration || srcDuration || 12)))
    const wav = generateProceduralMusicWav(moodId, dur)
    const blob = new Blob([wav], { type: 'audio/wav' })
    if (musicUrlRef.current) URL.revokeObjectURL(musicUrlRef.current)
    const url = URL.createObjectURL(blob)
    musicUrlRef.current = url
    setMusicUrl(url)
    setMusicName(`AI-${moodId}-${dur}s.wav`)
    setMusicDuration(dur)
    setMusicStart(0)
    setMusicVolume(0.55)
    setSmartStatus(`Generated royalty-free ${moodId} WAV music track (${dur}s)!`)
  }

  const handleGenerateCaptions = (script) => {
    const generated = buildTimedCaptionsFromScript(script, totalDuration || srcDuration || 10)
    if (!generated.length) return
    const nextLayers = generated.map((item) => ({
      id: nextId('txt'),
      text: item.text,
      start: item.start,
      end: item.end,
      x: 0.5,
      y: 0.84,
      size: 34,
      font: 'Space Grotesk',
      color: '#ffffff',
      bg: true,
      stroke: true,
      shadow: true,
    }))
    setTextLayers((prev) => [...prev, ...nextLayers])
    setSelectedTextId(nextLayers[0]?.id || null)
    setSmartStatus(`Added ${nextLayers.length} timed caption blocks!`)
  }

  const handleSaveCustomMotion = (name) => {
    const item = { id: `m-${Date.now()}`, name, zoomPreset, zoomScale, panX, panY, rotation }
    const next = [item, ...customMotions].slice(0, 10)
    setCustomMotions(next)
    try { window.localStorage.setItem('rp-custom-motions', JSON.stringify(next)) } catch { /* ignore */ }
    setSmartStatus(`Saved motion preset "${name}".`)
  }

  const handleApplyCustomMotion = (cm) => {
    setZoomPreset(cm.zoomPreset || 'none')
    setZoomScale(cm.zoomScale ?? 1)
    setPanX(cm.panX ?? 0)
    setPanY(cm.panY ?? 0)
    setRotation(cm.rotation ?? 0)
  }

  const handleApplyStyle = (style) => {
    const a = style.apply || {}
    if (a.lutId) setLutId(a.lutId)
    if (a.brightness !== undefined) setBrightness(a.brightness)
    if (a.contrast !== undefined) setContrast(a.contrast)
    if (a.saturation !== undefined) setSaturation(a.saturation)
    if (a.vignette !== undefined) setVignette(a.vignette)
    if (a.grain !== undefined) setGrain(a.grain)
    if (a.letterbox !== undefined) setLetterbox(a.letterbox)
    if (a.lightLeak !== undefined) setLightLeak(a.lightLeak)
    if (a.vfxId) setVfxId(a.vfxId)
    if (a.zoomPreset) setZoomPreset(a.zoomPreset)
    if (a.fadeIn !== undefined) setFadeIn(a.fadeIn)
    if (a.fadeOut !== undefined) setFadeOut(a.fadeOut)
    setSmartStatus(`Applied "${style.label}" cinematic style!`)
  }

  const handleApplyTemplate = (tpl) => {
    if (tpl.presetId) setPresetId(tpl.presetId)
    if (tpl.outW) setOutW(tpl.outW)
    if (tpl.outH) setOutH(tpl.outH)
    if (tpl.fitMode) setFitMode(tpl.fitMode)
    if (tpl.lutId) setLutId(tpl.lutId)
    if (tpl.vfxId !== undefined) setVfxId(tpl.vfxId)
    if (tpl.zoomPreset) setZoomPreset(tpl.zoomPreset)
    setLetterbox(Boolean(tpl.letterbox))
    setLightLeak(Boolean(tpl.lightLeak))
    setProgressBar(Boolean(tpl.progressBar))
    setFadeIn(tpl.fadeIn ?? 0.4)
    setFadeOut(tpl.fadeOut ?? 0.5)
    if (tpl.caption) {
      const cap = {
        id: nextId('txt'),
        text: tpl.caption,
        start: 0,
        end: Math.max(2, totalDuration || srcDuration || 4),
        x: 0.5,
        y: 0.82,
        size: 40,
        font: 'Space Grotesk',
        color: '#ffffff',
        bg: true,
        stroke: true,
        shadow: true,
      }
      setTextLayers([cap])
      setSelectedTextId(cap.id)
    }
    setSmartStatus(`Loaded "${tpl.label}" template (${tpl.tag})!`)
  }

  const handleApplyMotionStyle = (ms) => {
    setZoomPreset(ms.zoomPreset || 'zoom-in')
    if (selectedClip && !selectedClip.freezeDuration && ms.speed) {
      setClips((prev) => prev.map((c) => (c.id === selectedClip.id ? { ...c, speed: ms.speed } : c)))
    }
    setSmartStatus(`Applied "${ms.label}" motion (${ms.speed}×)!`)
  }

  const combinedFilter = useMemo(() => {
    const lut = CINEMATIC_LUTS.find((l) => l.id === lutId)?.filter || ''
    const base = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) hue-rotate(${hueRotate}deg) blur(${blur}px) grayscale(${grayscale ? 100 : 0}%) sepia(${sepia ? 100 : 0}%)`
    return lut ? `${base} ${lut}` : base
  }, [lutId, brightness, contrast, saturation, hueRotate, blur, grayscale, sepia])

  const estimatedBytes = useMemo(
    () => estimateVideoBytes(totalDuration, bitrate, !muted || Boolean(musicUrl)),
    [totalDuration, bitrate, muted, musicUrl]
  )

  // History helper for Undo / Redo on clips
  const commitClips = useCallback((nextClips) => {
    setHistoryPast((prev) => [...prev.slice(-24), clips])
    setHistoryFuture([])
    setClips(nextClips)
  }, [clips])

  const handleUndo = useCallback(() => {
    if (!historyPast.length) return
    const previous = historyPast[historyPast.length - 1]
    setHistoryPast((p) => p.slice(0, -1))
    setHistoryFuture((f) => [clips, ...f.slice(0, 24)])
    setClips(previous)
  }, [historyPast, clips])

  const handleRedo = useCallback(() => {
    if (!historyFuture.length) return
    const next = historyFuture[0]
    setHistoryFuture((f) => f.slice(1))
    setHistoryPast((p) => [...p.slice(-24), clips])
    setClips(next)
  }, [historyFuture, clips])

  useEffect(() => () => {
    abortRef.current?.abort()
    if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current)
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current)
    if (musicUrlRef.current) URL.revokeObjectURL(musicUrlRef.current)
    if (watermarkUrlRef.current) URL.revokeObjectURL(watermarkUrlRef.current)
  }, [])

  const loadVideoFile = useCallback((nextFile) => {
    if (!nextFile) return
    if (!nextFile.type.startsWith('video/')) {
      setError('Please choose an MP4, WEBM, or MOV video file.')
      return
    }
    if (nextFile.size > 250 * 1024 * 1024) {
      setError('Video must be under 250 MB for smooth browser editing.')
      return
    }
    setError('')
    if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current)
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current)
      resultUrlRef.current = ''
    }
    const url = URL.createObjectURL(nextFile)
    sourceUrlRef.current = url
    setFile(nextFile)
    setSourceUrl(url)
    setResultUrl('')
    setResultMeta(null)
    setPlaying(false)
    tlPlayRef.current = { playing: false, tlTime: 0, lastWall: 0, activeSegId: '' }
    setCurrentTime(0)
    setPresetId('orig')
    setThumbnails([])
    setWaveform(null)
    setHistoryPast([])
    setHistoryFuture([])

    // Async extract filmstrip thumbnails & audio waveform
    extractVideoThumbnails(url, 12).then(setThumbnails).catch(() => {})
    extractAudioWaveform(nextFile, 110).then(setWaveform).catch(() => {})
  }, [])

  const handleLoadDemo = async () => {
    if (demoLoading) return
    setDemoLoading(true)
    setError('')
    try {
      const demoFile = await createDemoVideoFile()
      loadVideoFile(demoFile)
    } catch (err) {
      setError(err.message || 'Could not generate demo video.')
    } finally {
      setDemoLoading(false)
    }
  }

  const handleLoadedMetadata = () => {
    const v = videoRef.current
    if (!v) return
    const w = v.videoWidth || 960
    const h = v.videoHeight || 540
    const dur = Math.max(0.5, v.duration || 5)
    setSrcDims({ width: w, height: h })
    setOutW(w)
    setOutH(h)
    setSrcDuration(dur)
    const firstClip = { id: nextId('clip'), start: 0, end: dur, speed: 1 }
    setClips([firstClip])
    setSelectedClipId(firstClip.id)
    v.currentTime = 0
  }

  const applyPreset = (p) => {
    setPresetId(p.id)
    if (p.id === 'orig') {
      setOutW(srcDims.width)
      setOutH(srcDims.height)
    } else {
      setOutW(p.width)
      setOutH(p.height)
    }
  }

  const seekTimeline = useCallback((nextTlTime) => {
    const clamped = Math.max(0, Math.min(totalDuration, nextTlTime))
    tlPlayRef.current.tlTime = clamped
    setCurrentTime(clamped)
    const resolved = resolveTimelineTime(segments, clamped)
    if (resolved && videoRef.current) {
      videoRef.current.currentTime = Math.max(0, Math.min(srcDuration - 0.02, resolved.srcTime))
      tlPlayRef.current.activeSegId = resolved.segment.id
    }
    if (musicElRef.current && musicDuration > 0) {
      musicElRef.current.currentTime = Math.min(musicDuration - 0.05, musicStart + clamped)
    }
  }, [segments, totalDuration, srcDuration, musicDuration, musicStart])

  const togglePlay = useCallback(async () => {
    const v = videoRef.current
    if (!v || !segments.length) return
    if (tlPlayRef.current.playing) {
      tlPlayRef.current.playing = false
      setPlaying(false)
      v.pause()
      musicElRef.current?.pause()
      return
    }
    let startAt = tlPlayRef.current.tlTime
    if (startAt >= totalDuration - 0.05) startAt = 0
    seekTimeline(startAt)
    tlPlayRef.current.playing = true
    tlPlayRef.current.lastWall = performance.now()
    setPlaying(true)

    const resolved = resolveTimelineTime(segments, startAt)
    if (resolved && !resolved.segment.freezeDuration) {
      v.playbackRate = resolved.segment.speed || 1
      await v.play().catch(() => {})
    }
    if (musicElRef.current && musicUrl) {
      musicElRef.current.volume = Math.min(1, musicVolume)
      musicElRef.current.play().catch(() => {})
    }
  }, [segments, totalDuration, seekTimeline, musicUrl, musicVolume])

  // Split clip at playhead
  const handleSplit = useCallback(() => {
    const resolved = resolveTimelineTime(segments, tlPlayRef.current.tlTime)
    if (!resolved || resolved.segment.freezeDuration) return
    const { segment, srcTime } = resolved
    if (srcTime - segment.start < 0.25 || segment.end - srcTime < 0.25) return
    const c1 = { ...segment, id: nextId('clip'), end: srcTime }
    const c2 = { ...segment, id: nextId('clip'), start: srcTime }
    const idx = clips.findIndex((c) => c.id === segment.id)
    if (idx === -1) return
    const next = [...clips.slice(0, idx), c1, c2, ...clips.slice(idx + 1)]
    commitClips(next)
    setSelectedClipId(c2.id)
  }, [segments, clips, commitClips])

  const handleInsertFreeze = useCallback(() => {
    const resolved = resolveTimelineTime(segments, tlPlayRef.current.tlTime)
    if (!resolved) return
    const { segment, srcTime } = resolved
    const idx = clips.findIndex((c) => c.id === segment.id)
    if (idx === -1) return
    const freezeClip = {
      id: nextId('freeze'),
      start: srcTime,
      end: Math.min(srcDuration, srcTime + 0.1),
      speed: 1,
      freezeDuration: 1.5,
    }
    if (!segment.freezeDuration && srcTime - segment.start > 0.25 && segment.end - srcTime > 0.25) {
      const c1 = { ...segment, id: nextId('clip'), end: srcTime }
      const c2 = { ...segment, id: nextId('clip'), start: srcTime }
      commitClips([...clips.slice(0, idx), c1, freezeClip, c2, ...clips.slice(idx + 1)])
    } else {
      commitClips([...clips.slice(0, idx + 1), freezeClip, ...clips.slice(idx + 1)])
    }
    setSelectedClipId(freezeClip.id)
  }, [segments, clips, srcDuration, commitClips])

  const handleDeleteClip = (id) => {
    if (clips.length <= 1) return
    const next = clips.filter((c) => c.id !== id)
    commitClips(next)
    setSelectedClipId(next[0]?.id || '')
    seekTimeline(0)
  }

  const handleDuplicateClip = useCallback(() => {
    if (!selectedClip) return
    const idx = clips.findIndex((c) => c.id === selectedClip.id)
    if (idx === -1) return
    const copy = { ...clips[idx], id: nextId('clip') }
    const next = [...clips.slice(0, idx + 1), copy, ...clips.slice(idx + 1)]
    commitClips(next)
    setSelectedClipId(copy.id)
  }, [selectedClip, clips, commitClips])

  const handleTrimClip = (clipId, patch, commit) => {
    if (commit) {
      setHistoryPast((prev) => [...prev.slice(-24), clips])
      setHistoryFuture([])
      return
    }
    setClips((prev) => prev.map((c) => {
      if (c.id !== clipId) return c
      const next = { ...c, ...patch }
      if (!next.freezeDuration && next.end > srcDuration) next.end = srcDuration
      return next
    }))
  }

  const handleUpdateClipSpeed = (spd) => {
    if (!selectedClip) return
    const next = clips.map((c) => (c.id === selectedClip.id ? { ...c, speed: spd } : c))
    commitClips(next)
  }

  // Keyboard shortcuts: Space = Play/Pause, Ctrl/Cmd+Z = Undo, Ctrl/Cmd+Shift+Z = Redo, S = Split
  useEffect(() => {
    const onKey = (event) => {
      const tag = document.activeElement?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) handleRedo()
        else handleUndo()
      } else if (event.code === 'Space' && file) {
        event.preventDefault()
        togglePlay()
      } else if (event.key.toLowerCase() === 's' && file) {
        event.preventDefault()
        handleSplit()
      } else if (event.key.toLowerCase() === 'd' && file) {
        event.preventDefault()
        handleDuplicateClip()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [file, handleUndo, handleRedo, togglePlay, handleSplit, handleDuplicateClip])

  // Real-time preview canvas rendering + multi-clip playback coordinator
  useEffect(() => {
    if (!sourceUrl || !srcDims.width || !segments.length) return undefined
    let rafId = 0

    const loop = (now) => {
      const v = videoRef.current
      const canvas = previewCanvasRef.current

      if (tlPlayRef.current.playing) {
        const dt = Math.min(0.1, (now - tlPlayRef.current.lastWall) / 1000)
        tlPlayRef.current.lastWall = now
        let nextTl = tlPlayRef.current.tlTime + dt
        if (nextTl >= totalDuration) {
          nextTl = 0
          seekTimeline(0)
        }
        tlPlayRef.current.tlTime = nextTl
        setCurrentTime(nextTl)

        const resolved = resolveTimelineTime(segments, nextTl)
        if (resolved && v) {
          if (resolved.segment.id !== tlPlayRef.current.activeSegId) {
            tlPlayRef.current.activeSegId = resolved.segment.id
            v.currentTime = Math.max(0, Math.min(srcDuration - 0.02, resolved.srcTime))
            if (resolved.segment.freezeDuration) {
              v.pause()
            } else {
              v.playbackRate = resolved.segment.speed || 1
              v.play().catch(() => {})
            }
          }
        }
      }

      if (v && canvas && v.readyState >= 2) {
        v.muted = muted
        v.volume = Math.min(1, videoVolume)
        if (musicElRef.current) musicElRef.current.volume = Math.min(1, musicVolume)

        const w = Math.max(2, outW || srcDims.width)
        const h = Math.max(2, outH || srcDims.height)
        const scale = Math.min(1, 960 / Math.max(w, h))
        const cw = Math.max(2, Math.round(w * scale))
        const ch = Math.max(2, Math.round(h * scale))
        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw
          canvas.height = ch
        }

        const resolved = resolveTimelineTime(segments, tlPlayRef.current.tlTime)
        const clipProg = resolved?.segment?.tlDuration
          ? Math.min(1, resolved.localTime / resolved.segment.tlDuration)
          : 0

        const ctx = canvas.getContext('2d')
        drawnBoxesRef.current = drawVideoFrame({
          ctx,
          video: v,
          outW: cw,
          outH: ch,
          rotation,
          flipH,
          flipV,
          fitMode,
          filter: combinedFilter,
          vignette,
          grain,
          letterbox,
          lightLeak,
          progressBar,
          sticker,
          vfxId,
          zoomPreset,
          clipProgress: clipProg,
          zoomScale,
          panX,
          panY,
          textLayers,
          timelineTime: tlPlayRef.current.tlTime,
          selectedTextId,
          watermarkImg: watermarkImgRef.current,
          watermarkOpacity,
          watermarkScale,
          watermarkCorner,
          fadeIn,
          fadeOut,
          totalDuration,
          fadeColor,
        })
      }

      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [
    sourceUrl, srcDims, srcDuration, segments, totalDuration, outW, outH, rotation, flipH, flipV, fitMode,
    combinedFilter, vignette, grain, letterbox, lightLeak, progressBar, sticker, vfxId, zoomPreset, zoomScale, panX, panY, textLayers, selectedTextId,
    watermarkOpacity, watermarkScale, watermarkCorner, fadeIn, fadeOut, fadeColor,
    muted, videoVolume, musicVolume, seekTimeline,
  ])

  // Background music upload
  const handleUploadMusic = (audioFile) => {
    if (!audioFile) return
    if (musicUrlRef.current) URL.revokeObjectURL(musicUrlRef.current)
    const url = URL.createObjectURL(audioFile)
    musicUrlRef.current = url
    setMusicUrl(url)
    setMusicName(audioFile.name)
    setMusicStart(0)
    extractAudioWaveform(audioFile, 110).then((res) => {
      setMusicWaveform(res)
      if (res?.duration) setMusicDuration(res.duration)
    }).catch(() => {})
  }

  // Watermark logo upload
  const handleUploadWatermark = (imgFile) => {
    if (!imgFile) return
    if (watermarkUrlRef.current) URL.revokeObjectURL(watermarkUrlRef.current)
    const url = URL.createObjectURL(imgFile)
    watermarkUrlRef.current = url
    const img = new Image()
    img.onload = () => {
      watermarkImgRef.current = img
      setWatermarkUrl(url)
    }
    img.src = url
  }

  // Text layer actions
  const handleAddText = () => {
    const start = Math.min(Math.max(0, totalDuration - 0.5), currentTime)
    const layer = {
      id: nextId('txt'),
      text: 'Your Caption',
      start,
      end: Math.min(totalDuration || 5, start + 3),
      x: 0.5,
      y: 0.82,
      font: 'Space Grotesk',
      size: 40,
      color: '#ffffff',
      bg: true,
      bgColor: 'rgba(8, 10, 14, 0.72)',
      stroke: false,
      shadow: true,
    }
    setTextLayers((prev) => [...prev, layer])
    setSelectedTextId(layer.id)
  }

  const handleUpdateText = (id, patch) => {
    setTextLayers((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)))
  }

  const handleDeleteText = (id) => {
    setTextLayers((prev) => prev.filter((l) => l.id !== id))
    if (selectedTextId === id) setSelectedTextId(null)
  }

  // Snapshot helpers
  const buildDrawOpts = () => ({
    rotation,
    flipH,
    flipV,
    filter: combinedFilter,
    zoomPreset,
    zoomScale,
    panX,
    panY,
    textLayers,
    timelineTime: currentTime,
    watermarkImg: watermarkImgRef.current,
    watermarkOpacity,
    watermarkScale,
    watermarkCorner,
  })

  const handleSnapshot = async (mime) => {
    if (!videoRef.current || !srcDims.width) return
    try {
      const snap = await captureVideoFrameFile({
        video: videoRef.current,
        outW: outW || srcDims.width,
        outH: outH || srcDims.height,
        mime,
        filenameBase: `${file?.name.replace(/\.[^.]+$/, '') || 'video'}-snap`,
        drawOptions: buildDrawOpts(),
      })
      const url = URL.createObjectURL(snap)
      const a = document.createElement('a')
      a.href = url
      a.download = snap.name
      a.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleSendToPhoto = async () => {
    if (!videoRef.current || !srcDims.width) return
    try {
      const snap = await captureVideoFrameFile({
        video: videoRef.current,
        outW: outW || srcDims.width,
        outH: outH || srcDims.height,
        mime: 'image/png',
        filenameBase: `${file?.name.replace(/\.[^.]+$/, '') || 'video'}-frame-${Math.round(currentTime)}s`,
        drawOptions: buildDrawOpts(),
      })
      onSendFrameToPhoto?.(snap)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleExport = async () => {
    if (!sourceUrl || exporting || !clips.length) return
    if (tlPlayRef.current.playing) {
      tlPlayRef.current.playing = false
      setPlaying(false)
      videoRef.current?.pause()
      musicElRef.current?.pause()
    }
    setExporting(true)
    setError('')
    setExportProgress(0)
    setExportEta(Math.round(totalDuration))
    const controller = new AbortController()
    abortRef.current = controller

    try {
      const res = await exportEditedVideo({
        videoUrl: sourceUrl,
        clips,
        outW: outW || srcDims.width,
        outH: outH || srcDims.height,
        fps,
        bitrate,
        mimeType: selectedMime,
        rotation,
        flipH,
        flipV,
        fitMode,
        filter: combinedFilter,
        vignette,
        grain,
        letterbox,
        lightLeak,
        progressBar,
        sticker,
        vfxId,
        audioEq,
        zoomPreset,
        zoomScale,
        panX,
        panY,
        textLayers,
        watermarkImg: watermarkImgRef.current,
        watermarkOpacity,
        watermarkScale,
        watermarkCorner,
        fadeIn,
        fadeOut,
        fadeColor,
        videoVolume,
        audioFadeIn,
        audioFadeOut,
        muted,
        musicUrl,
        musicVolume,
        musicStart,
        onProgress: ({ pct, etaSec }) => {
          setExportProgress(pct)
          setExportEta(etaSec)
        },
        signal: controller.signal,
      })
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current)
      const url = URL.createObjectURL(res.blob)
      resultUrlRef.current = url
      setResultUrl(url)
      setResultMeta({ size: res.blob.size, ext: res.ext, width: res.width, height: res.height })
    } catch (err) {
      if (err.message !== 'Export cancelled.') setError(err.message || 'Export failed.')
    } finally {
      setExporting(false)
      abortRef.current = null
    }
  }

  const downloadExport = () => {
    if (!resultUrl || !resultMeta) return
    const link = document.createElement('a')
    link.href = resultUrl
    link.download = `${file?.name.replace(/\.[^.]+$/, '') || 'video'}-${resultMeta.width}x${resultMeta.height}.${resultMeta.ext}`
    link.click()
  }

  return (
    <div className="split-view video-pro-layout">
      <div className="split-main">
        <div
          className="canvas-shell"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            const dropped = e.dataTransfer.files?.[0]
            if (dropped) loadVideoFile(dropped)
          }}
        >
          {sourceUrl && (
            <video ref={videoRef} src={sourceUrl} playsInline onLoadedMetadata={handleLoadedMetadata} style={{ display: 'none' }} />
          )}
          {musicUrl && <audio ref={musicElRef} src={musicUrl} style={{ display: 'none' }} />}

          {!file ? (
            <div className="canvas-empty">
              <div className="canvas-empty-rings" aria-hidden="true" />
              <div className="canvas-empty-card">
                <button type="button" className="drop-icon-btn" onClick={() => inputRef.current?.click()} aria-label="Upload video">
                  <Clapperboard size={26} />
                </button>
                <h2>AI Video Lab Pro</h2>
                <p>Multi-track CapCut-style editor right in your browser: filmstrip timeline, waveforms, Split/Freeze/Undo, LUTs, BGM music, timed draggable captions, watermark &amp; MP4/WEBM export.</p>
                <div className="empty-actions">
                  <button type="button" className="btn-lime" onClick={() => inputRef.current?.click()}>
                    <Upload size={15} /> Choose Video (MP4 / WEBM)
                  </button>
                </div>
                <div className="sample-strip">
                  <span>TEST INSTANTLY WITH SYNTH AUDIO + HD CLIP:</span>
                  <div className="sample-buttons">
                    <button type="button" onClick={handleLoadDemo} disabled={demoLoading}>
                      <Sparkles size={12} /> {demoLoading ? 'Generating 6s Demo…' : 'Generate Demo Video'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="canvas-topbar">
                <div className="canvas-file-meta">
                  <span className="meta-dot" />
                  <strong title={file.name}>{file.name}</strong>
                  <span className="meta-sep">/</span>
                  <span className="mono">{srcDims.width}×{srcDims.height}</span>
                  <span className="meta-sep">/</span>
                  <span className="mono">{formatBytes(file.size)}</span>
                  <span className="ai-scanning-badge">{clips.length} {clips.length === 1 ? 'clip' : 'clips'}</span>
                </div>
                <div className="canvas-tools">
                  <button type="button" className="tool-pill" onClick={() => inputRef.current?.click()}>
                    <Upload size={13} /> <span>Replace</span>
                  </button>
                </div>
              </div>

              <VideoPreviewCanvas
                canvasRef={previewCanvasRef}
                onTogglePlay={togglePlay}
                drawnBoxesRef={drawnBoxesRef}
                selectedTextId={selectedTextId}
                onSelectText={(id) => {
                  setSelectedTextId(id)
                  if (id) setTab('text')
                }}
                onMoveText={(id, x, y) => handleUpdateText(id, { x, y })}
                zoomScale={zoomScale}
                panX={panX}
                panY={panY}
                onPanChange={(x, y) => { setPanX(x); setPanY(y) }}
                exporting={exporting}
                exportProgress={exportProgress}
                exportEta={exportEta}
                onCancelExport={() => abortRef.current?.abort()}
              />

              <MultiTrackTimeline
                segments={segments}
                totalDuration={totalDuration}
                currentTime={currentTime}
                playing={playing}
                onTogglePlay={togglePlay}
                onSeek={seekTimeline}
                selectedClipId={selectedClipId}
                onSelectClip={setSelectedClipId}
                onTrimClip={handleTrimClip}
                onSplitAtPlayhead={handleSplit}
                onDuplicateClip={handleDuplicateClip}
                onDeleteClip={handleDeleteClip}
                onInsertFreezeFrame={handleInsertFreeze}
                onResetTimeline={() => {
                  const full = [{ id: nextId('clip'), start: 0, end: srcDuration, speed: 1 }]
                  commitClips(full)
                  setSelectedClipId(full[0].id)
                  seekTimeline(0)
                }}
                canUndo={historyPast.length > 0}
                canRedo={historyFuture.length > 0}
                onUndo={handleUndo}
                onRedo={handleRedo}
                thumbnails={thumbnails}
                waveform={waveform}
                textLayers={textLayers}
                selectedTextId={selectedTextId}
                onSelectText={(id) => { setSelectedTextId(id); setTab('text') }}
                musicName={musicName}
                musicWaveform={musicWaveform}
              />
            </>
          )}

          <input
            ref={inputRef}
            type="file"
            hidden
            accept="video/mp4,video/webm,video/quicktime,video/*"
            onChange={(e) => {
              loadVideoFile(e.target.files?.[0])
              e.currentTarget.value = ''
            }}
          />
        </div>
      </div>

      <VideoInspector
        tab={tab}
        setTab={setTab}
        file={file}
        outW={outW}
        outH={outH}
        presetId={presetId}
        onApplyPreset={applyPreset}
        rotation={rotation}
        setRotation={setRotation}
        flipH={flipH}
        setFlipH={setFlipH}
        flipV={flipV}
        setFlipV={setFlipV}
        fitMode={fitMode}
        setFitMode={setFitMode}
        zoomPreset={zoomPreset}
        setZoomPreset={setZoomPreset}
        zoomScale={zoomScale}
        setZoomScale={setZoomScale}
        panX={panX}
        setPanX={setPanX}
        panY={panY}
        setPanY={setPanY}
        onSnapshot={handleSnapshot}
        onSendFrameToPhoto={handleSendToPhoto}
        lutId={lutId}
        setLutId={setLutId}
        brightness={brightness}
        setBrightness={setBrightness}
        contrast={contrast}
        setContrast={setContrast}
        saturation={saturation}
        setSaturation={setSaturation}
        hueRotate={hueRotate}
        setHueRotate={setHueRotate}
        blur={blur}
        setBlur={setBlur}
        grayscale={grayscale}
        setGrayscale={setGrayscale}
        sepia={sepia}
        setSepia={setSepia}
        vignette={vignette}
        setVignette={setVignette}
        grain={grain}
        setGrain={setGrain}
        letterbox={letterbox}
        setLetterbox={setLetterbox}
        lightLeak={lightLeak}
        setLightLeak={setLightLeak}
        progressBar={progressBar}
        setProgressBar={setProgressBar}
        sticker={sticker}
        setSticker={setSticker}
        vfxId={vfxId}
        setVfxId={setVfxId}
        transitionStyle={transitionStyle}
        setTransitionStyle={setTransitionStyle}
        textAnim={textAnim}
        setTextAnim={setTextAnim}
        resolutionId={resolutionId}
        setResolutionId={setResolutionId}
        audioEq={audioEq}
        setAudioEq={setAudioEq}
        onAutoHighlight={handleAutoHighlight}
        onAutoReels={handleAutoReels}
        onBeatSync={handleBeatSync}
        onGenerateAiMusic={handleGenerateAiMusic}
        onGenerateCaptions={handleGenerateCaptions}
        smartStatus={smartStatus}
        customMotions={customMotions}
        onSaveCustomMotion={handleSaveCustomMotion}
        onApplyCustomMotion={handleApplyCustomMotion}
        onApplyStyle={handleApplyStyle}
        onApplyTemplate={handleApplyTemplate}
        onApplyMotionStyle={handleApplyMotionStyle}
        onAutoColor={() => { setBrightness(108); setContrast(116); setSaturation(118); setHueRotate(0); setBlur(0); setGrayscale(false); setSepia(false) }}
        onResetColor={() => { setLutId('none'); setBrightness(100); setContrast(100); setSaturation(100); setHueRotate(0); setBlur(0); setGrayscale(false); setSepia(false) }}
        fadeIn={fadeIn}
        setFadeIn={setFadeIn}
        fadeOut={fadeOut}
        setFadeOut={setFadeOut}
        fadeColor={fadeColor}
        setFadeColor={setFadeColor}
        muted={muted}
        setMuted={setMuted}
        videoVolume={videoVolume}
        setVideoVolume={setVideoVolume}
        audioFadeIn={audioFadeIn}
        setAudioFadeIn={setAudioFadeIn}
        audioFadeOut={audioFadeOut}
        setAudioFadeOut={setAudioFadeOut}
        musicName={musicName}
        musicDuration={musicDuration}
        musicVolume={musicVolume}
        setMusicVolume={setMusicVolume}
        musicStart={musicStart}
        setMusicStart={setMusicStart}
        onUploadMusic={handleUploadMusic}
        onRemoveMusic={() => {
          if (musicUrlRef.current) URL.revokeObjectURL(musicUrlRef.current)
          musicUrlRef.current = ''
          setMusicUrl(''); setMusicName(''); setMusicWaveform(null); setMusicDuration(0)
        }}
        textLayers={textLayers}
        selectedTextId={selectedTextId}
        onSelectText={setSelectedTextId}
        onAddText={handleAddText}
        onUpdateText={handleUpdateText}
        onDeleteText={handleDeleteText}
        currentTime={currentTime}
        totalDuration={totalDuration}
        watermarkUrl={watermarkUrl}
        watermarkOpacity={watermarkOpacity}
        setWatermarkOpacity={setWatermarkOpacity}
        watermarkScale={watermarkScale}
        setWatermarkScale={setWatermarkScale}
        watermarkCorner={watermarkCorner}
        setWatermarkCorner={setWatermarkCorner}
        onUploadWatermark={handleUploadWatermark}
        onRemoveWatermark={() => {
          if (watermarkUrlRef.current) URL.revokeObjectURL(watermarkUrlRef.current)
          watermarkUrlRef.current = ''
          watermarkImgRef.current = null
          setWatermarkUrl('')
        }}
        selectedClip={selectedClip}
        onUpdateClipSpeed={handleUpdateClipSpeed}
        formats={formats}
        selectedMime={selectedMime}
        setSelectedMime={setSelectedMime}
        bitrate={bitrate}
        setBitrate={setBitrate}
        fps={fps}
        setFps={setFps}
        estimatedBytes={estimatedBytes}
        exporting={exporting}
        exportProgress={exportProgress}
        exportEta={exportEta}
        onExport={handleExport}
        resultUrl={resultUrl}
        resultMeta={resultMeta}
        onDownload={downloadExport}
        error={error}
      />
    </div>
  )
}
