/**
 * Pure-JS Animated GIF89a Encoder (zero external dependencies).
 * Uses a fast 6x6x6 RGB cube + grayscale 256-color global palette and LZW compression.
 * Supports infinite looping for Photo-to-GIF, Camera Motion & Slideshow Maker.
 */

function buildWebPalette() {
  const palette = []
  // 216-color 6x6x6 RGB cube (indices 0..215)
  for (let r = 0; r < 6; r += 1) {
    for (let g = 0; g < 6; g += 1) {
      for (let b = 0; b < 6; b += 1) {
        palette.push([r * 51, g * 51, b * 51])
      }
    }
  }
  // 40-step grayscale ramp (indices 216..255) for smoother skin & skies
  for (let i = 0; i < 40; i += 1) {
    const v = Math.round((i / 39) * 255)
    palette.push([v, v, v])
  }
  return palette
}

const GLOBAL_PALETTE = buildWebPalette()

function quantizeFrame(rgbaData) {
  const pixelCount = rgbaData.length / 4
  const indexed = new Uint8Array(pixelCount)
  for (let i = 0; i < pixelCount; i += 1) {
    const p = i * 4
    const r = rgbaData[p]
    const g = rgbaData[p + 1]
    const b = rgbaData[p + 2]
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    if (max - min <= 14) {
      // Near-neutral -> grayscale ramp 216..255
      const lum = 0.299 * r + 0.587 * g + 0.114 * b
      indexed[i] = 216 + Math.min(39, Math.round((lum / 255) * 39))
    } else {
      const rq = Math.min(5, Math.round(r / 51))
      const gq = Math.min(5, Math.round(g / 51))
      const bq = Math.min(5, Math.round(b / 51))
      indexed[i] = rq * 36 + gq * 6 + bq
    }
  }
  return indexed
}

function lzwEncode(indexed, minCodeSize = 8) {
  const clearCode = 1 << minCodeSize
  const eofCode = clearCode + 1
  const out = []
  let curByte = 0
  let curBits = 0
  let codeSize = minCodeSize + 1
  let nextCode = eofCode + 1
  let dict = new Map()

  const writeCode = (code) => {
    curByte |= code << curBits
    curBits += codeSize
    while (curBits >= 8) {
      out.push(curByte & 0xff)
      curByte >>= 8
      curBits -= 8
    }
  }

  const reset = () => {
    dict = new Map()
    codeSize = minCodeSize + 1
    nextCode = eofCode + 1
  }

  writeCode(clearCode)
  if (indexed.length > 0) {
    let prefix = indexed[0]
    for (let i = 1; i < indexed.length; i += 1) {
      const k = indexed[i]
      const key = (prefix << 8) | k
      if (dict.has(key)) {
        prefix = dict.get(key)
      } else {
        writeCode(prefix)
        if (nextCode < 4096) {
          dict.set(key, nextCode)
          nextCode += 1
          if (nextCode > (1 << codeSize) && codeSize < 12) {
            codeSize += 1
          }
        } else {
          writeCode(clearCode)
          reset()
        }
        prefix = k
      }
    }
    writeCode(prefix)
  }
  writeCode(eofCode)
  if (curBits > 0) out.push(curByte & 0xff)
  return out
}

function pushU16(bytes, value) {
  bytes.push(value & 0xff, (value >> 8) & 0xff)
}

function pushString(bytes, str) {
  for (let i = 0; i < str.length; i += 1) bytes.push(str.charCodeAt(i))
}

function pushSubBlocks(bytes, data) {
  for (let i = 0; i < data.length; i += 255) {
    const chunk = data.slice(i, i + 255)
    bytes.push(chunk.length)
    for (let j = 0; j < chunk.length; j += 1) bytes.push(chunk[j])
  }
  bytes.push(0) // Block terminator
}

/**
 * Encode an array of RGBA Uint8ClampedArray frames into a looping GIF89a Uint8Array.
 * delayMs: frame duration in milliseconds (e.g. 90ms ≈ 11 fps).
 */
export function encodeAnimatedGif(width, height, framesRgba, delayMs = 90) {
  const bytes = []
  const delayCentisec = Math.max(2, Math.round(delayMs / 10))

  // Header
  pushString(bytes, 'GIF89a')
  // Logical Screen Descriptor
  pushU16(bytes, width)
  pushU16(bytes, height)
  bytes.push(0xf7, 0x00, 0x00) // Global color table (256 colors), bg=0, aspect=0

  // Global Color Table (256 * 3 bytes)
  for (let i = 0; i < 256; i += 1) {
    const [r, g, b] = GLOBAL_PALETTE[i]
    bytes.push(r, g, b)
  }

  // Netscape 2.0 Infinite Loop Application Extension
  bytes.push(0x21, 0xff, 0x0b)
  pushString(bytes, 'NETSCAPE2.0')
  bytes.push(0x03, 0x01, 0x00, 0x00, 0x00)

  for (const rgba of framesRgba) {
    // Graphic Control Extension
    bytes.push(0x21, 0xf9, 0x04, 0x04)
    pushU16(bytes, delayCentisec)
    bytes.push(0x00, 0x00)

    // Image Descriptor
    bytes.push(0x2c)
    pushU16(bytes, 0)
    pushU16(bytes, 0)
    pushU16(bytes, width)
    pushU16(bytes, height)
    bytes.push(0x00) // No local color table

    // Image Data
    bytes.push(8) // LZW minimum code size
    const indexed = quantizeFrame(rgba)
    const compressed = lzwEncode(indexed, 8)
    pushSubBlocks(bytes, compressed)
  }

  bytes.push(0x3b) // GIF Trailer
  return new Uint8Array(bytes)
}
