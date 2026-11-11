<script lang="ts">
	// Where the card after a game shows: at the top of the screen, 8 px down, centered and at most
	// 460 px wide with 12 px to each side, as the production client's; over the plaza, the strip, the
	// bar and a table's panel, under the menus and dialogs and the maintenance screen, which leave it
	// out of reach. Only the card takes presses. Its code comes as the first news does, never with the
	// entry, and stays from then on: it first shows with nothing on it, so that its status is there
	// before any news, for a screen reader to read each as it shows.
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
	}: {
		i18n: Pick<I18n, 't'>;
		/** The card's news, kept on its clock. */
		afterGame: AfterGame;
		/** The player is a guest who could keep what they play by signing in here. */
		guest: boolean;
		/** A menu, a dialog or the maintenance screen covers the screen. */
		covered: boolean;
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

<div class="after-game" {@attach inertWhile(covered)}>
	{#if Card}
		<Card {i18n} news={ready ? news : null} {guest} onClose={afterGame.close} />
	{/if}
</div>

<style>
	.after-game {
		position: fixed;
		z-index: 4;
		top: calc(8px + env(safe-area-inset-top));
		right: calc(12px + env(safe-area-inset-right));
		left: calc(12px + env(safe-area-inset-left));
		display: flex;
		justify-content: center;
		pointer-events: none;
	}
</style>
