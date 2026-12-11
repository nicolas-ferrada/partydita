import { describe, expect, it } from 'vitest';
import { fails } from './verdict.ts';
import {
	askedFirst,
	footFindings,
	layerFindings,
	motionFindings,
	padFindings,
	padWanted,
	tabFindings,
	WALK_RULES,
	zoomFindings,
	type LayerWalk,
	type TabStop,
	type TabWalk,
} from './walkFindings.ts';
import type { Control, LayerReading } from './walker.ts';

const control = (key: string, what = `button "${key}"`): Control => ({ key, what });

const stop = (key: string, change: Partial<TabStop> = {}): TabStop => ({
	...control(key),
	name: key,
	onScreen: true,
	coveredBy: null,
	looks: 'ringed',
	leftLooks: 'plain',
	...change,
});

const walk = (change: Partial<TabWalk> = {}): TabWalk => ({
	controls: [control('a'), control('b')],
	stops: [stop('a'), stop('b')],
	cycled: true,
	...change,
});

const rules = (findings: { rule: string }[]) => findings.map(({ rule }) => rule);

describe('the Tab walk', () => {
	it('finds nothing where Tab reaches every control, each named, ringed, in sight', () => {
		expect(tabFindings(walk())).toEqual([]);
	});

	it('lists the controls Tab never reached', () => {
		const findings = tabFindings(walk({ stops: [stop('a')] }));
		expect(findings).toEqual([
			{
				rule: 'tab-reach',
				impact: 'serious',
				help: WALK_RULES['tab-reach'],
				targets: ['button "b"'],
			},
		]);
	});

	it('says when Tab never came back round', () => {
		expect(rules(tabFindings(walk({ cycled: false })))).toEqual(['tab-cycle']);
	});

	it('lists a stop with no name, none of a focus indicator, out of sight or covered', () => {
		const findings = tabFindings(
			walk({
				stops: [
					stop('a', { name: ' ', looks: 'plain' }),
					stop('b', { onScreen: false, coveredBy: 'div.bar' }),
				],
			}),
		);
		expect(findings.map(({ rule, targets }) => [rule, targets])).toEqual([
			['focus-name', ['button "a"']],
			['focus-indicator', ['button "a"']],
			['focus-on-screen', ['button "b"']],
			['focus-covered', ['button "b" under div.bar']],
		]);
	});

	it("doesn't judge the indicator of a stop it never saw left", () => {
		expect(tabFindings(walk({ stops: [stop('a', { leftLooks: null }), stop('b')] }))).toEqual([]);
	});

	it('names each control once, as a radio group Tab stops on once', () => {
		const radios = [control('radio:volume', 'input "Off"'), control('radio:volume', 'input "Low"')];
		const findings = tabFindings(walk({ controls: radios, stops: [] }));
		expect(findings[0]?.targets).toEqual(['input "Off"', 'input "Low"']);
		expect(padWanted(walk({ controls: radios, stops: [] }))).toEqual([radios[0]]);
	});

	it('fails the check with every finding', () => {
		const findings = tabFindings(walk({ stops: [], cycled: false }));
		expect(findings.length).toBeGreaterThan(0);
		expect(findings.every(fails)).toBe(true);
	});
});

describe("the d-pad's walk", () => {
	it('finds nothing where it reaches what Tab and the page have', () => {
		expect(padFindings(walk(), [control('b'), control('a')])).toEqual([]);
	});

	it('lists what it missed, and what it reached that Tab never did', () => {
		const tab = walk({ controls: [control('a')], stops: [stop('a'), stop('c')] });
		const findings = padFindings(tab, [control('a'), control('d')]);
		expect(rules(findings)).toEqual(['pad-reach']);
		expect(findings[0]?.targets).toEqual(['button "c"', 'button "d" (not by Tab)']);
	});
});

