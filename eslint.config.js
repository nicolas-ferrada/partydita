import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import svelte from 'eslint-plugin-svelte';
import ts from 'typescript-eslint';
import svelteConfig from './svelte.config.js';

// Safari fails one of several simultaneous imports of a module with a top-level await.
const noTopLevelAwait = 'No top-level await: Safari can fail to load a module that others share.';

export default defineConfig(
	// The agents' worktrees hold whole copies of the repo, and .wrangler/ holds Wrangler's bundles.
	globalIgnores(['**/dist/', '**/coverage/', '.claude/', '.wrangler/']),
	js.configs.recommended,
	ts.configs.recommended,
	svelte.configs.recommended,
	svelte.configs.prettier,
	{
		files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
		languageOptions: {
			parserOptions: { parser: ts.parser, extraFileExtensions: ['.svelte'], svelteConfig },
		},
		rules: {
			// svelte-check already reports undefined names, with the browser's globals and TypeScript's.
			'no-undef': 'off',
		},
	},
	{
		rules: {
			'no-restricted-imports': [
				'error',
				{
					name: 'svelte',
					importNames: ['createEventDispatcher'],
					message: 'Svelte 4 syntax: pass a callback prop instead.',
				},
			],
			'no-restricted-syntax': [
				'error',
				{ selector: 'AwaitExpression:not(:function AwaitExpression)', message: noTopLevelAwait },
				{
					selector: 'ForOfStatement[await=true]:not(:function ForOfStatement)',
					message: noTopLevelAwait,
				},
			],
		},
	},
);
