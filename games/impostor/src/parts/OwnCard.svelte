<script lang="ts">
	// Where the player's own card shows, at the role's reveal and beside the clues and the discussion:
	// their card, from their private view, on their own screen; in streamer mode, which draws it in the
	// secret card alone, a line in its place that says so, the same for either role, so that nothing
	// there tells which they are.
	import { Icon } from '@partydita/game-kit';
	import type { HideWordMode } from '@partydita/protocol';
	import { ICONS } from '../icons';
	import type { Play } from '../play';
	import type { Card } from '../screen';
	import SecretCard from './SecretCard.svelte';

	let {
		card,
		hideWord,
		play,
		streamerMode,
		big = false,
	}: {
		card: Card;
		hideWord: HideWordMode;
		play: Play;
		/** The player's streamer mode is on: the card is in the secret card. */
		streamerMode: boolean;
		/** The role's reveal, rather than a reminder beside a phase. */
		big?: boolean;
	} = $props();
</script>

{#if streamerMode}
	<p class={{ elsewhere: true, big }}>
		<span class="mark"><Icon icon={ICONS.eyeOff} /></span>
		<span>{play.t('card.inSecret')}</span>
	</p>
{:else}
	<SecretCard {card} {hideWord} {play} {big} />
{/if}

<style>
	/* In the card's place, on the design system's card, as wide as it: the eye crossed out, quiet,
	   and its words on one line beside it. */
	.elsewhere {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		width: 100%;
		max-width: var(--kit-piece);
		min-height: var(--ui-size-control);
		margin: 0 auto;
		padding: var(--ui-space-3) var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
		color: var(--ui-text);
		font: var(--ui-text-subheading);
	}

	.big {
		padding: var(--ui-space-5) var(--ui-space-4);
	}

	.mark {
		display: inline-flex;
		flex: none;
		color: var(--ui-muted);
	}
</style>
