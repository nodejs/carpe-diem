import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// Resolve the kit's directory imports to explicit JS files in both dev and production.
const uiAliases = Object.fromEntries(
  ['Badge', 'BaseButton', 'Modal', 'Select', 'Skeleton'].map(name => [
    `#ui/Common/${name}`,
    `@node-core/ui-components/Common/${name}/index.js`
  ])
)

export default defineConfig({
  base: './',
  publicDir: false,
  server: {
    allowedHosts: ['.plt.local'],
    fs: {
      // Shared modules and the roster live outside the client root.
      allow: [fileURLToPath(new URL('../..', import.meta.url))]
    }
  },
  resolve: { alias: uiAliases },
  plugins: [tailwindcss()],
  optimizeDeps: { esbuildOptions: { alias: uiAliases } }
})
