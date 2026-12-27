import { EXAM_PRESETS, PHOTO_FILTERS, SOCIAL_PRESETS } from './presets.js'

/**
 * On-device natural-language command parser for English & Hinglish.
 * Converts user prompts into structured multi-step photo studio recipes.
 */
export function parseAICommand(rawInput, currentDims = { width: 1080, height: 1080 }) {
  const text = (rawInput || '').trim()
  if (!text) return null
  const q = text.toLowerCase()

  const actions = []
  const patch = {}
  let targetView = null
  let autoRun = false
  let bgBackdrop = null
  let runBgRemoval = false
  let runAutoEnhance = false
  let upscaleFactor = 1

  // 1. Named Exam / Passport / Sheet presets
  const examMatchers = [
    { re: /\bssc\b.*\bsig(nature)?\b|\bsig(nature)?\b.*\bssc\b/i, id: 'ssc-signature' },
    { re: /\bupsc\b.*\bsig(nature)?\b|\bsig(nature)?\b.*\bupsc\b/i, id: 'upsc-signature' },
    { re: /\bssc\b|staff\s*selection/i, id: 'ssc-photo' },
    { re: /\bupsc\b|ias|civil\s*service/i, id: 'upsc-photo' },
    { re: /\bgroup\s*d\b/i, id: 'rrb-groupd-photo' },
    { re: /\bntpc\b|\brrb\b|railway|rail/i, id: 'rrb-ntpc-photo' },
    { re: /\bbank|ibps|sbi|po\b|clerk/i, id: 'bank-photo' },
    { re: /\bpolice\b|constable|si\s*exam/i, id: 'police-photo' },
    { re: /\baadhaar\b|\badhar\b|\buidai\b/i, id: 'aadhaar-photo' },
    { re: /\bneet\b/i, id: 'neet-photo' },
    { re: /\bcuet\b/i, id: 'cuet-photo' },
    { re: /\bjee\b|nta\b/i, id: 'jee-photo' },
    { re: /\bstate\s*(exam|psc|govt|recruitment)/i, id: 'state-exam-photo' },
    { re: /\bpan\b|pan\s*card/i, id: 'pan-photo' },
    { re: /\bsig(nature)?\b|sign\b|हस्ताक्षर/i, id: 'signature' },
    { re: /\ba4\b.*(sheet|passport|print|copy|copies)|passport.*a4/i, id: 'sheet-a4' },
    { re: /\b4\s*[x×]\s*6\b.*(sheet|passport|print)?/i, id: 'sheet-4x6' },
    { re: /\b2\s*[x×]\s*2\b|us\s*visa|visa\s*photo/i, id: 'passport-2x2' },
    { re: /\bpassport\b|पासपोर्ट|35\s*[x×]\s*45/i, id: 'passport-35x45' },
  ]

  for (const m of examMatchers) {
    if (m.re.test(q)) {
      const preset = EXAM_PRESETS.find((p) => p.id === m.id)
      if (preset) {
        patch.width = preset.width
        patch.height = preset.height
        patch.locked = false
        patch.format = preset.format
        patch.layout = preset.layout || 'single'
        if (preset.targetKB) {
          patch.targetSize = preset.targetKB
          patch.targetUnit = 'KB'
        }
        if (preset.signatureMode) {
          patch.signatureMode = true
          actions.push({ label: 'Ink Enhancer', kind: 'ai' })
        }
        patch.examPresetId = preset.id
        patch.smartCrop = preset.guide === 'face'
        targetView = 'exam'
        actions.push({ label: preset.name, kind: 'preset' })
        autoRun = true
        break
      }
    }
  }

  // 2. Social media presets
  const socialMatchers = [
    { re: /\b(ig|insta(gram)?)\s*(reel|story|vertical)/i, id: 'ig-reel' },
    { re: /\b(ig|insta(gram)?)\s*(portrait|4[:/x]5)/i, id: 'ig-portrait' },
    { re: /\b(ig|insta(gram)?)\s*(post|square)?\b/i, id: 'ig-post' },
    { re: /\b(yt|youtube)\s*(banner|channel|art)/i, id: 'yt-banner' },
    { re: /\b(yt|youtube)\s*(thumb(nail)?)?\b/i, id: 'yt-thumb' },
    { re: /\b(wa|whatsapp)\s*(dp|profile|photo)?\b/i, id: 'wa-dp' },
    { re: /\blinkedin\s*(banner|cover|header)/i, id: 'li-cover' },
    { re: /\blinkedin\b/i, id: 'li-post' },
    { re: /\btwitter\b|\bx\s*post\b/i, id: 'x-post' },
    { re: /\bpinterest\b|\bpin\b/i, id: 'pin-pin' },
    { re: /\b(fb|facebook)\s*(cover|banner)/i, id: 'fb-cover' },
    { re: /\b4k\b|wallpaper/i, id: 'hd-4k' },
  ]

  if (!patch.examPresetId) {
    for (const m of socialMatchers) {
      if (m.re.test(q)) {
        const preset = SOCIAL_PRESETS.find((p) => p.id === m.id)
        if (preset) {
          patch.width = preset.width
          patch.height = preset.height
          patch.cropRatio = preset.ratio
          patch.locked = false
          patch.smartCrop = true
          patch.layout = 'single'
          actions.push({ label: `${preset.name} (${preset.width}×${preset.height})`, kind: 'preset' })
          actions.push({ label: 'Smart Frame', kind: 'ai' })
          autoRun = true
          break
        }
      }
    }
  }

  // 3. Explicit dimensions like "800x600", "1200 by 800", "1080 × 1350"
  const dimMatch = q.match(/\b(\d{2,5})\s*(?:x|×|by|\*)\s*(\d{2,5})\b/)
  if (dimMatch) {
    const w = Math.max(1, Math.min(8000, Number(dimMatch[1])))
    const h = Math.max(1, Math.min(8000, Number(dimMatch[2])))
    patch.width = w
    patch.height = h
    patch.cropRatio = w / h
    patch.locked = false
    patch.layout = 'single'
    actions.push({ label: `Resize ${w}×${h}`, kind: 'size' })
    autoRun = true
  } else {
    const wOnly = q.match(/\bwidth\s*(?:to|=|:)?\s*(\d{2,5})\b/)
    const hOnly = q.match(/\bheight\s*(?:to|=|:)?\s*(\d{2,5})\b/)
    if (wOnly && currentDims.width) {
      const w = Math.max(1, Math.min(8000, Number(wOnly[1])))
      patch.width = w
      patch.height = Math.max(1, Math.round((w * currentDims.height) / currentDims.width))
      patch.locked = true
      actions.push({ label: `Width ${w}px`, kind: 'size' })
      autoRun = true
    } else if (hOnly && currentDims.height) {
      const h = Math.max(1, Math.min(8000, Number(hOnly[1])))
      patch.height = h
      patch.width = Math.max(1, Math.round((h * currentDims.width) / currentDims.height))
      patch.locked = true
      actions.push({ label: `Height ${h}px`, kind: 'size' })
      autoRun = true
    }
  }

  // 4. Aspect ratio mentions
  const ratioMatch = q.match(/\b(16:9|9:16|4:5|5:4|4:3|3:4|3:2|2:3|1:1)\b/)
  if (ratioMatch && !dimMatch) {
    const [rw, rh] = ratioMatch[1].split(':').map(Number)
    patch.cropRatio = rw / rh
    if (!patch.width && currentDims.width) {
      const base = Math.max(currentDims.width, currentDims.height)
      if (rw >= rh) {
        patch.width = Math.min(base, currentDims.width)
        patch.height = Math.max(1, Math.round(patch.width * (rh / rw)))
      } else {
        patch.height = Math.min(base, currentDims.height)
        patch.width = Math.max(1, Math.round(patch.height * (rw / rh)))
      }
      patch.locked = false
    }
    patch.smartCrop = true
    actions.push({ label: `Ratio ${ratioMatch[1]}`, kind: 'ai' })
    autoRun = true
  }

  // 5. Scale factor (2x, 4x, half, 50%)
  const pctMatch = q.match(/\b(\d{1,3})\s*%/)
  if (pctMatch && !/\bquality\b/i.test(q)) {
    const pct = Math.max(10, Math.min(400, Number(pctMatch[1])))
    if (currentDims.width && currentDims.height) {
      patch.width = Math.max(1, Math.round((currentDims.width * pct) / 100))
      patch.height = Math.max(1, Math.round((currentDims.height * pct) / 100))
      actions.push({ label: `Scale ${pct}%`, kind: 'size' })
      autoRun = true
    }
  } else if (/\bhalf\b|aadha|आधा/.test(q) && currentDims.width) {
    patch.width = Math.max(1, Math.round(currentDims.width / 2))
    patch.height = Math.max(1, Math.round(currentDims.height / 2))
    actions.push({ label: 'Scale 50%', kind: 'size' })
    autoRun = true
  } else if (/\b4\s*x\b|quadruple/.test(q) && !/4\s*x\s*6/.test(q)) {
    upscaleFactor = 4
    actions.push({ label: '4× Upscale', kind: 'ai' })
  } else if (/\b2\s*x\b|double|upscale|hd\s*upscale|बड़ा/.test(q)) {
    upscaleFactor = 2
    actions.push({ label: '2× Upscale', kind: 'ai' })
  }

  // 6. Target file size ("under 50kb", "50kb se kam", "1.5 mb", "compress 20kb")
  const sizeMatch = q.match(/(\d+(?:\.\d+)?)\s*(kb|mb|k\b|m\b)/i)
  if (sizeMatch) {
    const num = Number(sizeMatch[1])
    const unitRaw = sizeMatch[2].toLowerCase()
    const unit = unitRaw.startsWith('m') ? 'MB' : 'KB'
    patch.targetSize = unit === 'MB' ? Math.min(100, num) : Math.max(5, Math.min(5000, Math.round(num)))
    patch.targetUnit = unit
    if (!patch.format && !/\bpng\b/.test(q)) {
      patch.format = 'image/jpeg'
    }
    actions.push({ label: `Target ≤ ${patch.targetSize} ${unit}`, kind: 'compress' })
    autoRun = true
  } else if (/\bcompress|shrink|reduce\s*size|kam\s*karo|chhota|छोटा|कम/.test(q)) {
    patch.targetSize = 100
    patch.targetUnit = 'KB'
    patch.format = patch.format || 'image/webp'
    actions.push({ label: 'Compress ≤ 100 KB', kind: 'compress' })
    autoRun = true
  }

  // 7. Format conversion
  if (/\bwebp\b/.test(q)) {
    patch.format = 'image/webp'
    actions.push({ label: 'Format WEBP', kind: 'format' })
    autoRun = true
  } else if (/\bpng\b/.test(q)) {
    patch.format = 'image/png'
    actions.push({ label: 'Format PNG', kind: 'format' })
    autoRun = true
  } else if (/\bavif\b/.test(q)) {
    patch.format = 'image/avif'
    actions.push({ label: 'Format AVIF', kind: 'format' })
    autoRun = true
  } else if (/\bjpe?g\b/.test(q)) {
    patch.format = 'image/jpeg'
    actions.push({ label: 'Format JPG', kind: 'format' })
    autoRun = true
  }

  // 8. Quality
  const qualityMatch = q.match(/quality\s*(\d{2,3})|(\d{2,3})\s*%\s*quality/)
  if (qualityMatch) {
    const qVal = Math.max(20, Math.min(100, Number(qualityMatch[1] || qualityMatch[2])))
    patch.quality = qVal
    actions.push({ label: `Quality ${qVal}%`, kind: 'compress' })
    autoRun = true
  }

  // 9. Smart crop explicit
  if (/\bsmart\s*(crop|frame)|auto\s*crop|face\s*crop|focus\s*crop/.test(q)) {
    patch.smartCrop = true
    if (!actions.some((a) => a.label === 'Smart Frame')) {
      actions.push({ label: 'AI Smart Frame', kind: 'ai' })
    }
    autoRun = true
  }

  // 10. Background removal & studio backdrops
  if (/(remove|cutout|delete|erase|clear)\s*(the\s*)?(bg|background)|bg\s*remov|background\s*(hatao|hatana|remove|clean)|बैकग्राउंड\s*(हटा|साफ)|cutout/.test(q)) {
    runBgRemoval = true
    targetView = 'background'
    if (/\bwhite|safed|सफेद/.test(q)) bgBackdrop = 'white'
    else if (/\blight\s*blue|passport\s*blue|sky/.test(q)) bgBackdrop = 'passport-blue'
    else if (/\bblue|neela|नीला/.test(q)) bgBackdrop = 'royal-blue'
    else if (/\bred|laal|लाल/.test(q)) bgBackdrop = 'crimson'
    else if (/\bdark|black|carbon|kala/.test(q)) bgBackdrop = 'slate'
    else if (/\bbokeh|blur/.test(q)) bgBackdrop = 'bokeh'
    else if (/\bgradient|neon|aurora/.test(q)) bgBackdrop = 'aurora'
    else if (/\bsunset|warm/.test(q)) bgBackdrop = 'sunset'
    else bgBackdrop = 'transparent'
    actions.push({ label: `AI Remove BG → ${bgBackdrop}`, kind: 'ai' })
  }

  // 11. Enhance / Sharpen / Auto-fix / New AI Tools / All 25 Filters
  if (/\benhance|sharp|clarity|clear|saaf|clean|auto\s*fix|hd\b|bright|fix\s*light|improve|सुधार|साफ|क्लिअर/.test(q)) {
    runAutoEnhance = true
    patch.sharpen = Math.max(patch.sharpen || 0, 55)
    patch.denoise = Math.max(patch.denoise || 0, 20)
    if (!targetView) targetView = 'studio'
    actions.push({ label: 'AI Photo Enhancer', kind: 'ai' })
    autoRun = true
  }
  if (/\bblur\s*fix|deblur|unblur|dhundhla|blur\s*hatao/.test(q)) {
    patch.sharpen = 72
    patch.denoise = 18
    patch.contrast = 114
    if (!targetView) targetView = 'studio'
    actions.push({ label: 'AI Blur Fixer', kind: 'ai' })
    autoRun = true
  }
  if (/\bshadow\s*(remov|fix|lift|light)|dark\s*shadow|andhera|shadow\s*hatao/.test(q)) {
    patch.shadowRemove = 68
    if (!targetView) targetView = 'studio'
    actions.push({ label: 'AI Shadow Remover', kind: 'ai' })
    autoRun = true
  }
  if (/\bface\s*light|studio\s*light|key\s*light|roshni|chehra\s*chamkao/.test(q)) {
    patch.faceLighting = 60
    if (!targetView) targetView = 'studio'
    actions.push({ label: 'AI Face Lighting', kind: 'ai' })
    autoRun = true
  }
  if (/\bcoloriz|color\s*bhar|rang\s*bhar/.test(q)) {
    patch.colorize = 68
    if (!targetView) targetView = 'studio'
    actions.push({ label: 'AI Photo Colorizer', kind: 'ai' })
    autoRun = true
  }
  if (/\bskin\s*(enhanc|retouch)|face\s*retouch|face\s*smooth|beautify/.test(q)) {
    patch.beautify = 48
    patch.skinRetouch = 44
    if (!targetView) targetView = 'studio'
    actions.push({ label: 'AI Face Retouch & Skin', kind: 'ai' })
    autoRun = true
  }

  // Match any of the 25 exact named photo filters
  const matchedFilter = PHOTO_FILTERS.find((fx) => {
    if (fx.id === 'original') return /\boriginal\s*filter|no\s*filter|reset\s*filter/.test(q)
    if (fx.id === 'bw') return /\bb\s*&\s*w|black\s*(and|&)\s*white|grayscale|mono/.test(q)
    if (fx.id === 'film-grain') return /\bfilm\s*grain|\bgrain\b/.test(q)
    return q.includes(fx.label.toLowerCase()) || q.includes(fx.id.replace('-', ' '))
  })
  if (matchedFilter) {
    patch.brightness = matchedFilter.brightness
    patch.contrast = matchedFilter.contrast
    patch.saturation = matchedFilter.saturation
    patch.hueRotate = matchedFilter.hueRotate || 0
    patch.vignette = matchedFilter.vignette || 0
    patch.grain = matchedFilter.grain || 0
    patch.blur = matchedFilter.blur || 0
    patch.grayscale = matchedFilter.grayscale
    patch.sepia = matchedFilter.sepia
    if (!targetView) targetView = 'studio'
    actions.push({ label: `Filter: ${matchedFilter.label}`, kind: 'filter' })
    autoRun = true
  }
  if (/\brotate\s*(left|ccw)/.test(q)) {
    patch.rotateDelta = -90
    actions.push({ label: 'Rotate -90°', kind: 'transform' })
    autoRun = true
  } else if (/\brotate\s*(right|cw)?\b/.test(q)) {
    patch.rotateDelta = 90
    actions.push({ label: 'Rotate +90°', kind: 'transform' })
    autoRun = true
  }
  if (/\bflip\b|mirror/.test(q)) {
    patch.toggleFlipH = true
    actions.push({ label: 'Mirror Flip', kind: 'transform' })
    autoRun = true
  }
  if (/\bbatch|bulk|multiple|zip\b|folder/.test(q)) {
    targetView = 'batch'
    actions.push({ label: 'Open Batch Lab', kind: 'nav' })
  }
  if (/\bvideo\b|\btrim\b|\bclip\b|\bshorts?\b|\breels?\s*video|वीडियो/.test(q)) {
    targetView = 'video'
    actions.push({ label: 'Open Video Lab', kind: 'nav' })
  }
  if (/\bavatar\b|\bheadshot\b|\bwedding\b|\bportrait\s*style/.test(q)) {
    targetView = 'avatars'
    actions.push({ label: 'Open AI Avatars', kind: 'ai' })
  }
  if (/\bbeauty\b|\bmakeup\b|\bblush\b|\blip\s*color|\bblemish|\bacne|\bdark\s*circle|\bglow\s*skin|\bgolden\s*glow/.test(q)) {
    targetView = 'beauty'
    actions.push({ label: 'Open Beauty Studio', kind: 'ai' })
  }
  if (/\bqr\s*code|\bexif|\bmetadata|\bduplicate|\bimage\s*expand|\buncrop|\bgif\b|\bslideshow/.test(q)) {
    targetView = 'toolkit'
    actions.push({ label: 'Open Pro Toolkit', kind: 'nav' })
  }
  if (/\bposter|\bbanner|\blogo\s*maker|\bbusiness\s*card|\baudio\s*cutter|\b3d\s*text|\bmockup|\bmy\s*projects/.test(q)) {
    targetView = 'suite'
    actions.push({ label: 'Open Creative Suite', kind: 'nav' })
  }
  if (/\brestore\b|\bold\s*photo\b|\bscratch|\bcolorize\b|\bbeautify\b|\bskin\s*smooth/.test(q)) {
    targetView = 'enhance'
    actions.push({ label: 'Restore / Beautify', kind: 'ai' })
  }
  if (/\bcollage\b|\bmeme\b|\bwatermark\s*remov|\bspot\s*remov|\berase\s*object/.test(q)) {
    targetView = 'creator'
    actions.push({ label: 'Open Creator Tools', kind: 'nav' })
  }
  if (/\bscan\b|\bdocument\b|\bpdf\b|\bdoc\s*scan|स्कैन|पीडीएफ/.test(q)) {
    targetView = 'scanner'
    actions.push({ label: 'Open Doc Scanner', kind: 'nav' })
  }
  if (/\bwallpaper\b|\bstory\b|\bdrama\b|\bvoice\b|\baudio\b|\bphoto\s*to\s*video|\bimage\s*generat/.test(q)) {
    targetView = 'ai-create'
    actions.push({ label: 'Open AI Image Generator', kind: 'ai' })
  }

  if (!actions.length) {
    return {
      ok: false,
      summary: 'Try: "SSC photo under 50kb", "Instagram reel 9:16", "Remove background white", or "Enhance 2x".',
      actions: [],
      patch: {},
    }
  }

  return {
    ok: true,
    summary: `Applied ${actions.length} smart action${actions.length > 1 ? 's' : ''}: ${actions.map((a) => a.label).join(' · ')}`,
    actions,
    patch,
    targetView,
    autoRun,
    bgBackdrop,
    runBgRemoval,
    runAutoEnhance,
    upscaleFactor,
  }
}
