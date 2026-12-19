import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const apiProxy = { '/v1': 'http://127.0.0.1:8000' }

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const apiUrl = (env.VITE_API_URL ?? '').trim().replace(/\/+$/, '')

  return {
    plugins: [react()],
    define: { __JAFFA_API_URL__: JSON.stringify(apiUrl) },
    server: { proxy: apiProxy },
    preview: { proxy: apiProxy },
  }
})
