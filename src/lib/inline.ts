import { transformSync } from 'esbuild'

// Compile at build time. Each page inlines only the behaviors it uses.
export const inline = (source: string) =>
  transformSync(source, { format: 'iife', minify: true, target: 'es2020' }).code
