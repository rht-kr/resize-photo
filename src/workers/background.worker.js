import { AutoModel, AutoProcessor, RawImage } from '@huggingface/transformers'

const MODEL_ID = 'vikasghodke/bg-remover-512'
let modelPromise
let processorPromise

const report = (id, stage, progress, message) => self.postMessage({ id, stage, progress, message })

async function loadEngine(id) {
  if (!processorPromise) {
    processorPromise = AutoProcessor.from_pretrained(MODEL_ID, {
      progress_callback: (event) => {
        if (event.status === 'progress') {
          const percentage = event.total ? Math.round((event.loaded / event.total) * 100) : 0
          report(id, 'downloading', percentage, 'Downloading local neural model…')
        }
      },
    })
  }
  if (!modelPromise) {
    modelPromise = (async () => {
      const devices = self.navigator?.gpu ? ['webgpu', 'wasm'] : ['wasm']
      let lastError
      for (const device of devices) {
        try {
          return await AutoModel.from_pretrained(MODEL_ID, {
            device,
            dtype: 'q8',
            progress_callback: (event) => {
              if (event.status === 'progress') {
                const percentage = event.total ? Math.round((event.loaded / event.total) * 100) : 0
                report(id, 'downloading', percentage, 'Downloading local neural model…')
              }
            },
          })
        } catch (error) {
          lastError = error
        }
      }
      throw lastError || new Error('No supported AI runtime found in this browser.')
    })()
  }
  try {
    const [processor, model] = await Promise.all([processorPromise, modelPromise])
    return { processor, model }
  } catch (error) {
    processorPromise = undefined
    modelPromise = undefined
    throw error
  }
}

self.onmessage = async ({ data }) => {
  const { id, file } = data
  try {
    report(id, 'preparing', 5, 'Preparing image for neural segmentation…')
    const { processor, model } = await loadEngine(id)
    report(id, 'processing', 35, 'Isolating subject with AI…')

    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height), Math.sqrt(8_000_000 / (bitmap.width * bitmap.height)))
    const outputWidth = Math.max(1, Math.round(bitmap.width * scale))
    const outputHeight = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = new OffscreenCanvas(outputWidth, outputHeight)
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas unavailable in this browser.')
    context.drawImage(bitmap, 0, 0, outputWidth, outputHeight)
    bitmap.close()

    const image = await RawImage.fromBlob(await canvas.convertToBlob({ type: 'image/png' }))
    const { pixel_values } = await processor(image)
    const { output_image } = await model({ input_image: pixel_values })

    report(id, 'processing', 82, 'Refining alpha matte…')
    const maskTensor = output_image[0].sigmoid().mul(255).to('uint8')
    const maskRaw = RawImage.fromTensor(maskTensor)
    // Transfer compact mask so main thread can interactively adjust feather/threshold/bokeh instantly!
    const maskData = new Uint8Array(maskRaw.data)

    report(id, 'done', 100, 'Subject extracted.')
    self.postMessage(
      {
        id,
        done: true,
        width: outputWidth,
        height: outputHeight,
        maskWidth: maskRaw.width,
        maskHeight: maskRaw.height,
        maskData,
      },
      [maskData.buffer]
    )
  } catch (error) {
    self.postMessage({ id, error: error?.message || 'Background removal failed. Try another image or browser.' })
  }
}
