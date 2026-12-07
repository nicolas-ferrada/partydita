// The audience's card drawn to HTML, as the room's view and the server's clock say: the player's
// points; "Move to the players", which can't be pressed where the audience takes the seats and the
// room has none; the raised hand with "Cancel"; a full room and nobody playing; and the host's
// invitation while it lasts, as a status; in every language the app ships.
import {
	LOCALES,
	translator,
	type ActionOutcome,
	type Locale,
	type RoomSnapshot,
} from '@partydita/core';
import {
	AUDIENCE_INVITE_MS,
	type RoomAudience,
	type RoomPlayer,
	type RoomView,
} from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import AudienceCard from './AudienceCard.svelte';

const LUNA = 'p-luna';
const SOL = 'p-sol';
const BETO = 'p-beto';
/** The server's clock as the card reads it. */
const NOW = Date.UTC(2026, 10, 10, 20);

const player = (id: string, name: string): RoomPlayer => ({
	id,
	name,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
});

/**
 * Luna's room as Beto sees it from its audience, with `points` of his own, and the view's audience
 * changed by `audience`.
 */
function inAudience(
	audience: Partial<RoomAudience> = {},
	{
		points = 0,
		players = [player(LUNA, 'Luna'), player(SOL, 'Sol')],
	}: { points?: number; players?: readonly RoomPlayer[] } = {},
): RoomSnapshot {
	const view: RoomView = {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq: 7,
		step: 0,
		hostId: LUNA,
		contentLocale: 'en',
		players,
		selectedGame: null,
		game: null,
		lastResult: null,
		session: { played: 0, since: null, awardsFrom: 5 },
		audience: {
			top: [],
			last: null,
			invite: null,
			first: false,
			count: 2,
			hands: [],
			seats: 3,
			hostPicks: false,
			...audience,
		},
	};
	return { you: BETO, seq: 7, view, private: null, online: [LUNA, SOL], audience: { points } };
}

/** The card as HTML, with no comments. */
function cardIn(locale: Locale, room: RoomSnapshot): string {
	const i18n: I18n = { locale, offered: LOCALES, t: translator(locale), setLocale() {} };
	return render(AudienceCard, {
		props: {
			i18n,
			// Nothing is pressed here, so nothing is answered.
			connection: { act: () => new Promise<ActionOutcome>(() => {}), clock: { now: () => NOW } },
			room,
		},
	}).body.replace(/<!--.*?-->/g, '');
}

/** A button whose text ends with `text`, after any icon. */
const button = (text: string) =>
	new RegExp(`<button[^>]*>(?:<svg.*?</svg>)?\\s*${text}\\s*</button>`, 's');

/** A button in one of `ui`'s looks whose text ends with `text`, after any icon. */
const lookOf = (look: 'primary' | 'secondary', text: string) =>
	new RegExp(
		`<button type="button" class="button ${look}[^"]*"[^>]*>(?:<svg.*?</svg>)?\\s*${text}\\s*</button>`,
		's',
	);

/** Whether the button whose text ends with `text` can't be pressed. */
const dimmed = (html: string, text: string): boolean =>
	new RegExp(`<button[^>]*disabled[^>]*>(?:<svg.*?</svg>)?\\s*${text}\\s*</button>`, 's').test(
		html,
	);

