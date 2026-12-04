import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		sveltekit({
			preprocess: vitePreprocess(),
			adapter: adapter({
				pages: '../internal/web/static',
				assets: '../internal/web/static',
				fallback: 'index.html'
			}),
			paths: { base: '' }
		})
	],
	server: { port: 5173, proxy: { '/api': 'http://localhost:3000' } },
	build: { emptyOutDir: true }
});
