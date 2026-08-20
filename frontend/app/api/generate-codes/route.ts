import { NextRequest, NextResponse } from 'next/server'
import QRCode from 'qrcode'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const code = searchParams.get('code')
  const type = searchParams.get('type') // 'qr' | 'barcode'
  const trackingUrl = searchParams.get('url')

  if (!code || !type) {
    return NextResponse.json({ error: 'Missing code or type' }, { status: 400 })
  }

  try {
    if (type === 'qr') {
      const qrData = trackingUrl || code
      const dataUrl = await QRCode.toDataURL(qrData, {
        width: 220,
        margin: 2,
        color: { dark: '#1e3a5f', light: '#FFFFFF' },
      })
      return NextResponse.json({ dataUrl })
    }

    if (type === 'barcode') {
      // Generate Code128 barcode as inline SVG — zero external dependency
      const svg = generateCode128SVG(code)
      const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
      return NextResponse.json({ dataUrl })
    }

    return NextResponse.json({ error: 'Invalid type' }, { status: 400 })
  } catch (error) {
    console.error('[generate-codes] Error:', error)
    return NextResponse.json({ error: 'Failed to generate code' }, { status: 500 })
  }
}

/**
 * Minimal Code128B SVG barcode generator (server-side, zero dependency).
 * Encodes alphanumeric ASCII printable characters (0x20–0x7E).
 */
function generateCode128SVG(text: string): string {
  // Code128B tables: each entry is a binary pattern (11 bits, 7 bars/spaces alternating)
  const CODE128B_TABLE: Record<number, string> = {
    32: '11011001100', 33: '11001101100', 34: '11001100110',
    35: '10010011000', 36: '10010001100', 37: '10001001100',
    38: '10011001000', 39: '10011000100', 40: '10001100100',
    41: '11001001000', 42: '11001000100', 43: '11000100100',
    44: '10110011100', 45: '10011011100', 46: '10011001110',
    47: '10111001100', 48: '10011101100', 49: '10011100110',
    50: '11001110010', 51: '11001011100', 52: '11001001110',
    53: '11011100100', 54: '11001110100', 55: '11101101110',
    56: '11101001100', 57: '11100101100', 58: '11100100110',
    59: '11101100100', 60: '11100110100', 61: '11100110010',
    62: '11011011000', 63: '11011000110', 64: '11000110110',
    65: '10100011000', 66: '10001011000', 67: '10001000110',
    68: '10110001000', 69: '10001101000', 70: '10001100010',
    71: '11010001000', 72: '11000101000', 73: '11000100010',
    74: '10110111000', 75: '10110001110', 76: '10001101110',
    77: '10111011000', 78: '10111000110', 79: '10001110110',
    80: '11101110110', 81: '11010001110', 82: '11000101110',
    83: '11011101000', 84: '11011100010', 85: '11011101110',
    86: '11101011000', 87: '11101000110', 88: '11100010110',
    89: '11101101000', 90: '11101100010', 91: '11100011010',
    92: '11101111010', 93: '11001000010', 94: '11110001010',
    95: '10100110000', 96: '10100001100', 97: '10010110000',
    98: '10010000110', 99: '10000101100', 100: '10000100110',
    101: '10110010000', 102: '10110000100', 103: '10011010000',
    104: '10011000010', 105: '10000110100', 106: '10000110010',
    107: '11000010010', 108: '11001010000', 109: '11110111010',
    110: '11000010100', 111: '10001111010', 112: '10100111100',
    113: '10010111100', 114: '10010011110', 115: '10111100100',
    116: '10011110100', 117: '10011110010', 118: '11110100100',
    119: '11110010100', 120: '11110010010', 121: '11011011110',
    122: '11011110110', 123: '11110110110', 124: '10101111000',
    125: '10100011110', 126: '10001011110',
  }

  const START_B = '11010010000'
  const STOP = '11000111010'
  const TERM = '11'

  // Build bars array
  let checksum = 104 // START B value
  let pattern = START_B

  for (let i = 0; i < text.length; i++) {
    const charCode = text.charCodeAt(i)
    const bars = CODE128B_TABLE[charCode]
    if (!bars) continue // skip unsupported chars
    const tableVal = charCode - 32   // table position (START_B = 104 already set)
    checksum += tableVal * (i + 1)
    pattern += bars
  }

  // Checksum character (mod 103)
  const checksumVal = checksum % 103
  // checksumVal maps: 0→space(32+32-32=32.. actually 0 maps to ' ')
  const checksumCharCode = checksumVal + 32
  pattern += CODE128B_TABLE[checksumCharCode] || '10000010010'

  pattern += STOP + TERM

  // Render SVG
  const barWidth = 2
  const height = 60
  const fontSize = 13
  const marginX = 10
  const totalBars = pattern.length
  const svgWidth = totalBars * barWidth + marginX * 2
  const svgHeight = height + fontSize + 14

  let bars = ''
  let x = marginX
  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i] === '1') {
      // Find run length
      let run = 0
      while (i + run < pattern.length && pattern[i + run] === '1') run++
      bars += `<rect x="${x}" y="4" width="${run * barWidth}" height="${height}" fill="#000"/>`
      x += run * barWidth
      i += run - 1
    } else {
      x += barWidth
    }
  }

  const labelX = svgWidth / 2
  const labelY = height + fontSize + 6

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}">
  <rect width="${svgWidth}" height="${svgHeight}" fill="#fff"/>
  ${bars}
  <text x="${labelX}" y="${labelY}" text-anchor="middle" font-family="monospace" font-size="${fontSize}" fill="#000">${text}</text>
</svg>`
}
