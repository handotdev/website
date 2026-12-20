import type { APIRoute } from 'astro'
import { favicon } from '../lib/favicon'

// ICO stores a six-byte header, one directory record per size, then PNGs.
export const GET: APIRoute = async () => {
  const sizes = [16, 32, 48]
  const images = await Promise.all(sizes.map(favicon))
  const directory = Buffer.alloc(6 + 16 * images.length)
  directory.writeUInt16LE(1, 2)
  directory.writeUInt16LE(images.length, 4)
  let offset = directory.length
  images.forEach((image, index) => {
    const entry = 6 + 16 * index
    directory[entry] = directory[entry + 1] = sizes[index]
    directory.writeUInt16LE(1, entry + 4)
    directory.writeUInt16LE(32, entry + 6)
    directory.writeUInt32LE(image.length, entry + 8)
    directory.writeUInt32LE(offset, entry + 12)
    offset += image.length
  })
  const icon = Buffer.concat([directory, ...images])
  return new Response(new Uint8Array(icon), { headers: { 'Content-Type': 'image/x-icon' } })
}
