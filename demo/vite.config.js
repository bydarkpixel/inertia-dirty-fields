import react from '@vitejs/plugin-react';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import { inertiaServer } from './server.js';

export default defineConfig({
    root: import.meta.dirname,
    plugins: [vue(), react(), inertiaServer()],
    optimizeDeps: {
        include: ['vue', '@inertiajs/vue3', 'react', 'react-dom/client', '@inertiajs/react', 'es-toolkit'],
    },
    server: { host: '127.0.0.1', port: 4174, strictPort: true },
});
