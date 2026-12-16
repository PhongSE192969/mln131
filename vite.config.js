import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', 'VITE_');
    const url = env.VITE_SUPABASE_URL?.trim() ?? '';
    const key = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';
    const siteKey = env.VITE_TURNSTILE_SITE_KEY?.trim() ?? '';
    return {
        plugins: [react()],
        // Only emit these explicit public values. A misplaced Supabase secret is omitted.
        envPrefix: [],
        define: {
            'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url) ? url : ''),
            'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(/^sb_publishable_[A-Za-z0-9_-]+$/.test(key) ? key : ''),
            'import.meta.env.VITE_TURNSTILE_SITE_KEY': JSON.stringify(/^[0-9]x[A-Za-z0-9_-]+$/.test(siteKey) ? siteKey : ''),
        },
        build: {
            target: 'es2022',
            sourcemap: false,
            rollupOptions: {
                output: {
                    manualChunks(id) {
                        if (id.includes('/node_modules/phaser/'))
                            return 'phaser';
                        if (id.includes('/node_modules/@supabase/'))
                            return 'supabase';
                    },
                },
            },
        },
    };
});
