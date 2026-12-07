// The host's audience list drawn to HTML, in English and Spanish: a sheet headed by the audience's
// eye and its count, with Back to the room; the door option at its top, a switch that shows what the
// room holds, with what it means; who asked to play, then the top without them, each with their
// points where they have any, "Block", a secondary, and "Invite", the primary, while no game runs
// and a seat is free, or the line that says when the host can; the invitation the room names; and
// for one who's no longer the host, nothing to press.
import {
	LOCALES,
	translator,
	type Locale,
	type RoomConnection,
	type RoomSnapshot,
} from '@partydita/core';
import type { RoomAudience, RoomPlayer, RoomView } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import AudienceList from './AudienceList.svelte';

const LUNA = 'p-luna';
const SOL = 'p-sol';

const player = (id: string, name: string): RoomPlayer => ({
	id,
	name,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 3,
});

/** Luna's room, with Sol, and an audience of five: two raised hands and a top of three. */
function room({
	host = true,
	game = false,
	audience = {},
}: {
	host?: boolean;
	game?: boolean;
	audience?: Partial<RoomAudience>;
} = {}): RoomSnapshot {
	const view: RoomView = {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq: 7,
		step: 0,
		hostId: host ? LUNA : SOL,
		contentLocale: 'en',
		players: [player(LUNA, 'Luna'), player(SOL, 'Sol')],
		selectedGame: null,
		game: game ? { id: 'quiz', phase: 'question', deadline: null, view: {} } : null,
		lastResult: null,
		session: { played: 0, since: null, awardsFrom: 5 },
		audience: {
			top: [
				{ id: 'a-ana', name: 'Ana', points: 40 },
				{ id: 'a-teo', name: 'Teo', points: 1 },
				{ id: 'a-gus', name: 'Gus', points: 12 },
			],
			last: null,
			invite: null,
			first: false,
			count: 5,
			hands: [
				{ id: 'a-mar', name: 'Mar', avatar: 'p:rabbit' },
				{ id: 'a-teo', name: 'Teo', avatar: null },
			],
			seats: 1,
			hostPicks: true,
			...audience,
		},
	};
	return { you: LUNA, seq: 7, view, private: null, online: [LUNA, SOL] };
}

/** A store that holds `value`, as the list reads each of its own. */
const holding = <Value>(value: Value) => ({
	subscribe(run: (value: Value) => void) {
		run(value);
		return () => {};
	},
});

// The sheet notes what had the focus as it opens, to give it back: here, nothing had it.
beforeAll(() => {
	vi.stubGlobal('document', { activeElement: null });
});

afterAll(() => {
	vi.unstubAllGlobals();
});

/** The list as HTML, for `snapshot`. */
function listOf(snapshot: RoomSnapshot, locale: Locale = 'en'): string {
	const state = { phase: 'in', room: snapshot } as const;
	const connection = {
		...holding(state),
		state,
		clock: { now: () => null },
	} as unknown as RoomConnection;
	const i18n: I18n = { locale, offered: LOCALES, t: translator(locale), setLocale() {} };
	return render(AudienceList, {
		props: { i18n, connection, claimBack: () => () => {}, onClose() {} },
	}).body.replace(/<!--.*?-->/gs, '');
}

/** Each row, in order: its name, its points' words, and the words of its buttons. */
function rowsIn(html: string) {
	return [...html.matchAll(/<li class="row[^"]*">(.*?)<\/li>/gs)].map(([, row = '']) => ({
		name: /class="name[^"]*"[^>]*>([^<]*)</.exec(row)?.[1] ?? '',
		points: /class="points[^"]*">\s*([^<]*?)\s*</.exec(row)?.[1] ?? '',
		buttons: [...row.matchAll(/<button type="button"[^>]*>\s*([^<]*?)\s*<\/button>/g)].map(
			([, text = '']) => text,
		),
	}));
}

/** Where each part of the list starts in its HTML. */
const placeOf = (html: string, text: string) => html.indexOf(text);

