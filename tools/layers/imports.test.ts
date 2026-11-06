import { describe, expect, it } from 'vitest';
import { findImports } from './imports.ts';

describe('findImports in a script', () => {
	it('finds static imports, re-exports and import() of a fixed string, with their lines', () => {
		const source = [
			"import { a } from 'static';",
			"import 'side-effect';",
			"import type { T } from 'type-only';",
			"export * from 'export-all';",
			"export { b } from 'export-named';",
			'const lazy = () => import("dynamic");',
			'const template = import(`template`);',
			"type U = import('import-type').U;",
			'import {',
			'\tc,',
			"} from 'multi-line';",
		].join('\n');
		expect(findImports('src/x.ts', source)).toEqual([
			{ specifier: 'static', line: 1 },
			{ specifier: 'side-effect', line: 2 },
			{ specifier: 'type-only', line: 3 },
			{ specifier: 'export-all', line: 4 },
			{ specifier: 'export-named', line: 5 },
			{ specifier: 'dynamic', line: 6 },
			{ specifier: 'template', line: 7 },
			{ specifier: 'import-type', line: 8 },
			{ specifier: 'multi-line', line: 9 },
		]);
	});

	it('ignores comments, strings, computed import() and local exports', () => {
		const source = [
			"// import 'in-a-comment';",
			"/* import('in-a-block-comment') */",
			'const text = "import \'in-a-string\'";',
			'const name = "computed";',
			'import(name);',
			'import(`with-${name}`);',
			'export const x = 1;',
			'export { text };',
			"const glob = import.meta.glob('./games/*.ts');",
		].join('\n');
		expect(findImports('src/x.ts', source)).toEqual([]);
	});

	it('reads JavaScript and JSX files', () => {
		expect(findImports('x.js', "import a from 'a';\nexport default a;")).toEqual([
			{ specifier: 'a', line: 1 },
		]);
		expect(findImports('x.tsx', "import b from 'b';\nconst e = <div>{b}</div>;")).toEqual([
			{ specifier: 'b', line: 1 },
		]);
	});

	it('finds the CommonJS imports of .cjs and .cts files', () => {
		const cjs = "const a = require('a');\nconst name = 'b';\nrequire(name);";
		expect(findImports('x.cjs', cjs)).toEqual([{ specifier: 'a', line: 1 }]);
		expect(findImports('x.cts', "import c = require('c');")).toEqual([{ specifier: 'c', line: 1 }]);
	});
});

describe('findImports in a Svelte component', () => {
	it('finds the imports of every script, and import() in the markup, with their lines', () => {
		const source = [
			'<script module>',
			"\texport { shared } from './shared';",
			'</script>',
			'',
			'<script lang="ts" generics="T extends Map<string, number>">',
			"\timport Card from './Card.svelte';",
			'</script>',
			'',
			"{#await import('./Board.svelte') then board}",
			'\t<board.default />',
			'{/await}',
		].join('\n');
		expect(findImports('src/Game.svelte', source)).toEqual([
			{ specifier: './shared', line: 2 },
			{ specifier: './Card.svelte', line: 6 },
			{ specifier: './Board.svelte', line: 9 },
		]);
	});

	it('ignores comments and styles, but not a script holding comment-like text', () => {
		const source = [
			'<!-- <script>import "commented-out";</script> -->',
			"<!-- {#await import('also-commented-out')}{/await} -->",
			'<script>',
			"\tconst marker = '<!--';",
			"\timport after from 'after-the-marker';",
			'</script>',
			'<style>',
			"\t@import url('styles.css');",
			"\t.x { background: url(import('not-js')); }",
			'</style>',
		].join('\n');
		expect(findImports('src/X.svelte', source)).toEqual([
			{ specifier: 'after-the-marker', line: 5 },
		]);
	});
});
