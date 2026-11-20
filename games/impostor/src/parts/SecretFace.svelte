<script lang="ts">
	// What the secret card holds in streamer mode, as the player's own role card draws it, big in the
	// card's middle: their word, in yellow under "Your word", on one line that shrinks to fit the card
	// rather than break; or the masks over "You are the impostor". The category stays in the header,
	// where everyone reads it. Each size is a share of the card's width.
	import { fitScale, Icon } from '@partydita/game-kit';
	import { ICONS } from '../icons';
	import type { Play } from '../play';
	import type { Secret } from '../secret';

	let { card, play }: { card: Secret['card']; play: Play } = $props();

	// The word's room, and its own width on one line, which is drawn smaller to fit it. That width
	// is a layout width, so the scale drawn on the word never feeds back into it.
	let room = $state(0);
	let natural = $state(0);
	const scale = $derived(fitScale(natural, room));
</script>

{#if card.kind === 'civilian'}
	<span class="muted">{play.t('card.word')}</span>
	<span class="room" bind:clientWidth={room}>
		<span
			class="word"
			bind:offsetWidth={natural}
			style:transform={scale < 1 ? `scale(${scale})` : undefined}
		>
			{card.word}
		</span>
	</span>
{:else}
	<span class="masks"><Icon icon={ICONS.masks} /></span>
	<span class="impostor">{play.t('card.impostor')}</span>
{/if}

<style>
	/* Never under the type scale's 12 px. */
	.muted {
		color: var(--ui-muted);
		font-size: max(12px, calc(var(--card) * 0.075));
		font-weight: 700;
	}

	/* The card's whole width, the word centered in it, spilling out evenly on both sides before
	   it's scaled from its middle. */
	.room {
		display: flex;
		align-self: stretch;
		justify-content: center;
		min-width: 0;
	}

	.word {
		flex: none;
		color: var(--kit-yellow);
		font-size: calc(var(--card) * 0.17);
		font-weight: 700;
		line-height: 1.15;
		white-space: nowrap;
	}

	.masks :global(.icon) {
		width: calc(var(--card) * 0.16);
		height: calc(var(--card) * 0.16);
	}

	.impostor {
		max-width: 100%;
		font-size: calc(var(--card) * 0.095);
		font-weight: 700;
		line-height: 1.1;
	}
</style>
