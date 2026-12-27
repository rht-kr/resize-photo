/**
 * Real on-device Smart Video AI Engines (100% browser-side, zero uploads):
 * - Audio Energy Beat Detector (detects real rhythmic peaks for AI Beat Sync cuts)
 * - Highlight / Auto Reels Picker (selects highest-energy moments into a crisp short reel)
 * - Royalty-Free Procedural WAV Background Music Generator (Chill, Cinematic, Upbeat, Ambient)
 * - Script-to-Timed-Captions Splitter (creates evenly paced timed caption layers)
 */

/**
 * Detect rhythmic beat timestamps (in seconds) from an ArrayBuffer or Blob audio/video source.
 * Uses short-window RMS energy vs moving local average.
 */
export async function detectBeatTimestampsFromAudio(url, maxBeats = 16, minSpacingSec = 0.65) {
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return []
  const resp = await fetch(url)
  const buf = await resp.arrayBuffer()
  const ctx = new AC()
  let decoded
  try {
    decoded = await ctx.decodeAudioData(buf)
  } finally {
    ctx.close?.().catch?.(() => {})
  }

  const ch = decoded.getChannelData(0)
  const sr = decoded.sampleRate
  const winSize = Math.floor(sr * 0.05) // 50ms windows
  const energies = []
  for (let i = 0; i + winSize <= ch.length; i += winSize) {
    let sum = 0
    for (let j = 0; j < winSize; j += 1) sum += ch[i + j] * ch[i + j]
    energies.push(Math.sqrt(sum / winSize))
  }

  const beats = []
  const radius = 8 // 400ms local average radius
  for (let i = 1; i < energies.length - 1; i += 1) {
    const start = Math.max(0, i - radius)
    const end = Math.min(energies.length - 1, i + radius)
    let avg = 0
    for (let j = start; j <= end; j += 1) avg += energies[j]
    avg /= Math.max(1, end - start + 1)

    const cur = energies[i]
    if (cur > avg * 1.32 && cur > energies[i - 1] && cur > energies[i + 1] && cur > 0.03) {
      const timeSec = Number(((i * winSize) / sr).toFixed(2))
      if (!beats.length || timeSec - beats[beats.length - 1] >= minSpacingSec) {
        beats.push(timeSec)
      }
      if (beats.length >= maxBeats) break
    }
  }
  return beats
}

/**
 * Pure-logic highlight moment picker from waveform energy bins (works in Node tests too!).
 * Returns sorted non-overlapping clips [{ start, end }] totaling roughly targetDurationSec.
 */
export function pickHighlightSegments(waveform, totalDurationSec, targetDurationSec = 15, segLenSec = 3) {
  const dur = Math.max(1, Number(totalDurationSec) || 1)
  const segLen = Math.min(dur, Math.max(1.2, segLenSec))
  const desiredCount = Math.max(1, Math.min(8, Math.round(targetDurationSec / segLen)))

  // Fallback evenly-spaced cinematic cuts if no waveform present
  if (!waveform || !waveform.length) {
    if (dur <= segLen * 1.3) return [{ start: 0, end: Number(dur.toFixed(2)) }]
    const cuts = []
    const stride = (dur - segLen) / Math.max(1, desiredCount - 1)
    for (let i = 0; i < desiredCount; i += 1) {
      const start = Number(Math.max(0, Math.min(dur - segLen, i * stride)).toFixed(2))
      cuts.push({ start, end: Number(Math.min(dur, start + segLen).toFixed(2)) })
    }
    return cuts
  }

  const binsPerSec = waveform.length / dur
  const winCount = Math.max(1, Math.floor(dur / segLen))
  const scored = []
  for (let i = 0; i < winCount; i += 1) {
    const start = i * segLen
    const end = Math.min(dur, start + segLen)
    const b0 = Math.floor(start * binsPerSec)
    const b1 = Math.max(b0 + 1, Math.min(waveform.length, Math.ceil(end * binsPerSec)))
    let sum = 0
    for (let b = b0; b < b1; b += 1) sum += Math.abs(waveform[b])
    scored.push({ start: Number(start.toFixed(2)), end: Number(end.toFixed(2)), score: sum / (b1 - b0) })
  }

  scored.sort((a, b) => b.score - a.score)
  const picked = scored.slice(0, desiredCount).sort((a, b) => a.start - b.start)
  return picked.map(({ start, end }) => ({ start, end }))
}

