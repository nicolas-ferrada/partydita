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

const restrictedSyntax = [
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
		selector: "CallExpression[callee.property.name='setAttribute'][arguments.0.value='style']",
		message: noSetStyleAttribute,
	},
];

// Safari 15.0 is the oldest browser the app runs on, and these built-ins came in Safari 15.4, so a
// page that calls one fails there. The build lowers syntax, never a missing method, and TypeScript's
// ES2022 lib lets most of them through. The tests and the tools run in Node, which has them all.
const safari15 = (instead) =>
	`Safari 15.0, the oldest browser the app runs on, lacks it: ${instead}`;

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
			'no-restricted-syntax': ['error', ...restrictedSyntax],
		},
	},
	{
		files: ['{apps,platform,packages,games}/*/src/**'],
		ignores: ['**/*.test.ts'],
		rules: {
			'no-restricted-syntax': [
				'error',
				...restrictedSyntax,
				// An array's or a string's. Three's rays, and the plaza's own, take more than the index.
				{
					selector: "CallExpression[callee.property.name='at'][arguments.length=1]",
					message: safari15('read the item by its index, as list[list.length - 1].'),
				},
			],
			'no-restricted-properties': [
				'error',
				{
					object: 'Object',
					property: 'hasOwn',
					message: safari15('use Object.prototype.hasOwnProperty.call(object, key).'),
				},
				{ property: 'findLast', message: safari15('walk the list from its end.') },
				{ property: 'findLastIndex', message: safari15('walk the list from its end.') },
			],
			'no-restricted-globals': [
				'error',
				{ name: 'structuredClone', message: safari15('copy the value by hand.') },
			],
		},
	},
);
