import { useRef } from 'react'
import { X } from 'lucide-react'

export function VideoPreviewCanvas({
  canvasRef,
  onTogglePlay,
  drawnBoxesRef,
  selectedTextId,
  onSelectText,
  onMoveText,
  zoomScale,
  panX,
  panY,
  onPanChange,
  exporting,
  exportProgress,
  exportEta,
  onCancelExport,
}) {
  const dragRef = useRef(null)

  const handlePointerDown = (event) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const nx = (event.clientX - rect.left) / rect.width
    const ny = (event.clientY - rect.top) / rect.height

    // 1. Check if pointer hit a visible text caption layer (drag caption!)
    const boxes = drawnBoxesRef.current || []
    for (let i = boxes.length - 1; i >= 0; i -= 1) {
      const b = boxes[i]
      if (nx >= b.x - 0.02 && nx <= b.x + b.w + 0.02 && ny >= b.y - 0.02 && ny <= b.y + b.h + 0.02) {
        event.preventDefault()
        onSelectText(b.id)
        dragRef.current = {
          kind: 'text',
          id: b.id,
          startX: nx,
          startY: ny,
          moved: false,
          centerX: b.x + b.w / 2,
          centerY: b.y + b.h / 2,
        }
        const onMove = (e) => {
          const d = dragRef.current
          if (!d) return
          const cx = (e.clientX - rect.left) / rect.width
          const cy = (e.clientY - rect.top) / rect.height
          const dx = cx - d.startX
          const dy = cy - d.startY
          if (Math.abs(dx) > 0.005 || Math.abs(dy) > 0.005) d.moved = true
          onMoveText(
            d.id,
            Math.max(0.08, Math.min(0.92, d.centerX + dx)),
            Math.max(0.08, Math.min(0.92, d.centerY + dy))
          )
        }
        const onUp = () => {
          dragRef.current = null
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', onUp)
        }
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
        return
      }
    }

    // 2. If zoomed in (>1.01x), allow drag-to-pan video frame
    if (zoomScale > 1.01) {
      event.preventDefault()
      const startX = event.clientX
      const startY = event.clientY
      const initPanX = panX
      const initPanY = panY
      let moved = false
      const onMove = (e) => {
        const dx = (e.clientX - startX) / rect.width
        const dy = (e.clientY - startY) / rect.height
        if (Math.abs(dx) > 0.008 || Math.abs(dy) > 0.008) moved = true
        onPanChange(
          Math.max(-0.4, Math.min(0.4, initPanX + dx)),
          Math.max(-0.4, Math.min(0.4, initPanY + dy))
        )
      }
      const onUp = () => {
        if (!moved) onTogglePlay()
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
      }
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
      return
    }

    // 3. Otherwise clear text selection & toggle play/pause
    if (selectedTextId) onSelectText(null)
    onTogglePlay()
  }

  return (
    <div className="canvas-stage video-stage">
      <div className="video-canvas-wrap">
        <canvas
          ref={canvasRef}
          className="video-preview-canvas"
          onPointerDown={handlePointerDown}
          title={zoomScale > 1.01 ? 'Drag to pan · Click to play/pause · Drag captions to reposition' : 'Click to play/pause · Drag any caption to reposition'}
        />
        {exporting && (
          <div className="ai-progress-overlay">
            <div className="neural-ring" />
            <strong>Rendering multi-track video…</strong>
            <div className="overlay-bar"><span style={{ width: `${Math.max(4, exportProgress)}%` }} /></div>
            <small className="mono">
              {exportProgress}% {exportEta > 0 ? `· ETA ~${exportEta}s` : '· Finalizing…'}
            </small>
            <button type="button" className="tool-pill" onClick={onCancelExport}>
              <X size={12} /> Cancel Export
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
