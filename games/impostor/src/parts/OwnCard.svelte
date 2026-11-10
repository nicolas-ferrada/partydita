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
		<Icon icon={ICONS.eyeOff} size={big ? 28 : 18} />
		<span>{play.t('card.inSecret')}</span>
	</p>
{:else}
	<SecretCard {card} {hideWord} {play} {big} />
{/if}

<style>
	/* In the card's place, as wide as it and as translucent, its words in the muted white. */
	.elsewhere {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		width: 100%;
		max-width: var(--kit-piece);
		margin: 0 auto;
		padding: 12px;
		border: 1px solid rgb(255 255 255 / 18%);
		border-radius: 20px;
		background: rgb(255 255 255 / 8%);
		color: rgb(255 255 255 / 85%);
		font-weight: 700;
		text-align: center;
	}

	.big {
		flex-direction: column;
		padding: 20px;
		font-size: 17px;
	}
</style>
