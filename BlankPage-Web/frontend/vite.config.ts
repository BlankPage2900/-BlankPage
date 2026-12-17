import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react(), {
    name: 'blankpage-release-revision',
    apply: 'build',
    transformIndexHtml() {
      const runtime = globalThis as typeof globalThis & { process?: {env: Record<string,string|undefined>} }
      const commit = runtime.process?.env.RENDER_GIT_COMMIT
      if (!commit) return []
      if (!/^[0-9a-f]{40}$/.test(commit)) throw Error('Invalid build revision')
      return [{tag:'meta', attrs:{name:'blankpage-revision',content:commit}, injectTo:'head'}]
    },
  }],
  server: {
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
})
