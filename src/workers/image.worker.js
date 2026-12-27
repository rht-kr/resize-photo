const encode = (canvas, mime, quality) => canvas.convertToBlob({ type: mime, quality })

self.onmessage = async (event) => {
  const { id, file, width, height, mime, quality, targetBytes, rotation = 0, flipH = false, flipV = false, cropRatio = 0, filter = 'none' } = event.data
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
    let outputWidth = width
    let outputHeight = height
    let blob
    for (let scaleAttempt = 0; scaleAttempt < 16; scaleAttempt += 1) {
      const canvas = new OffscreenCanvas(outputWidth, outputHeight)
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Could not create a canvas context.')
      if (mime === 'image/jpeg') {
        context.fillStyle = '#fff'
        context.fillRect(0, 0, outputWidth, outputHeight)
      }
      const normalizedRotation = ((rotation % 360) + 360) % 360
      const swapped = normalizedRotation === 90 || normalizedRotation === 270
      const virtualWidth = swapped ? outputHeight : outputWidth
      const virtualHeight = swapped ? outputWidth : outputHeight
      let cropX = 0; let cropY = 0; let cropWidth = bitmap.width; let cropHeight = bitmap.height
      if (cropRatio) {
        if (bitmap.width / bitmap.height > cropRatio) {
          cropWidth = bitmap.height * cropRatio
          cropX = (bitmap.width - cropWidth) / 2
        } else {
          cropHeight = bitmap.width / cropRatio
          cropY = (bitmap.height - cropHeight) / 2
        }
      }
      context.save()
      context.filter = filter
      context.translate(outputWidth / 2, outputHeight / 2)
      context.rotate((normalizedRotation * Math.PI) / 180)
      context.scale(flipH ? -1 : 1, flipV ? -1 : 1)
      context.drawImage(bitmap, cropX, cropY, cropWidth, cropHeight, -virtualWidth / 2, -virtualHeight / 2, virtualWidth, virtualHeight)
      context.restore()
      if (targetBytes && mime !== 'image/png') {
        let low = 0.03
        let high = 0.98
        let best = null
        for (let i = 0; i < 12; i += 1) {
          const current = (low + high) / 2
          const candidate = await encode(canvas, mime, current)
          if (candidate.type !== mime) throw new Error(`This browser cannot export ${mime.replace('image/', '').toUpperCase()}.`)
          if (candidate.size <= targetBytes) { best = candidate; low = current }
          else high = current
        }
        blob = best
      } else {
        blob = await encode(canvas, mime, targetBytes ? 0.9 : quality)
        if (blob.type !== mime) throw new Error(`This browser cannot export ${mime.replace('image/', '').toUpperCase()}.`)
      }
      if (!targetBytes || blob?.size <= targetBytes) {
        bitmap.close()
        self.postMessage({ id, blob, width: outputWidth, height: outputHeight })
        return
      }
      outputWidth = Math.max(1, Math.floor(outputWidth * 0.82))
      outputHeight = Math.max(1, Math.floor(outputHeight * 0.82))
    }
    throw new Error('Could not reach that file size. Try a larger target size.')
  } catch (error) {
    bitmap?.close()
    self.postMessage({ id, error: error.message || 'Could not process this image.' })
  }
}
