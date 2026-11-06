import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { readWorkspace } from './workspace.ts';

let root = '';

function write(path: string, content: string): void {
	mkdirSync(dirname(join(root, path)), { recursive: true });
	writeFileSync(join(root, path), content);
}

beforeAll(() => {
	root = mkdtempSync(join(tmpdir(), 'layers-'));
	write('package.json', JSON.stringify({ workspaces: ['apps/*', 'packages/*', 'games/*'] }));
	write('apps/client/package.json', JSON.stringify({ name: '@partydita/client' }));
	write('apps/client/vite.config.ts', "import 'vite';");
	write('apps/client/src/App.svelte', '<script></script>');
	write('apps/client/index.html', '<script type="module" src="/src/index.ts"></script>');
	write('packages/core/package.json', JSON.stringify({ name: '@partydita/core' }));
	write('packages/core/src/a.ts', '');
	write('packages/core/src/deep/b.mjs', '');
	write('packages/core/README.md', '');
	write('packages/core/node_modules/x/index.js', '');
	write('packages/core/dist/index.js', '');
	write('packages/core/coverage/x.js', '');
	write('packages/core/.cache/x.js', '');
	write('packages/notes/todo.ts', '');
	write('tools/check.ts', '');
});

afterAll(() => {
	rmSync(root, { recursive: true, force: true });
});

describe('readWorkspace', () => {
	it("finds the root's workspace packages, by folder and name", () => {
		expect(readWorkspace(root).packages).toEqual([
			{ name: '@partydita/client', dir: 'apps/client' },
			{ name: '@partydita/core', dir: 'packages/core' },
		]);
	});

	it('reads the source files in each package, skipping installed and generated folders', () => {
		const { files } = readWorkspace(root);
		expect(files.map(({ path }) => path)).toEqual([
			'apps/client/src/App.svelte',
			'apps/client/vite.config.ts',
			'packages/core/src/a.ts',
			'packages/core/src/deep/b.mjs',
		]);
		expect(files[0]?.source).toBe('<script></script>');
	});
});
