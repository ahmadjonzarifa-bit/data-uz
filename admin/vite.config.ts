import adapter from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// Админка data.uz: отдельный сайт на Vercel. Страницы — в браузере (вход через Supabase),
// на сервере — только приёмник событий /api/collect.
export default defineConfig({
	envPrefix: ['VITE_', 'PUBLIC_'],
	plugins: [
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
			},
			adapter: adapter(),
			// приёмник /api/collect получает события с двух копий сайта — остальным сайтам POST запрещён
			csrf: { trustedOrigins: ['https://data-uz.vercel.app', 'https://ahmadjonzarifa-bit.github.io'] }
		})
	]
});
