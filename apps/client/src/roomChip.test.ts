// The room's chip: who's in the room as it shows them, and the chip drawn to HTML, whose name is its
// code and how many are in it, and in a public room, after them, its mark, a globe and "Public" on a
// chip of its own, which screen readers hear after a dot as part of the chip's name; none in a
// private room. One file for both, `roomChip.ts`'s and `RoomChip.svelte`'s, whose test files a
// file system that ignores case would take for one.
import { LOCALES, translator, type Locale, type RoomSnapshot } from '@partydita/core';
import type { RoomPlayer, RoomView } from '@partydita/protocol';
import { ICONS } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { CHIP_FACES, chipCrowd } from './roomChip';
import RoomChip from './RoomChip.svelte';

const LUNA = 'p-5b0f3c2e';

function player(id: string, extra: Partial<RoomPlayer> = {}): RoomPlayer {
	return {
		id,
		name: id.toUpperCase(),
		role: 'player',
		platform: 'web',
		avatar: null,
		character: null,
		level: 1,
		...extra,
	};
}

function room(players: readonly RoomPlayer[]): RoomSnapshot {
	const view: RoomView = {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq: 1,
		step: 0,
		hostId: players[0]?.id ?? null,
		players,
		contentLocale: 'en',
		selectedGame: null,
		game: null,
		lastResult: null,
		session: { played: 0, since: null, awardsFrom: 5 },
		audience: {
			top: [],
			last: null,
			invite: null,
			first: false,
			count: 3,
			hands: [],
			seats: 0,
			hostPicks: false,
		},
	};
	return { you: LUNA, seq: 1, view, private: null, online: [LUNA] };
}

const ids = (count: number) => Array.from({ length: count }, (_, i) => `p-${i}`);

describe('the room’s chip on a computer', () => {
	it('shows everyone’s face in the room’s order while they fit, and counts them', () => {
		const players = [player(LUNA), player('p-sol'), player('@bot:1', { platform: 'bot' })];
		const crowd = chipCrowd(room(players), 'computer');
		expect(crowd.count).toBe(3);
		expect(crowd.faces.map((face) => face.id)).toEqual([LUNA, 'p-sol', '@bot:1']);
	});

	it('shows the first five faces, and counts everyone, the room’s audience left out', () => {
		const everyone = ids(CHIP_FACES + 3);
		const crowd = chipCrowd(room(everyone.map((id) => player(id))), 'computer');
		expect(CHIP_FACES).toBe(5);
		expect(crowd.count).toBe(everyone.length);
		expect(crowd.faces.map((face) => face.id)).toEqual(everyone.slice(0, CHIP_FACES));
	});

	it('shows each face by the member’s own name and avatar', () => {
		const [face] = chipCrowd(
			room([player(LUNA, { name: 'Luna', avatar: 'p:bee' })]),
			'computer',
		).faces;
		expect(face).toMatchObject({ id: LUNA, name: 'Luna', avatar: 'p:bee' });
	});

	it('counts nobody in an empty room', () => {
		expect(chipCrowd(room([]), 'computer')).toEqual({ count: 0, faces: [] });
	});
});

describe('the room’s chip on a phone', () => {
	it('counts everyone, and gives no faces, which a phone doesn’t show', () => {
		const everyone = ids(CHIP_FACES + 3);
		expect(chipCrowd(room(everyone.map((id) => player(id))), 'phone')).toEqual({
			count: everyone.length,
			faces: [],
		});
	});
});

/** The chip as HTML, in a room of 4 with its code, public or not, and no comments. */
function chipOf(locale: Locale, isPublic: boolean): string {
	return render(RoomChip, {
		props: {
			i18n: { locale, offered: LOCALES, t: translator(locale), setLocale() {} },
			code: 'QX7P',
			crowd: { count: 4, faces: [] },
			online: true,
			public: isPublic,
			open: false,
			onclick() {},
		},
	}).body.replace(/<!--.*?-->/gs, '');
}

/** What screen readers hear of some HTML: its text, its icons left out. */
const heard = (html: string): string =>
	html
		.replace(/<svg[\s\S]*?<\/svg>/g, '')
		.replace(/<[^>]+>/g, '')
		.replace(/\s+/g, ' ')
		.trim();

/** Whether some HTML draws the globe, by the first of its paths. */
const drawsGlobe = (html: string): boolean => html.includes(`d="${ICONS.globe[0]}"`);

describe('the room’s chip drawn', () => {
	it.each(LOCALES)('marks a public room after its count, heard as part of it, in %s', (locale) => {
		const t = translator(locale);
		const html = chipOf(locale, true);
		const mark = /<span class="chip inline[^"]*">([\s\S]*?)<\/span>\s*<\/button>/.exec(html)?.[1];
		expect(drawsGlobe(mark ?? '')).toBe(true);
		expect(mark).toContain(`>${t('room.public')}</span>`);
		expect(html.indexOf(t('room.public'))).toBeGreaterThan(html.indexOf('class="count'));
		expect(heard(html)).toBe(`${t('bar.room', { code: 'QX7P' })} · 4 · ${t('room.public')}`);
	});

	it.each(LOCALES)('has no mark in a private room, in %s', (locale) => {
		const t = translator(locale);
		const html = chipOf(locale, false);
		expect(drawsGlobe(html)).toBe(false);
		expect(html).not.toContain(t('room.public'));
		expect(heard(html)).toBe(`${t('bar.room', { code: 'QX7P' })} · 4`);
	});
});
