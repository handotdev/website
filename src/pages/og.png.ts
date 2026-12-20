import type { APIRoute } from 'astro'
import sharp from 'sharp'
import skyline from '../assets/skyline.svg?raw'
import tokens from '../styles/tokens.css?raw'

// Social previews always use the light palette, even in a dark client.
function lightColor(name: 'paper' | 'ink') {
  const color = tokens.match(new RegExp(`--${name}:\\s*(#[a-f0-9]{6});`, 'i'))?.[1]
  if (!color) throw new Error(`Missing light color --${name}`)
  return color
}

export const GET: APIRoute = async () => {
  // At 4× the 125px drawing fits inside a centered square with 65px to spare
  // on either side. Center the visible pixels vertically (rows 3 through 28).
  const card = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <rect width="100%" height="100%" fill="${lightColor('paper')}"/>
    <g transform="translate(350 251) scale(4)" color="${lightColor('ink')}">${skyline}</g>
  </svg>`
  const png = await sharp(Buffer.from(card)).removeAlpha().png({ compressionLevel: 9 }).toBuffer()
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } })
}
