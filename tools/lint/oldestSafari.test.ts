// The lint refuses the built-ins that Safari 15.0, the oldest browser the app runs on, lacks, in the
// code the app ships, and leaves them to the tests and the tools, which Node runs.
import { resolve } from 'node:path';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint({ cwd: resolve(import.meta.dirname, '../..') });

const RULES = new Set([
	'no-restricted-syntax',
	'no-restricted-properties',
	'no-restricted-globals',
]);

/** The lines of `code` that the lint refuses for Safari 15.0, as the file `file`. */
async function refused(code: string, file: string): Promise<number[]> {
	const [result] = await eslint.lintText(code, { filePath: file });
	return (result?.messages ?? [])
		.filter(({ ruleId, message }) => RULES.has(ruleId ?? '') && message.includes('Safari 15.0'))
		.map(({ line }) => line);
}

const SHIPPED = [
	'apps/client/src/any.ts',
	'packages/ui/src/any.ts',
	'games/quiz/src/any.ts',
	'platform/web/src/any.ts',
];

const LAST_ITEM = [
	'export const last = (names: string[]) => names.at(-1);',
	"export const letter = 'abc'.at(0);",
	'export const maybe = (names?: string[]) => names?.at(-1);',
].join('\n');

describe('the lint, on the code the app ships', () => {
	it('refuses .at() with an index, as an array’s and a string’s', async () => {
		for (const file of SHIPPED) expect(await refused(LAST_ITEM, file), file).toEqual([1, 2, 3]);
	});

	it('refuses it in a component, its script and its markup', async () => {
		const component = [
			'<script lang="ts">',
			'\tconst { names }: { names: string[] } = $props();',
			'\tconst last = $derived(names.at(-1));',
			'</script>',
			'',
			'<p>{last} {names.at(0)}</p>',
		].join('\n');
		expect(await refused(component, 'apps/client/src/Any.svelte')).toEqual([3, 6]);
	});

	it('lets through an .at() that takes more than an index, as a ray’s', async () => {
		const code = 'export const point = (ray: Ray, target: Vector3) => ray.at(2, target);';
		expect(await refused(code, 'packages/plaza/src/any.ts')).toEqual([]);
	});

	it('refuses the other built-ins Safari 15.4 brought', async () => {
		const code = [
			"export const own = Object.hasOwn({ a: 1 }, 'a');",
			'export const copy = structuredClone({ a: 1 });',
			'export const found = [1, 2].findLast((n) => n > 1);',
			'export const where = [1, 2].findLastIndex((n) => n > 1);',
		].join('\n');
		expect(await refused(code, 'apps/client/src/any.ts')).toEqual([1, 2, 3, 4]);
	});
});

describe('the lint, on what Node runs', () => {
	it('leaves .at() to the tests, the tools and the build’s config', async () => {
		for (const file of [
			'apps/client/src/any.test.ts',
			'games/quiz/src/any.test.ts',
			'tools/perf/any.ts',
			'apps/client/vite.config.ts',
		]) {
			expect(await refused(LAST_ITEM, file), file).toEqual([]);
		}
	});
});
