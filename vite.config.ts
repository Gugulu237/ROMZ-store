import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 2016,
    strictPort: true, // Forces Vite to use exactly 2016
    open: true,       // Automatically opens the browser
    host: true,
  },
})
