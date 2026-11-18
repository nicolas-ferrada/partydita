<script lang="ts">
	// Where the card after a game shows: at the top of the screen, 8 px down, centered and at most
	// 460 px wide with 12 px to each side, as the production client's; and at a table beside a
	// computer's column of the plaza, over the column, at its foot, the one place there that holds no
	// control, since the table's panel beside it starts with its strip of games at the top. A phone's
	// strip along the top is the plaza's place too, so there the card stays where it was. It moves
	// between the two on the views' move, as the plaza does. Over the plaza, the strip, the bar and a
	// table's panel, under the menus and dialogs and the maintenance screen, which leave it out of
	// reach. Only the card takes presses. Its code comes as the first news does, never with the entry,
	// and stays from then on: it first shows with nothing on it, so that its status is there before
	// any news, for a screen reader to read each as it shows.
	import { inertWhile, type I18n } from '@partydita/ui';
	import { tick } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { AfterGame } from './afterGame';
	import type AfterGameCard from './AfterGameCard.svelte';

	let {
		i18n,
		afterGame,
		guest,
		covered,
		column,
	}: {
		i18n: Pick<I18n, 't'>;
		/** The card's news, kept on its clock. */
		afterGame: AfterGame;
		/** The player is a guest who could keep what they play by signing in here. */
		guest: boolean;
		/** A menu, a dialog or the maintenance screen covers the screen. */
		covered: boolean;
		/** The player is at a table, and the plaza shows beside it as a computer's column. */
		column: boolean;
	} = $props();

	const newsState = $derived(fromStore(afterGame));
	const news = $derived(newsState.current);

	let Card = $state.raw<typeof AfterGameCard>();
	let ready = $state(false);
	let loading = false;
	$effect(() => {
		if (news === null || Card !== undefined || loading) return;
		loading = true;
		import('./AfterGameCard.svelte')
			.then(async ({ default: loaded }) => {
				Card = loaded;
				await tick();
				ready = true;
			})
			// No connection: the next news fetches it again.
			.catch(() => {})
			.finally(() => {
				loading = false;
			});
	});
</script>

<div class={{ 'after-game': true, column }} {@attach inertWhile(covered)}>
	{#if Card}
		<Card {i18n} news={ready ? news : null} {guest} onClose={afterGame.close} />
	{/if}
</div>

<style>
	/* No taller than its top, which the card hangs from. Its edges move on the views' move, at once
	   with less motion, as the plaza's column grows and shrinks. */
	.after-game {
		position: fixed;
		z-index: 4;
		top: calc(8px + env(safe-area-inset-top));
		right: calc(12px + env(safe-area-inset-right));
		left: calc(12px + env(safe-area-inset-left));
		height: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		pointer-events: none;
		transition:
			top var(--move),
			right var(--move),
			left var(--move),
			height var(--move);
	}

	/* The card, as tall as its words: at the foot of what holds it, or where that's shorter than the
	   card, from its top down, as an auto margin never goes below nothing. */
	.after-game > :global(*) {
		flex: none;
		margin-top: auto;
	}

	/* The column, within the closer inset its buttons at its top keep from its edges and the
	   screen's, as tall as the screen: the card stands at its foot. */
	.after-game.column {
		top: calc(var(--ui-space-3) + env(safe-area-inset-top));
		right: calc(100% - var(--ui-size-plaza-column) - env(safe-area-inset-left) + var(--ui-space-3));
		left: calc(var(--ui-space-3) + env(safe-area-inset-left));
		height: calc(
			100% - 2 * var(--ui-space-3) - env(safe-area-inset-top) - env(safe-area-inset-bottom)
		);
	}
</style>
