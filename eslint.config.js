import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import svelte from 'eslint-plugin-svelte';
import ts from 'typescript-eslint';
import svelteConfig from './svelte.config.js';

// Safari fails one of several simultaneous imports of a module with a top-level await.
const noTopLevelAwait = 'No top-level await: Safari can fail to load a module that others share.';

// Discord's CSP refuses a style attribute, so a style written as one never applies. A style in the
// markup that holds an expression is fine: Svelte sets it through the element's style object.
const noStyleAttribute =
	"Discord's CSP refuses a style attribute: use a class, or a style: directive, which Svelte sets through the element's style object.";
const noSetStyleAttribute =
	"Discord's CSP refuses a style attribute: set the style through the element's style object, or a class.";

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
				{
					selector: "SvelteAttribute[key.name='style']:not(:has(SvelteMustacheTag))",
					message: noStyleAttribute,
				},
				{
					selector:
						"CallExpression[callee.property.name='setAttribute'][arguments.0.value='style']",
					message: noSetStyleAttribute,
				},
			],
		},
	},
);
