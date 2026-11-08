<script lang="ts">
	// The player's own card: their word, or that they're the impostor, with the category. Only ever
	// drawn from their private view, on their own screen. Where the options hide it, it stays face
	// down until tapped, and turns face down again on a tap, so that nobody beside them reads it.
	import { Button } from '@partydita/game-kit';
	import type { HideWordMode } from '@partydita/protocol';
	import { tick } from 'svelte';
	import type { Play } from '../play';
	import type { Card } from '../screen';

	let {
		card,
		hideWord,
		play,
		small = false,
	}: {
		card: Card;
		hideWord: HideWordMode;
		play: Play;
		/** A reminder beside the phase, rather than the phase itself. */
		small?: boolean;
	} = $props();

	const id = $props.id();
	let turned = $state(false);
	const hides = $derived(hideWord !== 'off');
	const open = $derived(!hides || turned);
	let area: HTMLElement | undefined;

	const hold = (node: HTMLElement): (() => void) => {
		area = node;
		return () => (area = undefined);
	};

	// A press turns the card, and the focus goes to what turns it back, for the keyboard and a gamepad.
	const turn = async (to: boolean): Promise<void> => {
		const focused = area?.contains(area.ownerDocument.activeElement) ?? false;
		turned = to;
		await tick();
		if (focused) area?.querySelector('button')?.focus();
	};
</script>

<section class={{ card: true, small }} aria-labelledby="{id}-title" {@attach hold}>
	<h2 id="{id}-title" class="title">{play.t('card.title')}</h2>
	{#if card.kind === 'none'}
		<p class="waiting" role="status">{play.t('card.waiting')}</p>
	{:else if !open}
		<button type="button" class="back" onclick={() => turn(true)}>
			{play.t('card.show')}
		</button>
	{:else}
		<div class={{ face: true, impostor: card.kind === 'impostor' }}>
			{#if card.kind === 'civilian'}
				<p class="label">{play.t('card.word')}</p>
				<p class="word">{card.word}</p>
				<p class="category">
					{card.category.emoji}
					{play.t('card.category', { category: card.category.name })}
				</p>
				{#if !small}
					<p class="hint">{play.t('card.civilianHint')}</p>
				{/if}
			{:else}
				<p class="word">{play.t('card.impostor')}</p>
				<p class="category">
					{card.category.emoji}
					{play.t('card.category', { category: card.category.name })}
				</p>
				{#if !small}
					<p class="hint">{play.t('card.impostorHint')}</p>
				{/if}
			{/if}
		</div>
		{#if hides}
			<Button quiet onclick={() => turn(false)}>{play.t('card.hide')}</Button>
		{/if}
	{/if}
</section>

<style>
	.card {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		align-self: stretch;
		text-align: center;
	}

	.title {
		margin: 0;
		font-size: 0.875rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		opacity: 0.75;
		text-transform: uppercase;
	}

	p {
		margin: 0;
	}

	.waiting {
		opacity: 0.8;
	}

	/* Face down: the card's back, a finger-sized target as big as the card. */
	.back,
	.face {
		box-sizing: border-box;
		width: 100%;
		max-width: 340px;
		min-height: 150px;
		border-radius: 18px;
	}

	.back {
		display: grid;
		place-items: center;
		padding: 16px;
		border: 2px dashed rgb(255 255 255 / 45%);
		background:
			repeating-linear-gradient(45deg, rgb(255 255 255 / 6%) 0 12px, transparent 12px 24px), #2d2266;
		color: #fff;
		font: inherit;
		font-size: 1.125rem;
		font-weight: 700;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.back:active {
		transform: scale(0.98);
	}

	.back:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 3px;
	}

	:global(html:not([data-gamepad])) .back:focus:not(:focus-visible) {
		outline: none;
	}

	.face {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 6px;
		padding: 18px 16px;
		background: #fff6dc;
		color: #1d1440;
	}

	.face.impostor {
		background: #ff5d73;
		color: #1d1440;
	}

	.label {
		font-size: 0.875rem;
		font-weight: 600;
		opacity: 0.75;
	}

	.word {
		font-size: 2rem;
		font-weight: 800;
		line-height: 1.15;
		overflow-wrap: anywhere;
	}

	.hint {
		font-size: 0.9375rem;
		opacity: 0.85;
	}

	.small .back,
	.small .face {
		min-height: 0;
	}

	.small .back {
		min-height: 48px;
		font-size: 1rem;
	}

	.small .face {
		padding: 10px 14px;
	}

	.small .word {
		font-size: 1.375rem;
	}
</style>
