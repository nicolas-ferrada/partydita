// The image of a result in its dialog, as a store: drawn as the dialog opens, so that it's there
// before the press, since a browser shares only right after one, then shown, and offered the
// platform's way. A press shares it, straight from it, with nothing awaited before the platform's
// call: shared, the dialog closes; downloaded, it says so; closed without sharing, nothing; failed,
// it says to take a screenshot. Where the platform can't share an image, it only shows, for one.
import type { Capability, ImageShare } from '@partydita/core';
import { createStore } from '../gameHost/store';

/** What the dialog shows. */
export type Offer =
	/** The image is being drawn. */
	| { readonly kind: 'drawing' }
	/** It couldn't be drawn. */
	| { readonly kind: 'failed' }
	/**
	 * The image, at `url`, and what the last press did: nothing yet, or nothing to say, a download,
	 * or a failure.
	 */
	| {
			readonly kind: 'shown';
			readonly url: string;
			readonly note: 'none' | 'downloaded' | 'failed';
	  };

export interface OfferOptions {
	/** Draws the image, as a PNG. */
	readonly draw: () => Promise<Blob>;
	/** The platform's way to share it, or unavailable. */
	readonly share: Capability<ImageShare>;
	/** Makes an address the page shows the image at, and lets it go. */
	readonly address: { create(png: Blob): string; free(url: string): void };
	/** The image's file name. */
	readonly name: string;
	/** The line of text that goes with it. */
	readonly text: string;
	/** It was shared: the dialog closes. */
	readonly onShared: () => void;
}

export interface ImageOffer {
	subscribe(run: (offer: Offer) => void): () => void;
	readonly state: Offer;
	/** Shares the image the platform's way, from the press, where it's shown and can be. */
	press(): void;
	/** Lets the image go, as the dialog closes: nothing that comes later shows. */
	end(): void;
}

export function createOffer({
	draw,
	share,
	address,
	name,
	text,
	onShared,
}: OfferOptions): ImageOffer {
	const store = createStore<Offer>({ kind: 'drawing' });
	let png: Blob | undefined;
	let url: string | undefined;
	let ended = false;
	// A share on its way: a second press waits for it, as the sheet may still be open.
	let sharing = false;

	// A drawing that throws at once fails as one that rejects.
	new Promise<Blob>((resolve) => resolve(draw())).then(
		(drawn) => {
			if (ended) return;
			png = drawn;
			url = address.create(drawn);
			store.set({ kind: 'shown', url, note: 'none' });
		},
		() => {
			if (!ended) store.set({ kind: 'failed' });
		},
	);

	const note = (next: 'none' | 'downloaded' | 'failed'): void => {
		const now = store.state;
		if (ended || now.kind !== 'shown') return;
		store.set({ ...now, note: next });
	};

	return {
		subscribe: store.subscribe,
		get state() {
			return store.state;
		},
		press() {
			if (!share.available || png === undefined || sharing || ended) return;
			if (store.state.kind === 'shown' && store.state.note === 'failed') return;
			sharing = true;
			void share.share({ png, name, text }).then((outcome) => {
				sharing = false;
				if (ended) return;
				if (outcome === 'shared') onShared();
				else if (outcome === 'downloaded') note('downloaded');
				else if (outcome === 'failed') note('failed');
			});
		},
		end() {
			if (ended) return;
			ended = true;
			if (url !== undefined) address.free(url);
		},
	};
}
