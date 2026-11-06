import { describe, expect, it } from 'vitest';
import { resolveImport, type Package } from './resolve.ts';

const packages: Package[] = [
	{ name: '@partydita/core', dir: 'packages/core' },
	{ name: '@partydita/client', dir: 'apps/client' },
];

const from = 'apps/client/src/index.ts';

describe('resolveImport', () => {
	it('places a workspace name, with or without a subpath, in its package', () => {
		const core = { kind: 'package', name: '@partydita/core', dir: 'packages/core' };
		expect(resolveImport(from, '@partydita/core', packages)).toEqual(core);
		expect(resolveImport(from, '@partydita/core/src/clamp.ts', packages)).toEqual(core);
	});

	it('places a relative path in the package it lands in', () => {
		expect(resolveImport(from, './App.svelte', packages)).toMatchObject({ dir: 'apps/client' });
		expect(resolveImport(from, '../../../packages/core/src/x.ts', packages)).toMatchObject({
			dir: 'packages/core',
		});
	});

	it('names the npm module of a bare specifier, keeping its scope and dropping its subpath', () => {
		expect(resolveImport(from, 'three/addons/x.js', packages)).toEqual({
			kind: 'module',
			name: 'three',
		});
		expect(resolveImport(from, '@capacitor/app/dist/x.js', packages)).toEqual({
			kind: 'module',
			name: '@capacitor/app',
		});
		expect(resolveImport(from, 'node:fs', packages)).toEqual({ kind: 'module', name: 'node:fs' });
	});

	it('names the npm module that a path into node_modules reaches', () => {
		expect(resolveImport(from, '../../../node_modules/three/build/x.js', packages)).toEqual({
			kind: 'module',
			name: 'three',
		});
		expect(resolveImport(from, '../node_modules/@discord/embedded-app-sdk/x.js', packages)).toEqual(
			{ kind: 'module', name: '@discord/embedded-app-sdk' },
		);
	});

	it('leaves outside every package a path that lands nowhere, or starts at a root', () => {
		expect(resolveImport(from, '../../../tools/x.ts', packages)).toEqual({ kind: 'outside' });
		expect(resolveImport(from, '../../../../elsewhere/x.ts', packages)).toEqual({
			kind: 'outside',
		});
		expect(resolveImport(from, '/src/x.ts', packages)).toEqual({ kind: 'outside' });
	});

	it("doesn't take a folder whose name only starts like a package's", () => {
		expect(resolveImport(from, '../../../packages/core-extra/x.ts', packages)).toEqual({
			kind: 'outside',
		});
	});
});
