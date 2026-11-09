<script lang="ts">
	// The night's awards' screen, in its frame: the ceremony's title over the phase the room is in,
	// coming in again as the phase or the award on screen changes, or, for a phase this version can't
	// read, that it doesn't show here and goes on anyway. While the room opens again, a banner says
	// so. Nobody plays: everyone in the room watches the same ceremony. For now each phase opens on
	// its own words alone, as the production client's: the title card's, the award's place among
	// them, and the night's table's; the rest of each comes with its own screen.
	import { Frame, Header, type GameContext } from '@partydita/game-kit';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { enterOf, screenOf } from './screen';
	import type { en } from './texts/en';

	let { context }: { context: GameContext<typeof en> } = $props();

	// The game's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit } = given;
	const room = fromStore(given.room);

	const screen = $derived(screenOf(room.current));
	const game = $derived(screen.game);
</script>

<Frame {kit} live={screen.live} enter={enterOf(game)}>
	{#snippet header()}
		<Header {kit} title={t('title')} deadline={null} clock={given.clock} />
	{/snippet}
	{#if game === null}
		<p class="muted">{t('unknown')}</p>
	{:else if game.phase === 'intro'}
		<h3 class="intro">{t('introTitle')}</h3>
	{:else if game.phase === 'award'}
		<p class="muted">{t('awardOf', { n: game.view.index + 1, total: game.view.total })}</p>
	{:else}
		<h3 class="table">{t('tableTitle')}</h3>
	{/if}
</Frame>

<style>
	h3,
	p {
		margin: 0;
		text-align: center;
	}

	/* The production client's: the title card's 30/900, and the night's table's 24/900. */
	.intro {
		margin-top: 24px;
		font-size: 30px;
		font-weight: 900;
	}

	.table {
		font-size: 24px;
		font-weight: 900;
	}

	.muted {
		color: rgb(255 255 255 / 70%);
	}
</style>
