import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { execSync } from 'node:child_process'

// Версия сборки видна на странице «Источники»: так жюри и команда понимают, какая версия на сайте.
// Render передаёт хеш коммита в RENDER_GIT_COMMIT.
function commit(): string {
  if (process.env.RENDER_GIT_COMMIT) return process.env.RENDER_GIT_COMMIT.slice(0, 7)
  try { return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch { return 'local' }
}

export default defineConfig({
  plugins: [react()],
  define: {
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    __COMMIT__: JSON.stringify(commit()),
  },
  build: {
    chunkSizeWarningLimit: 700,
    // Код понимают и старые встроенные браузеры Android 7–9 (WebView/Chrome 74+): новый синтаксис
    // вроде ??= и ?. переводится в старый. Без этого на таких телефонах был пустой экран.
    target: ['es2019', 'chrome74', 'safari13', 'firefox68', 'edge79'],
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'scripts/**/*.test.mjs'],
  },
})
