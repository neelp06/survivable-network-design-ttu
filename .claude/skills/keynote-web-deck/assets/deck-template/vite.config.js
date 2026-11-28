import { defineConfig } from 'vite';
// For GitHub Pages set base to '/<repo-name>/'; '/' for any other host.
export default defineConfig({ base: process.env.DECK_BASE || '/' });
