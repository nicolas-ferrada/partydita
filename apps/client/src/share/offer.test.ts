// The image in its dialog, with fakes of the platform: drawn as it opens, then shared through the
// sheet, which closes the dialog, or downloaded, which says so; a closed sheet says nothing, and a
// failure asks for a screenshot; where the platform can't share an image, it only shows, for a
// screenshot; an image that can't be drawn says so; and the platform's call comes straight from the
// press.
import {
	UNAVAILABLE,
	type Capability,
	type ImageShare,
	type ImageShareOutcome,
	type ImageToShare,
} from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { createOffer, type Offer } from './offer';

const PNG = { size: 1234 } as Blob;

/** A platform that shares an image as `outcome` says, recording what it's given. */
function sharing(outcome: ImageShareOutcome) {
	const given: ImageToShare[] = [];
	let answer: (outcome: ImageShareOutcome) => void = () => {};
	const share: Capability<ImageShare> = {
		available: true,
		label: 'share.share',
		share(image) {
			given.push(image);
			return new Promise((resolve) => {
				answer = resolve;
			});
		},
	};
	return { share, given, answer: () => answer(outcome) };
}

/** An offer of the image, drawn when the test says, and what it did. */
function offerWith(share: Capability<ImageShare>, drawn: Promise<Blob> = Promise.resolve(PNG)) {
	const freed: string[] = [];
	let shared = 0;
	const offer = createOffer({
		draw: () => drawn,
		share,
		address: { create: () => 'blob:image', free: (url) => void freed.push(url) },
		name: 'partydita-impostor.png',
		text: 'Play free at partydita.com',
		onShared: () => void (shared += 1),
	});
	const seen: Offer[] = [];
	offer.subscribe((now) => seen.push(now));
	return { offer, seen, freed, shared: () => shared };
}

const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

const SHOWN: Offer = { kind: 'shown', url: 'blob:image', note: 'none' };

describe('createOffer', () => {
	it('draws the image as it opens, and shows it once it’s drawn', async () => {
		const { seen } = offerWith(sharing('shared').share);
		expect(seen).toEqual([{ kind: 'drawing' }]);
		await settled();
		expect(seen.at(-1)).toEqual(SHOWN);
	});

	it('shares it through the sheet straight from the press, with its name and its line, and closes', async () => {
		const platform = sharing('shared');
		const { offer, shared } = offerWith(platform.share);
		await settled();
		offer.press();
		// Nothing awaited before the platform's call.
		expect(platform.given).toEqual([
			{ png: PNG, name: 'partydita-impostor.png', text: 'Play free at partydita.com' },
		]);
		platform.answer();
		await settled();
		expect(shared()).toBe(1);
	});

	it('says the image downloaded, and lets it download again', async () => {
		const platform = sharing('downloaded');
		const { offer, seen, shared } = offerWith(platform.share);
		await settled();
		offer.press();
		platform.answer();
		await settled();
		expect(seen.at(-1)).toEqual({ ...SHOWN, note: 'downloaded' });
		expect(shared()).toBe(0);
		offer.press();
		expect(platform.given).toHaveLength(2);
	});

	it('says nothing where the sheet closed without sharing', async () => {
		const platform = sharing('cancelled');
		const { offer, seen, shared } = offerWith(platform.share);
		await settled();
		offer.press();
		platform.answer();
		await settled();
		expect(seen.at(-1)).toEqual(SHOWN);
		expect(shared()).toBe(0);
	});

	it('asks for a screenshot where sharing failed, and offers no more', async () => {
		const platform = sharing('failed');
		const { offer, seen } = offerWith(platform.share);
		await settled();
		offer.press();
		platform.answer();
		await settled();
		expect(seen.at(-1)).toEqual({ ...SHOWN, note: 'failed' });
		offer.press();
		expect(platform.given).toHaveLength(1);
	});

	it('waits for a share on its way before another press shares again', async () => {
		const platform = sharing('cancelled');
		const { offer } = offerWith(platform.share);
		await settled();
		offer.press();
		offer.press();
		expect(platform.given).toHaveLength(1);
		platform.answer();
		await settled();
		offer.press();
		expect(platform.given).toHaveLength(2);
	});

	it('only shows the image where the platform can’t share one, as in Discord’s apps on a phone', async () => {
		const { offer, seen, shared } = offerWith(UNAVAILABLE);
		await settled();
		expect(seen.at(-1)).toEqual(SHOWN);
		offer.press();
		expect(seen.at(-1)).toEqual(SHOWN);
		expect(shared()).toBe(0);
	});

	it('says so where the image can’t be drawn, and shares nothing', async () => {
		const platform = sharing('shared');
		const { offer, seen } = offerWith(platform.share, Promise.reject(new Error('No canvas')));
		await settled();
		expect(seen.at(-1)).toEqual({ kind: 'failed' });
		offer.press();
		expect(platform.given).toEqual([]);
	});

	it('lets the image go as the dialog closes, and one drawn after it never shows', async () => {
		const { offer, freed } = offerWith(sharing('shared').share);
		await settled();
		offer.end();
		offer.end();
		expect(freed).toEqual(['blob:image']);

		let draw: (png: Blob) => void = () => {};
		const late = offerWith(
			sharing('shared').share,
			new Promise((resolve) => {
				draw = resolve;
			}),
		);
		late.offer.end();
		draw(PNG);
		await settled();
		expect(late.seen).toEqual([{ kind: 'drawing' }]);
		expect(late.freed).toEqual([]);
	});
});
