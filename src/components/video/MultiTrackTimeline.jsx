import { useRef, useState } from 'react'
import {
  Copy,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  Scissors,
  Snowflake,
  Trash2,
  Undo2,
  ZoomIn,
} from 'lucide-react'
import { formatTimecode } from '../../lib/videoProcessor'

export function MultiTrackTimeline({
  segments,
  totalDuration,
  currentTime,
  playing,
  onTogglePlay,
  onSeek,
  selectedClipId,
  onSelectClip,
  onTrimClip,
  onSplitAtPlayhead,
  onDuplicateClip,
  onDeleteClip,
  onInsertFreezeFrame,
  onResetTimeline,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  thumbnails,
  waveform,
  textLayers,
  selectedTextId,
  onSelectText,
  musicName,
  musicWaveform,
}) {
  const lanesRef = useRef(null)
  const [tlZoom, setTlZoom] = useState(1)

  const handleScrub = (event) => {
    const rect = lanesRef.current?.getBoundingClientRect()
    if (!rect || !totalDuration) return
    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
    onSeek(ratio * totalDuration)
  }

  const startScrubDrag = (event) => {
    if (event.target.closest('.clip-handle') || event.target.closest('.tl-text-pill')) return
    event.preventDefault()
    handleScrub(event)
    const onMove = (e) => handleScrub(e)
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  const startTrimHandle = (event, seg, side) => {
    event.preventDefault()
    event.stopPropagation()
    const rect = lanesRef.current?.getBoundingClientRect()
    if (!rect || !totalDuration) return
    const startX = event.clientX
    const initStart = seg.start
    const initEnd = seg.end
    const initFreeze = seg.freezeDuration

    const onMove = (moveEvent) => {
      const dxSec = ((moveEvent.clientX - startX) / rect.width) * totalDuration * (seg.speed || 1)
      if (seg.freezeDuration) {
        const nextDur = Math.max(0.4, Math.min(10, initFreeze + (side === 'end' ? dxSec : -dxSec)))
        onTrimClip(seg.id, { freezeDuration: nextDur }, false)
        return
      }
      if (side === 'start') {
        const nextStart = Math.max(0, Math.min(initEnd - 0.25, initStart + dxSec))
        onTrimClip(seg.id, { start: nextStart }, false)
      } else {
        const nextEnd = Math.max(initStart + 0.25, initEnd + dxSec)
        onTrimClip(seg.id, { end: nextEnd }, false)
      }
    }

    const onUp = () => {
      onTrimClip(seg.id, {}, true) // commit history snapshot
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  const playheadPct = totalDuration > 0 ? Math.min(100, Math.max(0, (currentTime / totalDuration) * 100)) : 0

  // Ruler ticks
  const tickCount = Math.min(12, Math.max(4, Math.round(totalDuration * tlZoom)))
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => (i / tickCount) * totalDuration)

  const pickThumbForTime = (srcT) => {
    if (!thumbnails?.length) return ''
    let best = thumbnails[0]
    let bestDist = Infinity
    for (const th of thumbnails) {
      const d = Math.abs(th.time - srcT)
      if (d < bestDist) {
        best = th
        bestDist = d
      }
    }
    return best.src
  }

  return (
    <div className="mt-panel">
      {/* Toolbar */}
      <div className="mt-toolbar">
        <div className="mt-transport">
          <button type="button" className="transport-play" onClick={onTogglePlay} aria-label={playing ? 'Pause' : 'Play'}>
            {playing ? <Pause size={14} /> : <Play size={14} />}
          </button>
          <span className="mono time-readout">
            {formatTimecode(currentTime)} <small>/ {formatTimecode(totalDuration)}</small>
          </span>
        </div>

        <div className="mt-actions">
          <button type="button" className="tool-pill" onClick={onSplitAtPlayhead} title="Split clip at playhead (S)">
            <Scissors size={12} /> <span>Split</span>
          </button>
          <button type="button" className="tool-pill" onClick={onInsertFreezeFrame} title="Insert 1.5s freeze frame at playhead">
            <Snowflake size={12} /> <span>Freeze</span>
          </button>
          <button type="button" className="tool-pill" onClick={onDuplicateClip} title="Duplicate selected clip (D)">
            <Copy size={12} /> <span>Duplicate</span>
          </button>
          <button
            type="button"
            className="tool-pill"
            disabled={segments.length <= 1}
            onClick={() => onDeleteClip(selectedClipId)}
            title="Delete selected clip"
          >
            <Trash2 size={12} /> <span>Delete</span>
          </button>
          <span className="mt-sep" />
          <button type="button" className="tool-pill" disabled={!canUndo} onClick={onUndo} title="Undo (Ctrl+Z)">
            <Undo2 size={12} />
          </button>
          <button type="button" className="tool-pill" disabled={!canRedo} onClick={onRedo} title="Redo (Ctrl+Shift+Z)">
            <Redo2 size={12} />
          </button>
          <button type="button" className="tool-pill" onClick={onResetTimeline} title="Reset timeline clips">
            <RotateCcw size={12} />
          </button>
          <span className="mt-sep" />
          <button
            type="button"
            className="tool-pill"
            onClick={() => setTlZoom((z) => (z === 1 ? 1.6 : z === 1.6 ? 2.4 : 1))}
            title="Cycle timeline zoom"
          >
            <ZoomIn size={12} /> <span className="mono">{tlZoom}×</span>
          </button>
        </div>
      </div>

      {/* Scrollable Multi-Track Lanes */}
      <div className="mt-scroll">
        <div className="mt-labels">
          <div className="mt-lbl ruler-lbl">TIME</div>
          <div className="mt-lbl">TEXT</div>
          <div className="mt-lbl">VIDEO</div>
          <div className="mt-lbl">AUDIO</div>
          {musicName && <div className="mt-lbl music-lbl">MUSIC</div>}
        </div>

        <div className="mt-lanes-wrap">
          <div
            className="mt-lanes"
            ref={lanesRef}
            style={{ width: `${tlZoom * 100}%` }}
            onPointerDown={startScrubDrag}
          >
            {/* Timecode Ruler */}
            <div className="mt-ruler">
              {ticks.map((t, i) => (
                <span key={i} className="mono" style={{ left: `${(i / tickCount) * 100}%` }}>
                  {formatTimecode(t)}
                </span>
              ))}
            </div>

            {/* Text / Caption Track */}
            <div className="mt-lane text-lane">
              {textLayers.map((layer) => {
                const startPct = totalDuration > 0 ? Math.max(0, (layer.start / totalDuration) * 100) : 0
                const endPct = totalDuration > 0 ? Math.min(100, (layer.end / totalDuration) * 100) : 100
                const wPct = Math.max(3, endPct - startPct)
                return (
                  <button
                    key={layer.id}
                    type="button"
                    className={`tl-text-pill ${selectedTextId === layer.id ? 'active' : ''}`}
                    style={{ left: `${startPct}%`, width: `${wPct}%` }}
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelectText(layer.id)
                      onSeek(layer.start)
                    }}
                    title={`${layer.text} (${formatTimecode(layer.start)} → ${formatTimecode(layer.end)})`}
                  >
                    {layer.text || 'Caption'}
                  </button>
                )
              })}
            </div>

            {/* Video Filmstrip Track */}
            <div className="mt-lane video-lane">
              {segments.map((seg, idx) => {
                const leftPct = totalDuration > 0 ? (seg.tlStart / totalDuration) * 100 : 0
                const widthPct = totalDuration > 0 ? (seg.tlDuration / totalDuration) * 100 : 100
                const frameCount = Math.max(1, Math.min(10, Math.round((seg.tlDuration / Math.max(0.5, totalDuration)) * 12)))
                const isSelected = seg.id === selectedClipId
                return (
                  <div
                    key={seg.id}
                    className={`tl-clip ${isSelected ? 'selected' : ''} ${seg.freezeDuration ? 'freeze' : ''}`}
                    style={{ left: `${leftPct}%`, width: `${Math.max(1.5, widthPct)}%` }}
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelectClip(seg.id)
                    }}
                  >
                    <div className="tl-clip-frames">
                      {Array.from({ length: frameCount }, (_, fi) => {
                        const t = seg.freezeDuration
                          ? seg.start
                          : seg.start + ((fi + 0.5) / frameCount) * (seg.end - seg.start)
                        const src = pickThumbForTime(t)
                        return src ? <img key={fi} src={src} alt="" draggable={false} /> : <span key={fi} className="tl-frame-ph" />
                      })}
                    </div>
                    <span className="tl-clip-tag mono">
                      {seg.freezeDuration ? `FREEZE ${seg.freezeDuration.toFixed(1)}s` : `C${idx + 1} · ${seg.speed || 1}×`}
                    </span>
                    <div
                      className="clip-handle left"
                      onPointerDown={(e) => startTrimHandle(e, seg, 'start')}
                      title="Drag to trim clip start"
                    />
                    <div
                      className="clip-handle right"
                      onPointerDown={(e) => startTrimHandle(e, seg, 'end')}
                      title="Drag to trim clip end"
                    />
                  </div>
                )
              })}
            </div>

            {/* Video Audio Waveform Track */}
            <div className="mt-lane audio-lane">
              {waveform?.bars?.length ? (
                <div className="waveform-bars">
                  {waveform.bars.map((amp, i) => (
                    <i key={i} style={{ height: `${Math.round(amp * 88)}%` }} />
                  ))}
                </div>
              ) : (
                <span className="wave-empty mono">ORIGINAL AUDIO TRACK</span>
              )}
            </div>

            {/* Background Music Overlay Track */}
            {musicName && (
              <div className="mt-lane music-lane">
                {musicWaveform?.bars?.length ? (
                  <div className="waveform-bars music">
                    {musicWaveform.bars.map((amp, i) => (
                      <i key={i} style={{ height: `${Math.round(amp * 88)}%` }} />
                    ))}
                  </div>
                ) : null}
                <span className="music-chip mono">♪ {musicName}</span>
              </div>
            )}

            {/* Live Cyan Playhead */}
            <div className="mt-playhead" style={{ left: `${playheadPct}%` }} />
          </div>
        </div>
      </div>
    </div>
  )
}
