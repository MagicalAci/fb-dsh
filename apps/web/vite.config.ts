import react from '@vitejs/plugin-react'
import path from 'path'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3080,
    host: true,
  },
  define: {
    'import.meta.env.SUPABASE_URL': JSON.stringify('https://lmfftomdarsdrxosmwkj.supabase.co'),
    'import.meta.env.SUPABASE_ANON_KEY': JSON.stringify('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxtZmZ0b21kYXJzZHJ4b3Ntd2tqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcxMTczMzcsImV4cCI6MjEwMjY5MzMzN30.ktXdGfDcnsZI8sEx1zM6k0SkQ_JM48JAAkF5t40y20g'),
  },
})
