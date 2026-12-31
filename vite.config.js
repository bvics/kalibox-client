import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'

/*
| Gumagawa ng dist/sw.js mula sa sw-template.js, kasama ang listahan
| ng lahat ng files ng build (para gumana ang app kahit offline).
*/
function serviceWorker () {
  return {
    name: 'kalibox-service-worker',
    apply: 'build',
    generateBundle (_, bundle) {
      // Top-level files lang
      const publicFiles = readdirSync(new URL('./public', import.meta.url), { withFileTypes: true })
        .filter(d => d.isFile()).map(d => d.name)
      const files = ['/index.html', ...publicFiles.map(f => `/${f}`), ...Object.keys(bundle).map(f => `/${f}`)]
        .filter((f, i, a) => a.indexOf(f) === i && !f.endsWith('.map') && !/\/(bg|gabay)-.*\.webp$/.test(f)) // malaki ang backgrounds at larawan ng gabay: kinukuha lang kapag kailangan
      const version = createHash('sha256').update(files.join('|')).digest('hex').slice(0, 12)
      const source = readFileSync(new URL('./sw-template.js', import.meta.url), 'utf8')
        .replace('__VERSION__', version)
        .replace('__PRECACHE__', JSON.stringify(files, null, 2))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    }
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [vue(), tailwindcss(), serviceWorker()],
    server: {
      port: 5175,
      fs: { allow: ['..'] },
      proxy: {
        '/api': { target: env.VITE_PROXY_TARGET || 'http://localhost:5070', changeOrigin: true }
      }
    },
    preview: {
      port: 4175,
      proxy: {
        '/api': { target: env.VITE_PROXY_TARGET || 'http://localhost:5070', changeOrigin: true }
      }
    }
  }
})