describe('closing the top layer', () => {
	const reading = (change: Partial<LayerReading> = {}): LayerReading => ({
		layers: 1,
		settledShows: true,
		onOpener: false,
		onSettled: true,
		focus: 'button "Cancel"',
		...change,
	});
	const closedReading = reading({ layers: 0, settledShows: false, onOpener: true });
	const layer = (change: Partial<LayerWalk>): LayerWalk => ({
		opener: 'button.gear "Settings"',
		settled: reading(),
		escape: closedReading,
		...change,
	});

	it('finds nothing where Escape and B close it, back on its opener, and A opens it again', () => {
		expect(layerFindings(layer({ a: reading(), b: closedReading }))).toEqual([]);
	});

	it('takes a layer inside a screen as closed once what took the focus is gone', () => {
		const screen = reading({ layers: 2 });
		const confirmation = layer({
			settled: screen,
			escape: { ...screen, settledShows: false, onOpener: true },
		});
		expect(layerFindings(confirmation)).toEqual([]);
	});

	it('finds Escape that leaves the focus elsewhere, or the layer open', () => {
		expect(rules(layerFindings(layer({ escape: { ...closedReading, onOpener: false } })))).toEqual([
			'layer-escape',
		]);
		const stillOpen = { ...closedReading, layers: 1, settledShows: true };
		expect(rules(layerFindings(layer({ escape: stillOpen })))).toEqual(['layer-escape']);
	});

	it("takes a layer that never took the focus as closed only where it's gone", () => {
		const settled = reading({ onOpener: true, focus: 'button.gear "Settings"' });
		const stayed = layer({ settled, escape: { ...settled, settledShows: true } });
		expect(rules(layerFindings(stayed))).toEqual(['layer-escape']);
		expect(layerFindings(layer({ settled, escape: { ...settled, layers: 0 } }))).toEqual([]);
	});

	it('finds A that leaves the layer shut, and B that leaves it open', () => {
		expect(rules(layerFindings(layer({ a: closedReading })))).toEqual(['layer-pad']);
		expect(rules(layerFindings(layer({ a: reading(), b: reading() })))).toEqual(['layer-pad']);
	});

	describe('that asks first', () => {
		const asking = reading({ layers: 2, onSettled: false, focus: 'button "Stay"' });

		it('takes a question over it as Escape asking first, not as a layer left open', () => {
			expect(askedFirst(layer({ escape: asking }))).toBe(true);
			expect(askedFirst(layer({ escape: closedReading }))).toBe(false);
		});

		it('finds nothing where a second Escape closes the question, the focus back where it was', () => {
			expect(layerFindings(layer({ escape: asking, again: reading() }))).toEqual([]);
		});

		it("finds a second Escape that doesn't close the question, or loses the focus", () => {
			const stillAsking = layerFindings(layer({ escape: asking, again: asking }));
			expect(stillAsking[0]?.targets).toEqual([
				'button.gear "Settings": Escape asked first, then left the focus on button "Stay"',
			]);
			const lost = reading({ onSettled: false, focus: 'nothing' });
			expect(rules(layerFindings(layer({ escape: asking, again: lost })))).toEqual([
				'layer-escape',
			]);
		});
	});
});

describe('less motion', () => {
	it('lists what still moves', () => {
		expect(motionFindings([])).toEqual([]);
		expect(motionFindings(['div.dot (pulse)'])).toEqual([
			{
				rule: 'less-motion',
				impact: 'serious',
				help: WALK_RULES['less-motion'],
				targets: ['div.dot (pulse)'],
			},
		]);
	});
});

describe('200% zoom', () => {
	it('finds nothing where the page fits and every control shows whole', () => {
		expect(zoomFindings({ wider: 0, sticking: [], notWhole: [] })).toEqual([]);
	});

	it('lists what sticks out of a page wider than the screen, or the page itself', () => {
		const sticking = zoomFindings({ wider: 40, sticking: ['div.row by 40 px'], notWhole: [] });
		expect(sticking[0]?.targets).toEqual(['div.row by 40 px']);
		const page = zoomFindings({ wider: 40, sticking: [], notWhole: [] });
		expect(page[0]?.targets).toEqual(['the page, by 40 px']);
	});

	it("lists the controls that can't show whole, and why", () => {
		const findings = zoomFindings({
			wider: 0,
			sticking: [],
			notWhole: [{ what: 'button "Play"', why: 'under div.bar' }],
		});
		expect(rules(findings)).toEqual(['zoom-whole']);
		expect(findings[0]?.targets).toEqual(['button "Play": under div.bar']);
	});
});

describe('a foot stuck over what scrolls', () => {
	it('finds nothing where its clear edges let a press through and it covers nothing at the end', () => {
		expect(footFindings({ pressed: [], covered: [], scrolls: [] })).toEqual([]);
	});

	it('lists the clear edges that take a press, and what it covers at the end, each a rule', () => {
		const findings = footFindings({
			pressed: ['div.bar at its top edge'],
			covered: ['button.fold "More settings" under div.bar'],
			scrolls: [],
		});
		expect(rules(findings)).toEqual(['foot-press', 'foot-end']);
		expect(findings.map(({ targets }) => targets)).toEqual([
			['div.bar at its top edge'],
			['button.fold "More settings" under div.bar'],
		]);
		expect(fails(findings[0]!)).toBe(true);
	});

	it('finds what scrolls under it only where the look asks that it fit the screen', () => {
		const foot = { pressed: [], covered: [], scrolls: ['div.panel by 40 px under div.bar'] };
		expect(footFindings(foot)).toEqual([]);
		const findings = footFindings(foot, true);
		expect(rules(findings)).toEqual(['foot-fit']);
		expect(findings[0]?.targets).toEqual(['div.panel by 40 px under div.bar']);
		expect(fails(findings[0]!)).toBe(true);
	});
});