describe.each(LOCALES)('the host’s audience list, in %s', (locale) => {
	const t = translator(locale);
	const block = t('member.block');
	const invite = t('roomAudience.invite');

	it('is a sheet named by how many are in the audience, after its eye', () => {
		const html = listOf(room(), locale);
		const title = /<h2 id="([^"]+)"[^>]*>([^<]*)<\/h2>/.exec(html);
		expect(title?.[2]).toBe(t('roomAudience.count', { count: 5 }));
		expect(html).toMatch(
			new RegExp(`role="dialog" aria-modal="true" aria-labelledby="${title?.[1] ?? '?'}"`),
		);
		expect(html.indexOf('class="mark')).toBeLessThan(html.indexOf(title?.[0] ?? '?'));
	});

	it('goes back to the room from a round Back at its head, in Close’s place', () => {
		const html = listOf(room(), locale);
		const back = html.search(
			new RegExp(`<button type="button" class="round[^"]*" aria-label="${t('roomAudience.back')}"`),
		);
		expect(back).toBeGreaterThan(-1);
		expect(back).toBeLessThan(html.indexOf('<h2'));
		// A tap outside closes it too; no "Close" of its own, at its head or its foot.
		expect(html).toMatch(
			new RegExp(`class="veil[^"]*" tabindex="-1" aria-label="${t('member.close')}"`),
		);
		expect(html).not.toContain(`>${t('member.close')}</button>`);
		expect(html).not.toMatch(new RegExp(`class="round[^"]*" aria-label="${t('member.close')}"`));
	});

	it('puts the door option first, a switch with what it means, showing what the room holds', () => {
		for (const first of [false, true]) {
			const html = listOf(room({ audience: { first } }), locale);
			const door = /role="switch" aria-checked="(\w+)"[^>]*aria-describedby="([^"]+)"/.exec(html);
			expect(door?.[1]).toBe(String(first));
			expect(html).toContain(`<p id="${door?.[2] ?? ''}" class="hint`);
			expect(html).toContain(`>${t('roomAudience.firstHint')}</p>`);
			expect(placeOf(html, t('roomAudience.first'))).toBeLessThan(
				placeOf(html, t('roomAudience.hands')),
			);
		}
	});

	it('lists the hands first come first, then the top without them, each with its points', () => {
		const html = listOf(room(), locale);
		expect(placeOf(html, t('roomAudience.hands'))).toBeLessThan(placeOf(html, '>Mar<'));
		expect(placeOf(html, t('roomAudience.top'))).toBeGreaterThan(placeOf(html, '>Teo<'));
		expect(rowsIn(html)).toEqual([
			{ name: 'Mar', points: '', buttons: [block, invite] },
			{ name: 'Teo', points: t('kit.point'), buttons: [block, invite] },
			{ name: 'Ana', points: t('kit.points', { count: 40 }), buttons: [block, invite] },
			{ name: 'Gus', points: t('kit.points', { count: 12 }), buttons: [block, invite] },
		]);
	});

	it('says nobody asked to play yet, and has no top where nobody has points', () => {
		const html = listOf(room({ audience: { hands: [], top: [] } }), locale);
		expect(html).toContain(`>${t('roomAudience.noHands')}</p>`);
		expect(html).not.toContain(t('roomAudience.top'));
		expect(rowsIn(html)).toEqual([]);
	});

	it('offers no invitation with no seat to give, and says when the host can', () => {
		const html = listOf(room({ audience: { seats: 0 } }), locale);
		expect(html).toContain(`>${t('roomAudience.noSeat')}</p>`);
		expect(rowsIn(html).map(({ buttons }) => buttons)).toEqual([
			[block],
			[block],
			[block],
			[block],
		]);
	});

	it('offers no invitation while a game runs, and says the host can once it ends', () => {
		const html = listOf(room({ game: true, audience: { seats: 2 } }), locale);
		expect(html).toContain(`>${t('roomAudience.afterGame')}</p>`);
		expect(html).not.toContain(t('roomAudience.noSeat'));
		expect(rowsIn(html).every(({ buttons }) => buttons.join() === block)).toBe(true);
	});

	it('says who the host invited while the room’s view names them', () => {
		const html = listOf(
			room({ audience: { invite: { id: 'a-mar', name: 'Mar', at: 1_000 } } }),
			locale,
		);
		expect(html).toMatch(
			new RegExp(`role="status">${t('roomAudience.invited', { name: 'Mar' })}</p>`),
		);
	});

	it('makes "Block" a secondary that asks first, and "Invite" the primary', () => {
		const html = listOf(room(), locale);
		expect(html).toMatch(
			new RegExp(
				`<button type="button" class="button secondary small[^"]*"[^>]*aria-haspopup="dialog"[^>]*>\\s*${block}\\s*</button>`,
			),
		);
		expect(html).toMatch(
			new RegExp(
				`<button type="button" class="button primary small[^"]*"[^>]*>\\s*${invite}\\s*</button>`,
			),
		);
		// Nothing asks yet.
		expect(html).not.toContain('role="alertdialog"');
	});

	it('leaves one who’s no longer the host nothing to press but Back', () => {
		const html = listOf(room({ host: false }), locale);
		expect(html).not.toContain('role="switch"');
		expect(rowsIn(html).every(({ buttons }) => buttons.length === 0)).toBe(true);
		expect(html).not.toContain(t('roomAudience.noSeat'));
	});
});
