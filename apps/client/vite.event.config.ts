// The build of an event's page, apart from the client's and after it: into the same folder, which it
// adds to and never empties, so that both are published together while neither carries the other's code.
import { defineConfig, mergeConfig } from 'vite';
import client, { pageHead, sveltePlugin } from './vite.config.ts';

export default defineConfig((env) => {
	const { build, ...rest } = client(env);
	return mergeConfig(
		// Without the client's own files: its version, which an open page compares with its own, and the
		// Android app's.
		{ ...rest, plugins: [sveltePlugin(), pageHead()], publicDir: false },
		{
			build: {
				target: build?.target,
				assetsInlineLimit: build?.assetsInlineLimit,
				chunkSizeWarningLimit: Number.POSITIVE_INFINITY,
				emptyOutDir: false,
				rolldownOptions: { input: 'event/index.html' },
			},
		},
	);
});
