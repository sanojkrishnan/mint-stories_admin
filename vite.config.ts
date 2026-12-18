import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// Bind the production content policy to the public API origin at build time.
export default defineConfig(({ mode }) => {
  const api = loadEnv(mode, process.cwd()).VITE_API_BASE_URL || '/api/v1'
  const origin = new URL(api, 'https://same-origin.invalid').origin
  const connect = origin === 'https://same-origin.invalid' ? "'self'" : "'self' " + origin
  const policy = [
    "default-src 'none'", "base-uri 'none'", "form-action 'none'", "script-src 'self'",
    "style-src 'self' 'unsafe-inline'", "img-src 'self' https: data: blob:", "font-src 'self' data:",
    "connect-src " + connect, "worker-src 'self' blob:",
  ].join('; ')
  return {
    plugins: [react(), tailwindcss(), {
      name: 'admin-security-policy',
      apply: 'build',
      // Insert before the entry script and stylesheet links.
      transformIndexHtml(html) {
        if (!origin.startsWith('https://')) throw new Error('Production admin API must use HTTPS')
        return html.replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="' +
          policy + '"><meta name="referrer" content="no-referrer">')
      },
    }],
  }
})
