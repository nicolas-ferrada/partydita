<script lang="ts">
	// How the player's own hand ended, once every hand turned, as the production client says it: "You
	// won the hand!", "Push", "You lost the hand" or "You went over", with the points it scored where it
	// did, beating in the theme's success as it shows, or shaking in its danger where it scored
	// nothing. The outcome and the points are the server's.
	import { Pop, Shake } from '@partydita/game-kit';
	import type { TwentyOneSeatResult } from '@partydita/protocol';
	import type { Play } from '../play';

	let {
		play,
		result,
		hand,
	}: {
		play: Play;
		result: TwentyOneSeatResult;
		/** The hand's number: each hand's result beats or shakes once. */
		hand: number;
	} = $props();

	const scored = $derived(result.points > 0);
</script>

{#snippet line()}
	<p class={['line', scored ? 'scored' : 'missed']} role="status">
		<span>{play.t(`you.${result.outcome}` as const)}</span>
		{#if scored}
			<span>{play.kit('kit.gained', { points: result.points })}</span>
		{/if}
	</p>
{/snippet}

{#if scored}
	<Pop trigger={hand} to={1.3}>{@render line()}</Pop>
{:else}
	<Shake trigger={hand}>{@render line()}</Shake>
{/if}

<style>
	/* The production client's line: 22/900, centered, the gain a little apart from the words. */
	.line {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		column-gap: 0.5em;
		margin: 0;
		font-size: 22px;
		font-weight: 700;
		line-height: 1.27;
		text-align: center;
	}

	.scored {
		color: var(--ui-success);
	}

	.missed {
		color: var(--ui-danger-words);
	}
</style>
