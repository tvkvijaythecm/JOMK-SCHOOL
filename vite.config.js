import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [{
    name: 'campus-app-shell',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const worker = readFileSync(new URL('./src/campus-sw.js', import.meta.url), 'utf8')
      const assets = Object.keys(bundle).filter(path => path.startsWith('assets/')).sort()
      const shellFiles = ['./', 'manifest.webmanifest', 'campus-192.png', 'campus-512.png', ...assets]
      const buildVersion = createHash('sha256').update(worker + JSON.stringify(shellFiles)).digest('hex').slice(0, 16)
      this.emitFile({
        type: 'asset',
        fileName: 'campus-sw.js',
        source: `const buildVersion = ${JSON.stringify(buildVersion)};\nconst shellFiles = ${JSON.stringify(shellFiles)};\n${worker}`,
      })
    },
  }],
})
