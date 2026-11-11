// Each avatar on the image as the app draws it: a preset's icon, an initial, a photo or a portrait
// once it's loaded, the initial where it doesn't come in time, and the audience's crowd.
import type { Timers } from '@partydita/core';
import { AUDIENCE_SEAT, avatarPhotoPath } from '@partydita/protocol';
import { avatarLook, PRESET_ICONS, type Portraits } from '@partydita/ui';
import { describe, expect, it } from 'vitest';
import { facesOf, PORTRAIT_WAIT_MS, type FaceSources } from './faces';
import type { Picture } from './paint';

const PICTURE: Picture = { source: {} as CanvasImageSource, width: 64, height: 64 };

/** Timers that run only when the test moves the time on. */
function fakeTimers() {
	let now = 0;
	let last = 0;
	const due = new Map<number, { readonly at: number; readonly run: () => void }>();
	const timers: Timers = {
		setTimeout(run, ms) {
			due.set(++last, { at: now + ms, run });
			return last;
		},
		clearTimeout(id) {
			due.delete(id);
		},
	};
	return {
		timers,
		pending: () => due.size,
		advance(ms: number) {
			now += ms;
			for (const [id, timer] of [...due]) {
				if (timer.at > now) continue;
				due.delete(id);
				timer.run();
			}
		},
	};
}

/** Sources whose pictures load at the addresses `loads` names, and fail at any other. */
function sourcesOf(loads: readonly string[], portraits?: Portraits) {
	const clock = fakeTimers();
	const asked: string[] = [];
	const sources: FaceSources = {
		picture: (src) => {
			asked.push(src);
			return Promise.resolve(loads.includes(src) ? PICTURE : null);
		},
		portraits,
		timers: clock.timers,
	};
	return { sources, asked, clock };
}

// A 3D character, by its key, as the room gives it.
const CHARACTER = 'c:pink.none.pink';

describe('facesOf', () => {
	it('draws a preset’s icon on its color, and an initial on the player’s color', async () => {
		const { sources } = sourcesOf([]);
		const faces = await facesOf(
			[
				{ id: 'ana', name: 'Ana', avatar: 'p:rocket' },
				{ id: 'beto', name: 'beto', avatar: null },
			],
			sources,
		);
		const rocket = avatarLook('ana', 'Ana', 'p:rocket');
		expect(faces.get('ana')).toEqual({
			kind: 'preset',
			paths: PRESET_ICONS.rocket,
			color: rocket.color,
			ink: rocket.kind === 'preset' ? rocket.ink : '',
		});
		expect(faces.get('beto')).toEqual({
			kind: 'initial',
			initial: 'B',
			color: avatarLook('beto', 'beto', null).color,
		});
	});

	it('draws a photo once it’s loaded, from the API on the page’s origin, and the initial where it fails', async () => {
		const loads = avatarPhotoPath('ana', '3');
		const { sources, asked } = sourcesOf([loads]);
		const faces = await facesOf(
			[
				{ id: 'ana', name: 'Ana', avatar: 'u:3' },
				{ id: 'caro', name: 'Caro', avatar: 'u:5' },
			],
			sources,
		);
		expect(asked).toEqual([loads, avatarPhotoPath('caro', '5')]);
		expect(faces.get('ana')).toMatchObject({ kind: 'picture', picture: PICTURE });
		expect(faces.get('caro')).toMatchObject({ kind: 'initial', initial: 'C' });
	});

	it('draws a 3D character’s portrait once the page has rendered it, and the initial past the wait', async () => {
		const shows: ((src: string | null) => void)[] = [];
		let stopped = 0;
		const portraits: Portraits = {
			watch(_key, _character, show) {
				shows.push(show);
				show(null);
				return () => void (stopped += 1);
			},
		};
		const avatar = CHARACTER;
		expect(avatarLook('ana', 'Ana', avatar).kind).toBe('portrait');
		const { sources, clock } = sourcesOf(['blob:portrait'], portraits);
		const rendered = facesOf([{ id: 'ana', name: 'Ana', avatar }], sources);
		shows[0]?.('blob:portrait');
		expect((await rendered).get('ana')).toMatchObject({ kind: 'picture', picture: PICTURE });
		expect(stopped).toBe(1);
		expect(clock.pending()).toBe(0);

		const late = facesOf([{ id: 'beto', name: 'Beto', avatar }], sources);
		clock.advance(PORTRAIT_WAIT_MS);
		expect((await late).get('beto')).toMatchObject({ kind: 'initial', initial: 'B' });
		expect(stopped).toBe(2);
	});

	it('draws a portrait the page rendered already at once', async () => {
		const portraits: Portraits = {
			watch(_key, _character, show) {
				show('blob:portrait');
				return () => {};
			},
		};
		const { sources, clock } = sourcesOf(['blob:portrait'], portraits);
		const faces = await facesOf([{ id: 'ana', name: 'Ana', avatar: CHARACTER }], sources);
		expect(faces.get('ana')).toMatchObject({ kind: 'picture' });
		expect(clock.pending()).toBe(0);
	});

	it('draws the audience’s seat as its crowd', async () => {
		const { sources } = sourcesOf([]);
		const faces = await facesOf(
			[{ id: AUDIENCE_SEAT, name: 'The audience', avatar: null }],
			sources,
		);
		expect(faces.get(AUDIENCE_SEAT)).toEqual({ kind: 'crowd' });
	});
});
