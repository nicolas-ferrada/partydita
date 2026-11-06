/** @type {import('@sveltejs/vite-plugin-svelte').SvelteConfig} */
export default {
	compilerOptions: {
		// Runes only: Svelte 4 syntax fails to compile in this repo's components, but libraries in
		// node_modules keep compiling the way they were written.
		runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true),
	},
};
