<script lang="ts">
	// What the secret card holds in streamer mode, as the player's own card says it, small enough for
	// the card: their word, big in yellow, or the masks and that they're the impostor. The category
	// stays in the header, where everyone reads it. Each size is a share of the card's width.
	import { Icon } from '@partydita/game-kit';
	import { ICONS } from '../icons';
	import type { Play } from '../play';
	import type { Secret } from '../secret';

	let { card, play }: { card: Secret['card']; play: Play } = $props();
</script>

{#if card.kind === 'civilian'}
	<span class="muted">{play.t('card.word')}</span>
	<span class="word">{card.word}</span>
{:else}
	<span class="impostor">
		<Icon icon={ICONS.masks} size={22} />
		<span>{play.t('card.impostor')}</span>
	</span>
{/if}

<style>
	.muted {
		color: rgb(255 255 255 / 70%);
		font-size: max(11px, calc(var(--card) * 0.06));
	}

	.word {
		color: var(--kit-yellow);
		font-size: calc(var(--card) * 0.12);
		font-weight: 900;
	}

	.impostor {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: calc(var(--card) * 0.09);
		font-weight: 900;
	}
</style>
