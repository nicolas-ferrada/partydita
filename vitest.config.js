import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		include: ['{apps,platform,packages,games}/*/src/**/*.test.ts', 'tools/**/*.test.ts'],
	},
});
