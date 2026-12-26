import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Two pages: the landing page at / and the app at /app/
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  build: { rolldownOptions: { input: ['index.html', 'app/index.html'] } },
})