/**
 * Split a pasted caption script/sentences evenly across timeline duration.
 */
export function buildTimedCaptionsFromScript(script, totalDurationSec = 12) {
  const cleaned = String(script || '').trim()
  if (!cleaned) return []
  const chunks = cleaned
    .split(/(?<=[.!?।])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12)

  if (!chunks.length) return []
  const dur = Math.max(1, Number(totalDurationSec) || 12)
  const slot = dur / chunks.length
  return chunks.map((text, idx) => ({
    text,
    start: Number((idx * slot).toFixed(2)),
    end: Number(Math.min(dur, (idx + 1) * slot).toFixed(2)),
  }))
}

/**
 * Write PCM float samples [-1..1] into a standard mono 16-bit WAV Uint8Array.
 */
function encodeWavMono(samples, sampleRate) {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)
  const writeStr = (off, s) => { for (let i = 0; i < s.length; i += 1) view.setUint8(off + i, s.charCodeAt(i)) }

  writeStr(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  writeStr(8, 'WAVE')
  writeStr(12, 'fmt ')
  view.setUint32(16, 16, true) // PCM chunk size
  view.setUint16(20, 1, true)  // PCM format
  view.setUint16(22, 1, true)  // Mono
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeStr(36, 'data')
  view.setUint32(40, samples.length * 2, true)

  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true)
  }
  return new Uint8Array(buffer)
}

export const AI_MUSIC_MOODS = [
  { id: 'chill', label: 'Chill Lo-Fi', bpm: 84, freqs: [220, 261.63, 329.63, 392] },
  { id: 'cinematic', label: 'Cinematic Pulse', bpm: 92, freqs: [146.83, 174.61, 220, 293.66] },
  { id: 'upbeat', label: 'Upbeat Reel', bpm: 120, freqs: [261.63, 329.63, 392, 523.25] },
  { id: 'ambient', label: 'Calm Ambient', bpm: 64, freqs: [196, 246.94, 293.66, 392] },
]

/**
 * Generate a clean, royalty-free procedural WAV music track locally (100% offline!).
 */
export function generateProceduralMusicWav(moodId = 'chill', durationSec = 10, sampleRate = 22050) {
  const mood = AI_MUSIC_MOODS.find((m) => m.id === moodId) || AI_MUSIC_MOODS[0]
  const totalSamples = Math.max(sampleRate, Math.round(durationSec * sampleRate))
  const samples = new Float32Array(totalSamples)
  const beatDur = 60 / mood.bpm

  for (let i = 0; i < totalSamples; i += 1) {
    const t = i / sampleRate
    const barIdx = Math.floor(t / (beatDur * 2)) % mood.freqs.length
    const root = mood.freqs[barIdx]
    const fifth = root * 1.498
    const beatPhase = (t % beatDur) / beatDur

    // Soft warm pad chord
    let sig = (
      Math.sin(2 * Math.PI * root * t) * 0.22 +
      Math.sin(2 * Math.PI * fifth * t) * 0.14 +
      Math.sin(2 * Math.PI * root * 2 * t) * 0.06
    )

    // Subtle rhythmic pulse / soft kick depending on mood
    if (mood.id === 'upbeat' || mood.id === 'cinematic') {
      const env = Math.exp(-beatPhase * 8)
      const kick = Math.sin(2 * Math.PI * (55 + env * 75) * t) * env * 0.26
      sig += kick
    } else if (mood.id === 'chill') {
      const env = Math.exp(-beatPhase * 5)
      sig += Math.sin(2 * Math.PI * 64 * t) * env * 0.12
    }

    // Gentle fade in & fade out envelope
    const fadeIn = Math.min(1, t / 0.8)
    const fadeOut = Math.min(1, (durationSec - t) / 1.2)
    samples[i] = sig * fadeIn * fadeOut * 0.72
  }

  return encodeWavMono(samples, sampleRate)
}
