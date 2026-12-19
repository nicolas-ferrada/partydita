// The games only the dev environment's server plays yet: production's settings list none of them,
// as its server doesn't have them, and the test build and the dev server list none today, since
// Garabato en cadena, the last, plays everywhere now.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

const settingOf = (file: string): string | undefined =>
	parseEnv(readFileSync(join(ROOT, 'apps/client', file), 'utf8')).VITE_EXTRA_GAMES;

describe('the extra games', () => {
	it('are listed by no production build', () => {
		expect(settingOf('.env.production')).toBe('');
	});

	it('are listed by neither the test build nor the dev server today', () => {
		expect(settingOf('.env.test')).toBe('');
		expect(settingOf('.env.development')).toBe('');
	});
});
