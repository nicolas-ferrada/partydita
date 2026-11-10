// Each achievement's icon: one of its own for every achievement the protocol lists, a trophy for
// one this app doesn't know, each a path of Material Icons' round set, whose license is beside them.
/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs';
import { ACHIEVEMENTS } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { achievementIcon } from './achievementIcons';

/** A path's shape: drawing commands and their numbers, from a first move. */
const PATH = /^[Mm][\d\s.,MmLlHhVvCcSsQqTtAaZz-]+$/;

describe('the achievements’ icons', () => {
	it('give every achievement the protocol lists an icon of its own, none of them the trophy', () => {
		const icons = ACHIEVEMENTS.map(({ id }) => achievementIcon(id));
		for (const [index, icon] of icons.entries())
			expect(icon, ACHIEVEMENTS[index]?.id).toMatch(PATH);
		expect(new Set(icons).size).toBe(ACHIEVEMENTS.length);
		expect(icons).not.toContain(achievementIcon('newer_one'));
	});

	it('give one this app doesn’t know the trophy', () => {
		expect(achievementIcon('newer_one')).toMatch(PATH);
		expect(achievementIcon('another_one')).toBe(achievementIcon('newer_one'));
	});

	it('have the set’s license beside them', () => {
		const license = new URL('material-icons-license.txt', import.meta.url);
		expect(existsSync(license)).toBe(true);
		expect(readFileSync(license, 'utf8')).toContain('Apache License');
	});
});
