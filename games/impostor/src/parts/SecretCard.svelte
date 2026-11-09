<script lang="ts">
	// The player's own card, as the production client's: translucent, their word big in yellow, or
	// the masks and that they're the impostor, with the category only the impostor needs. Only ever
	// drawn from their private view, on their own screen. Where the options hide it, it's face down
	// until tapped, and a tap turns it back, so that nobody beside them reads it: the whole card is
	// the button, and the new face turns in. The big one, at the role's reveal, flips in as it shows.
	import { Icon } from '@partydita/game-kit';
	import type { HideWordMode } from '@partydita/protocol';
	import { ICONS } from '../icons';
	import type { Play } from '../play';
	import type { Card } from '../screen';

	let {
		card,
		hideWord,
		play,
		big = false,
	}: {
		card: Card;
		hideWord: HideWordMode;
		play: Play;
		/** The role's reveal, rather than a reminder beside a phase. */
		big?: boolean;
	} = $props();

	let shown = $state(false);
	// The face turns in only once the player turned it: what first shows is how it is.
	let turned = $state(false);
	const hides = $derived(hideWord !== 'off');
	const open = $derived(card.kind !== 'none' && (!hides || shown));

	const turn = (): void => {
		shown = !shown;
		turned = true;
	};
</script>

{#snippet face()}
	{#if card.kind === 'civilian'}
		<span class="muted">{play.t('card.word')}</span>
		<span class="word">{card.word}</span>
		{#if big}
			<span class="hint">{play.t('card.civilianHint')}</span>
		{/if}
	{:else if card.kind === 'impostor'}
		<Icon icon={ICONS.masks} size={big ? 44 : 22} />
		<span class="impostor">{play.t('card.impostor')}</span>
		{#if big}
			<span class="hint">{play.t('card.impostorHint')}</span>
		{/if}
		<span class="muted">{play.t('card.category', { name: card.category.name })}</span>
	{/if}
{/snippet}

{#snippet sides()}
	{#key open}
		<span class={{ side: true, turned }}>
			{#if open}
				{@render face()}
				{#if hides}
					<span class="hide">
						<Icon icon={ICONS.eyeOff} size={16} />
						{play.t('card.tapToHide')}
					</span>
				{/if}
			{:else}
				<Icon icon={ICONS.eye} size={32} />
				<span class="see">{play.t('card.tapToSee')}</span>
			{/if}
		</span>
	{/key}
{/snippet}

<div class={{ flip: big }}>
	{#if hides}
		<button
			type="button"
			class={{ card: true, big, up: open }}
			aria-pressed={open}
			disabled={card.kind === 'none'}
			onclick={turn}
		>
			{@render sides()}
		</button>
	{:else}
		<div class={{ card: true, big, up: open }}>
			{@render sides()}
		</div>
	{/if}
</div>

<style>
	/* The big card turns in as the round starts, a little past and back. */
	.flip {
		animation: flip 520ms cubic-bezier(0.175, 0.885, 0.32, 1.275);
	}

	@keyframes flip {
		from {
			transform: perspective(1000px) rotateY(70deg);
		}
	}

	/* As wide as its column, up to the production client's, and centered in a wider one. */
	.card {
		box-sizing: border-box;
		display: block;
		width: 100%;
		max-width: var(--kit-piece);
		margin: 0 auto;
		padding: 12px;
		border: 1px solid rgb(255 255 255 / 18%);
		border-radius: 20px;
		background: rgb(255 255 255 / 8%);
		color: inherit;
		font: inherit;
		text-align: center;
	}

	.big {
		padding: 20px;
	}

	.up {
		background: rgb(255 255 255 / 14%);
	}

	button.card {
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	button.card:disabled {
		cursor: default;
	}

	button.card:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 3px;
	}

	:global(html:not([data-gamepad])) button.card:focus:not(:focus-visible) {
		outline: none;
	}

	/* One face at a time: the new one turns in from the side, never edge-on, so it's tappable from
	   the first frame. */
	.side {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0;
	}

	.side.turned {
		animation: turn 320ms linear;
	}

	@keyframes turn {
		from {
			transform: perspective(1000px) rotateY(70deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.flip,
		.side.turned {
			animation: none;
		}
	}

	.muted {
		color: rgb(255 255 255 / 70%);
	}

	.word {
		color: var(--kit-yellow);
		font-size: 24px;
		font-weight: 900;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}

	.big .word {
		font-size: 40px;
	}

	.impostor {
		font-size: 18px;
		font-weight: 900;
		line-height: 1.25;
	}

	.big .impostor {
		font-size: 26px;
	}

	.hint {
		margin-top: 4px;
	}

	.see {
		margin-top: 6px;
		font-weight: 700;
	}

	.hide {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		margin-top: 6px;
		color: rgb(255 255 255 / 70%);
		font-size: 12px;
	}
</style>
