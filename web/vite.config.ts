import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // loadEnv lê os arquivos .env* e as variáveis do processo
  // (ex.: VITE_PROXY_TARGET=http://localhost:5299 npm run dev).
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const proxyTarget = env.VITE_PROXY_TARGET || 'http://localhost:5290'

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    build: {
      rolldownOptions: {
        output: {
          // Separa React/Router (mudam pouco) do código da aplicação, melhorando o cache do navegador.
          codeSplitting: {
            groups: [
              { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ },
            ],
          },
        },
      },
    },
    server: {
      port: 5173,
      // Em dev, /api é repassado para a API .NET — assim não dependemos de CORS.
      proxy: {
        '/api': { target: proxyTarget, changeOrigin: true },
      },
    },
  }
})
