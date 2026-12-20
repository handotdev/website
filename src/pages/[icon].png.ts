import type { APIRoute } from 'astro'
import { favicon } from '../lib/favicon'

export function getStaticPaths() {
  return [
    { params: { icon: 'favicon' }, props: { size: 64 } },
    { params: { icon: 'apple-touch-icon' }, props: { size: 180 } },
  ]
}

export const GET: APIRoute = async ({ props }) => {
  const png = await favicon(props.size)
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } })
}
