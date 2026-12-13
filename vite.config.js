import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Libraries in their own files: they change rarely, so browsers keep them cached
// between deploys while the app code (which changes often) is downloaded again.
const VENDOR_CHUNKS = [
  ['react', /[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler|@remix-run)[\\/]/],
  ['antd', /[\\/]node_modules[\\/](antd|@ant-design|@rc-component|rc-[^\\/]+|@babel[\\/]runtime|dayjs)[\\/]/],
]

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Rollup's CommonJS helper is needed by React itself; keeping it in the react
          // chunk avoids a react <-> antd import cycle between chunks
          if (id.includes('commonjsHelpers')) return 'react'
          if (!id.includes('node_modules')) return undefined
          const match = VENDOR_CHUNKS.find(([, pattern]) => pattern.test(id))
          return match ? match[0] : 'vendor'
        },
      },
    },
  },
})
