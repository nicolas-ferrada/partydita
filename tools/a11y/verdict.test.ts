import { describe, expect, it } from 'vitest';
import {
	broken,
	failing,
	fails,
	formatState,
	SHOWN_TARGETS,
	summarize,
	tally,
	byState,
	type Audit,
	type Finding,
} from './verdict.ts';

const finding = (rule: string, impact: Finding['impact'], targets = ['button']): Finding => ({
	rule,
	impact,
	help: `${rule}'s help`,
	targets,
});

const clean: Audit = {
	state: 'entry',
	look: '1280x720 en',
	problems: [],
	violations: [],
	incomplete: [],
};

const audit = (change: Partial<Audit>): Audit => ({ ...clean, ...change });

describe('which findings fail the check', () => {
	it('fails on a serious or a critical finding', () => {
		expect(fails(finding('button-name', 'critical'))).toBe(true);
		expect(fails(finding('color-contrast', 'serious'))).toBe(true);
	});

	it('lists a moderate or minor one, or one axe-core leaves unrated, without failing on it', () => {
		expect(fails(finding('region', 'moderate'))).toBe(false);
		expect(fails(finding('empty-heading', 'minor'))).toBe(false);
		expect(fails(finding('label', null))).toBe(false);
	});

	it('fails an audit by its violations, never by what axe-core left to review', () => {
		expect(failing(audit({ violations: [finding('button-name', 'critical')] }))).toBe(true);
		expect(failing(audit({ incomplete: [finding('color-contrast', 'serious')] }))).toBe(false);
		expect(failing(clean)).toBe(false);
	});

	it('takes a state that never showed, or that had problems, as broken', () => {
		expect(broken(audit({ error: 'Timeout 15000ms exceeded.' }))).toBe(true);
		expect(broken(audit({ problems: ['uncaught: boom'] }))).toBe(true);
		expect(broken(clean)).toBe(false);
	});
});

describe('a state as the report lists it', () => {
	it('lists nothing for a state clean in every look', () => {
		expect(formatState('entry', [clean, audit({ look: '390x844 es' })])).toEqual([]);
	});

	it('lists a rule once, with the looks it is in and every element, the failing ones first', () => {
		const lines = formatState('entry', [
			audit({
				violations: [finding('region', 'moderate'), finding('button-name', 'critical', ['#a'])],
			}),
			audit({ look: '390x844 es', violations: [finding('button-name', 'critical', ['#b'])] }),
		]);
		expect(lines).toEqual([
			'entry',
			"  FAIL critical button-name (every look): button-name's help",
			'      #a',
			'      #b',
			"  flag moderate region (1280x720 en): region's help",
			'      button',
		]);
	});

	it('lists what axe-core left to review after the findings', () => {
		const lines = formatState('entry', [
			audit({ incomplete: [finding('color-contrast', 'serious', ['h1'])] }),
		]);
		expect(lines).toEqual([
			'entry',
			"  review serious color-contrast (every look): color-contrast's help",
			'      h1',
		]);
	});

	it('says how many more elements there are past the first few', () => {
		const targets = Array.from({ length: SHOWN_TARGETS + 2 }, (_, index) => `#n${index}`);
		const lines = formatState('entry', [
			audit({ violations: [finding('list', 'serious', targets)] }),
		]);
		expect(lines).toHaveLength(2 + SHOWN_TARGETS + 1);
		expect(lines.at(-1)).toBe('      and 2 more');
	});

	it('says why a look did not play, and its problems', () => {
		const lines = formatState('room/leave', [
			audit({
				state: 'room/leave',
				error: 'Timeout 15000ms exceeded.',
				problems: ["a call the state doesn't answer: GET /api/me"],
			}),
		]);
		expect(lines).toEqual([
			'room/leave',
			"  1280x720 en: didn't play: Timeout 15000ms exceeded.",
			"  1280x720 en: a call the state doesn't answer: GET /api/me",
		]);
	});
});

describe('the run', () => {
	const failingEntry = audit({ violations: [finding('button-name', 'critical')] });
	const moderatePlaza = audit({ state: 'plaza', violations: [finding('region', 'moderate')] });

	it('counts each rule once per state, however many looks it is in', () => {
		const states = byState([
			failingEntry,
			{ ...failingEntry, look: '390x844 en' },
			moderatePlaza,
			audit({ state: 'profile', violations: [finding('button-name', 'critical')] }),
		]);
		expect(tally(states, (each) => each.violations)).toEqual([
			{ rule: 'button-name', impact: 'critical', states: 2 },
			{ rule: 'region', impact: 'moderate', states: 1 },
		]);
	});

	it('fails on a serious or critical finding, and passes with only moderate ones', () => {
		expect(summarize([failingEntry, moderatePlaza], false).ok).toBe(false);
		expect(summarize([moderatePlaza], false).ok).toBe(true);
	});

	it('names the states with a serious or critical finding', () => {
		const { lines } = summarize([failingEntry, moderatePlaza], false);
		expect(lines).toContain('States with a serious or critical finding: entry.');
	});

	it('only reports a serious or critical finding when asked to, without failing', () => {
		const { ok, lines } = summarize([failingEntry], true);
		expect(ok).toBe(true);
		expect(lines).toContain('States with a serious or critical finding, reported only: entry.');
	});

	it('fails on a state that did not play, even when it only reports', () => {
		const { ok, lines } = summarize([audit({ error: 'Timeout 15000ms exceeded.' })], true);
		expect(ok).toBe(false);
		expect(lines).toContain("States that didn't play as their data says: entry.");
	});
});
