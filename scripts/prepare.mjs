import { readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import { favicon } from '../src/lib/favicon.ts'
import { inline } from '../src/lib/inline.ts'
import { prepareContent } from './content.mjs'

const entries = await prepareContent()
const json = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + '\n')
json('src/generated/local-posts.json', entries.filter(entry => !entry.external).map(entry => entry.id))

// Use the same frontmatter for the dev server and the CDN.
const redirects = [{ source: '/interviews', destination: '/#interviews', permanent: true }]
for (const { id, source } of entries) {
  if (source) redirects.push({ source: '/posts/' + id, destination: source, permanent: true })
}
json('vessel.config.json', { redirects, trailingSlash: 'always' })

const read = path => readFileSync('src/' + path, 'utf8')
const skyline = read('assets/skyline.svg')
const tokens = read('styles/tokens.css')
const portrait = await sharp('src/assets/portrait.webp').resize(60, 60).webp({ quality: 84 }).toBuffer()
const browser = {
  portrait: 'data:image/webp;base64,' + portrait.toString('base64'),
  skyline: skyline.replace(/^<svg[^>]*>|<\/svg>\s*$/g, ''),
  theme: inline(read('scripts/theme.js')),
  bay: inline(read('scripts/bay.js')),
  views: inline(read('scripts/views.js')),
}
writeFileSync('src/generated/browser.ts', Object.entries(browser).map(([key, value]) =>
  'export const ' + key + ' = ' + JSON.stringify(value) + '\n').join(''))

// Social previews always use the light palette, even in a dark client.
function lightColor(name) {
  const color = tokens.match(new RegExp(`--${name}:\\s*(#[a-f0-9]{6});`, 'i'))?.[1]
  if (!color) throw new Error(`Missing light color --${name}`)
  return color
}

async function shareCard(svg, file, offsetY = 0) {
  const { width, height } = await sharp(Buffer.from(svg)).metadata()
  const x = 600 - width * 2
  const y = 315 - height * 2 + offsetY
  const card = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <rect width="100%" height="100%" fill="${lightColor('paper')}"/>
    <g transform="translate(${x} ${y}) scale(4)" color="${lightColor('ink')}">${svg}</g>
  </svg>`
  await sharp(Buffer.from(card)).removeAlpha().png({ compressionLevel: 9 }).toFile(file)
}
// The skyline has two extra transparent rows above the drawing.
await shareCard(skyline, 'public/og.png', -4)
for (const { preview, external } of entries) {
  if (preview && !external) await shareCard(read('assets/' + preview.art + '.svg'), 'public/media/' + preview.art + '-og.png')
}
writeFileSync('public/favicon.png', await favicon(64))
writeFileSync('public/apple-touch-icon.png', await favicon(180))

// The ICO directory contains one entry per PNG size.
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
writeFileSync('public/favicon.ico', Buffer.concat([directory, ...images]))
