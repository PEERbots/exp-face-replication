import { defineConfig, searchForWorkspaceRoot } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      react: path.resolve(__dirname, './node_modules/react'),
      'react-dom': path.resolve(__dirname, './node_modules/react-dom'),
      '@vizij/render': path.resolve(__dirname, './node_modules/@vizij/render'),
    },
    dedupe: ['react', 'react-dom', 'zustand', '@vizij/render'],
  },
  assetsInclude: ['**/*.glb', '**/*.gltf', '**/*.bin', '**/*.wasm'],
  server: {
    fs: {
      strict: false,
      allow: [
        searchForWorkspaceRoot(process.cwd()),
      ],
    },
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'credentialless',
    },
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'zustand'],
    exclude: ['@dimforge/rapier3d-compat', '@vizij/orchestrator-wasm', '@vizij/node-graph-wasm'],
  },
  build: {
    assetsInlineLimit: 0, // Ensure GLB binaries are emitted as standalone files rather than base64 inlined
  }
});
