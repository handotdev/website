import sharp from 'sharp'

const circle = (size: number) => Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="50%" cy="50%" r="50%" fill="white"/></svg>`,
)

// The 460px GitHub original has square corner marks outside the white rim.
// Keep the actual artwork. Clear those corners before downsampling so they
// cannot bleed into the edge of the small icons.
const artwork = sharp('src/assets/github-avatar.png')
  .extract({ left: 10, top: 10, width: 440, height: 440 })
  .composite([{ input: circle(440), blend: 'dest-in' }])
  .png().toBuffer()

export async function favicon(size: number) {
  return sharp(await artwork)
    .flatten({ background: '#fff' })
    .resize(size, size)
    .composite([{ input: circle(size), blend: 'dest-in' }])
    .png({ compressionLevel: 9 }).toBuffer()
}
