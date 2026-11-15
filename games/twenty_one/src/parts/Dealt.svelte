<script lang="ts">
	// A card in a row, as the production client deals it: as it shows, it waits its turn, then flies
	// in from the deck, or shows in place where it's there already; and as a card face down becomes
	// known, it turns over. With less motion, neither: it's there, face up or down.
	import { lessMotion, zoomOf } from '@partydita/game-kit';
	import type { TwentyOneCard } from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { flightOf, flipOf, turnsOver } from '../cardMotion';
	import PlayingCard from './PlayingCard.svelte';

	let {
		card,
		width,
		delay,
		deck,
	}: {
		/** The card, or null face down. */
		card: TwentyOneCard | null;
		width: number;
		/** How long it waits before it flies in, in ms, as it shows; null where it's there already. */
		delay: number | null;
		/** The deck it flies from; without one, it comes from aside. */
		deck: () => Element | null | undefined;
	} = $props();

	// What it shows: the card, but the back through the first half of its flip.
	let shown = $state(untrack(() => card));

	// Once, as it shows: where the deck and its place are is only known once both are laid out. Read
	// off the screen, in its pixels, and flown in the card's own, which the page's zoom grows.
	const fly = (node: HTMLElement): (() => void) | undefined =>
		untrack(() => {
			const from = deck()?.getBoundingClientRect();
			const to = node.getBoundingClientRect();
			const zoom = zoomOf(node);
			const flight = flightOf({
				from: from === undefined ? null : { x: from.left / zoom, y: from.top / zoom },
				to: { x: to.left / zoom, y: to.top / zoom },
				size: { width: to.width / zoom, height: to.height / zoom },
				delay,
				still: lessMotion(),
			});
			if (flight === null) return undefined;
			const motion = node.animate(flight.keyframes, flight.options);
			return () => motion.cancel();
		});

	// Again as the card changes: one that becomes known turns over, its face showing from the half.
	const turn = (node: HTMLElement): (() => void) | undefined => {
		const now = card;
		return untrack(() => {
			const flip = turnsOver(shown, now) ? flipOf(lessMotion()) : null;
			if (flip === null) {
				shown = now;
				return undefined;
			}
			const away = node.animate(flip.away.keyframes, flip.away.options);
			let back: Animation | undefined;
			away.onfinish = () => {
				shown = now;
				back = node.animate(flip.back.keyframes, flip.back.options);
			};
			return () => {
				away.cancel();
				back?.cancel();
			};
		});
	};
</script>

<div {@attach fly}>
	<div {@attach turn}>
		<PlayingCard card={shown} {width} />
	</div>
</div>