describe('the audience’s card', () => {
	it.each(LOCALES)('shows the player’s points as the room sent them, in %s', (locale) => {
		const t = translator(locale);
		const card = cardIn(locale, inAudience({}, { points: 1250 }));
		expect(card).toContain(`>${t('inAudience.title')}</h3>`);
		expect(card).toContain(`>${t('inAudience.vote')}</p>`);
		// On a chip, after its trophy.
		expect(card).toMatch(
			new RegExp(
				`<span class="chip[^"]*"><svg.*?</svg><span>${t('inAudience.points', { points: 1250 })}</span>`,
				's',
			),
		);
		expect(card).toMatch(button(t('inAudience.play')));
		expect(dimmed(card, t('inAudience.play'))).toBe(false);
	});

	it('makes "Move to the players" the card’s primary, and "Cancel" a secondary', () => {
		const t = translator('en');
		expect(cardIn('en', inAudience())).toMatch(lookOf('primary', t('inAudience.play')));
		const hands = [{ id: BETO, name: 'Beto', avatar: null }];
		expect(cardIn('en', inAudience({ hostPicks: true, hands }))).toMatch(
			lookOf('secondary', t('inAudience.cancel')),
		);
	});

	it('gives the primary to "Play" while the host’s invitation lasts, after "No, thanks"', () => {
		const t = translator('en');
		const card = cardIn('en', inAudience({ invite: { id: BETO, name: 'Beto', at: NOW - 1_000 } }));
		expect(card).toMatch(lookOf('secondary', t('inAudience.decline')));
		expect(card).toMatch(lookOf('primary', t('inAudience.accept')));
		expect(card.indexOf(t('inAudience.decline'))).toBeLessThan(
			card.indexOf(t('inAudience.accept')),
		);
		expect(card).toMatch(lookOf('secondary', t('inAudience.play')));
	});

	it('says that a full room seats nobody where the audience takes the seats, under a button that can’t be pressed', () => {
		const t = translator('en');
		const card = cardIn('en', inAudience({ seats: 0 }));
		expect(dimmed(card, t('inAudience.play'))).toBe(true);
		expect(card).toContain(`>${t('inAudience.full')}</p>`);
	});

	it('raises the hand where the host picks, the room full or not', () => {
		const t = translator('en');
		const full = cardIn('en', inAudience({ hostPicks: true, seats: 0 }));
		expect(dimmed(full, t('inAudience.play'))).toBe(false);
		expect(full).toContain(`>${t('inAudience.full')}</p>`);
		const free = cardIn('en', inAudience({ hostPicks: true }));
		expect(free).toMatch(button(t('inAudience.play')));
		expect(free).not.toContain(t('inAudience.full'));
	});

	it.each(LOCALES)(
		'says the player asked to play while the view holds their hand, with "Cancel", in %s',
		(locale) => {
			const t = translator(locale);
			const hands = [{ id: BETO, name: 'Beto', avatar: null }];
			const card = cardIn(locale, inAudience({ hostPicks: true, seats: 0, hands }));
			expect(card).toContain(`>${t('inAudience.asked')}</p>`);
			expect(card).toMatch(button(t('inAudience.cancel')));
			expect(card).not.toMatch(button(t('inAudience.play')));
			expect(card).not.toContain(t('inAudience.full'));
		},
	);

	it.each(LOCALES)(
		'no longer says the host picks for a hand left up once they don’t, as after a stream, in %s',
		(locale) => {
			const t = translator(locale);
			const hands = [{ id: BETO, name: 'Beto', avatar: null }];
			const card = cardIn(locale, inAudience({ hostPicks: false, seats: 2, hands }));
			expect(card).not.toContain(t('inAudience.asked'));
			expect(card).not.toMatch(button(t('inAudience.cancel')));
			expect(card).toMatch(button(t('inAudience.play')));
			const full = cardIn(locale, inAudience({ hostPicks: false, seats: 0, hands }));
			expect(full).not.toContain(t('inAudience.asked'));
			expect(full).toContain(`>${t('inAudience.full')}</p>`);
		},
	);

	it('shows the hand down again as the view’s hands no longer hold it', () => {
		const t = translator('en');
		const others = [{ id: SOL, name: 'Sol', avatar: null }];
		const card = cardIn('en', inAudience({ hostPicks: true, hands: others }));
		expect(card).not.toContain(t('inAudience.asked'));
		expect(card).toMatch(button(t('inAudience.play')));
	});

	it.each(LOCALES)('says nobody is playing where no person is a member, in %s', (locale) => {
		const t = translator(locale);
		const card = cardIn(locale, inAudience({}, { players: [] }));
		expect(card).toContain(`>${t('inAudience.nobody')}</p>`);
		expect(card).toMatch(button(t('inAudience.play')));
	});

	it.each(LOCALES)(
		'shows the host’s invitation to the player while it lasts, as a status, in %s',
		(locale) => {
			const t = translator(locale);
			const fresh = inAudience({ invite: { id: BETO, name: 'Beto', at: NOW - 1_000 } });
			const card = cardIn(locale, fresh);
			expect(card).toMatch(
				new RegExp(`<p class="invited said[^"]*" role="status">.*${t('inAudience.invited')}`, 's'),
			);
			expect(card).toMatch(button(t('inAudience.decline')));
			expect(card).toMatch(button(t('inAudience.accept')));
		},
	);

	it('shows no invitation once it’s over, nor one to someone else, but keeps the status there for the next', () => {
		const t = translator('en');
		const stale = inAudience({ invite: { id: BETO, name: 'Beto', at: NOW - AUDIENCE_INVITE_MS } });
		const other = inAudience({ invite: { id: SOL, name: 'Sol', at: NOW } });
		for (const snapshot of [stale, other]) {
			const card = cardIn('en', snapshot);
			expect(card).not.toContain(t('inAudience.invited'));
			expect(card).not.toMatch(button(t('inAudience.accept')));
			expect(card).toMatch(/<p class="invited[^"]*" role="status">\s*<\/p>/);
		}
	});

	it('shows nothing to a member', () => {
		const { seq, view, online } = inAudience();
		expect(cardIn('en', { you: LUNA, seq, view, private: null, online })).toBe('');
	});
});
