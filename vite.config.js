import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(function (_a) {
    var _b, _c, _d, _e, _f, _g;
    var mode = _a.mode;
    var env = loadEnv(mode, '.', 'VITE_');
    var url = (_c = (_b = env.VITE_SUPABASE_URL) === null || _b === void 0 ? void 0 : _b.trim()) !== null && _c !== void 0 ? _c : '';
    var key = (_e = (_d = env.VITE_SUPABASE_PUBLISHABLE_KEY) === null || _d === void 0 ? void 0 : _d.trim()) !== null && _e !== void 0 ? _e : '';
    var siteKey = (_g = (_f = env.VITE_TURNSTILE_SITE_KEY) === null || _f === void 0 ? void 0 : _f.trim()) !== null && _g !== void 0 ? _g : '';
    return {
        plugins: [react()],
        // Only emit these explicit public values. A misplaced Supabase secret is omitted.
        envPrefix: [],
        define: {
            'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url) ? url : ''),
            'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(/^sb_publishable_[A-Za-z0-9_-]+$/.test(key) ? key : ''),
            'import.meta.env.VITE_TURNSTILE_SITE_KEY': JSON.stringify(/^[0-9]x[A-Za-z0-9_-]+$/.test(siteKey) ? siteKey : ''),
        },
        build: { target: 'es2022', sourcemap: true },
    };
});
