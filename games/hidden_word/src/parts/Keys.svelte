<script lang="ts">
	// The turn's foot, as the production client's, shown to everyone: on the player's turn, "Risk the
	// word", or while they risk it, Cancel and Send, which waits for every hidden tile; and the game's
	// own keys, a phone's QWERTY in the view's alphabet, the letters asked in yellow where they're in
	// the word and struck out in red where they aren't. Only the player whose turn it is presses a
	// letter, which asks for it, or while they risk the word, types it into the next hidden tile, with
	// a key to erase the last. Every other key is off, but keeps the focus, so that the keyboard and a
	// gamepad never lose their place, and a control that goes as the turn changes gives the focus to
	// the nearest that stays. While the word is risked, a physical keyboard types it too, Backspace
	// erasing and Enter sending, and Back (Escape, a controller's B) cancels it. The phone's keyboard
	// never opens. A press that asks, types or sends taps.
	import { GameButton, Icon, ICONS as KIT_ICONS } from '@partydita/game-kit';
	import {
		hiddenWordGuess,
		hiddenWordLetter,
		type HiddenWordPhaseViews,
	} from '@partydita/protocol';
	import { channelsOf, MISS_RED } from '../balloon';
	import { ICONS } from '../icons';
	import { keepFocus } from '../keepFocus.svelte';
	import { keyGrid, keyLook } from '../keyboard';
	import type { Play } from '../play';
	import type { Risking } from '../risking.svelte';
	import { typedKey } from '../typing';

	let {
		view,
		play,
		risking,
		mine,
		live,
		sending,
		short,
	}: {
		view: HiddenWordPhaseViews['turn'];
		play: Play;
		risking: Risking;
		/** It's the player's own turn. */
		mine: boolean;
		/** The room is live: while it opens again, nothing goes out, and the keys wait. */
		live: boolean;
		/** A letter or the word is on its way. */
		sending: boolean;
		short: boolean;
	} = $props();

	const risked = $derived(risking.typed !== null);
	const full = $derived(risking.left === 0);
	/** The player can press a letter that's still free. */
	const pressable = $derived(mine && live && !sending);
	const grid = $derived(keyGrid(view.alphabet, risked));

	// Each press that does something taps, as the production client's: a letter asked or typed in,
	// and the word sent.
	const press = (letter: string): void => {
		if (!pressable || keyLook(letter, view) !== 'free') return;
		if (risking.typed !== null) {
			if (full) return;
			play.sound.play('tap');
			risking.type(letter);
			return;
		}
		const action = hiddenWordLetter(view, letter);
		if (!action) return;
		play.sound.play('tap');
		play.send('letter', action);
	};

	const send = (): void => {
		const typed = risking.typed;
		if (typed === null || !live || sending) return;
		const action = hiddenWordGuess(view, typed);
		if (!action) return;
		play.sound.play('tap');
		play.send('guess', action);
	};

	let foot = $state<HTMLElement>();
	keepFocus(
		() => foot,
		() => `${mine}:${risked}:${full}:${pressable}:${view.turn}`,
	);

	// Back cancels the word risked, rather than take the player back to the plaza.
	$effect(() => (risked ? play.claimBack(() => risking.cancel()) : undefined));

	// A physical keyboard, while the word is risked, unless a layer covers the game, which then takes
	// nothing, or a field has the focus.
	const physical = (at: HTMLElement): (() => void) | undefined => {
		if (!risked) return undefined;
		const page = at.ownerDocument;
		const onKey = (event: KeyboardEvent): void => {
			if (event.defaultPrevented || at.closest('[inert], [aria-hidden="true"]') !== null) return;
			const active = page.activeElement;
			if (active instanceof HTMLElement && active.matches('input, textarea, select')) return;
			if (active instanceof HTMLElement && active.isContentEditable) return;
			const onLetter =
				active instanceof HTMLElement && at.contains(active) && active.dataset.letter !== undefined;
			const typed = typedKey(event, {
				alphabet: view.alphabet,
				guessed: view.guessed,
				full,
				controlFocused: active !== null && active !== page.body && !onLetter,
			});
			if (typed === null) return;
			// Its own: neither the page's Enter nor a focused key's press.
			event.preventDefault();
			if (typed.kind === 'letter') press(typed.letter);
			else if (typed.kind === 'erase') risking.erase();
			else send();
		};
		// On the document, so that it comes before the page's own keys on its window.
		page.addEventListener('keydown', onKey);
		return () => page.removeEventListener('keydown', onKey);
	};
</script>

<div
	class={{ keys: true, short }}
	bind:this={foot}
	{@attach physical}
	style:--miss={MISS_RED}
	style:--miss-rgb={channelsOf(MISS_RED).join(' ')}
>
	{#if risked}
		<div class="row">
			<GameButton text narrow onclick={() => risking.cancel()}>{play.t('guess.cancel')}</GameButton>
			<div class="send">
				<GameButton disabled={!live || sending || !full} onclick={send}>
					{play.t('guess.send')}
				</GameButton>
			</div>
		</div>
	{:else if mine}
		<div class="row open">
			<GameButton outlined narrow icon={KIT_ICONS.lightbulb} onclick={() => risking.open()}>
				{play.t('guess.open')}
			</GameButton>
		</div>
	{/if}
	<div class="grid" style:grid-template-columns="repeat({grid.columns}, minmax(0, 1fr))">
		{#each grid.keys as key (key.letter ?? '')}
			{@const area = `${key.row} / ${key.column} / span 1 / span ${key.span}`}
			{#if key.letter === null}
				<button
					type="button"
					class="key erase"
					style:grid-area={area}
					aria-label={play.t('guess.erase')}
					onclick={() => risking.erase()}
				>
					<Icon icon={ICONS.backspace} size={20} />
				</button>
			{:else}
				{@const letter = key.letter}
				{@const look = keyLook(letter, view)}
				{@const on = pressable && look === 'free'}
				<button
					type="button"
					class={['key', look, { on }]}
					style:grid-area={area}
					data-letter={letter}
					aria-disabled={!on}
					onclick={() => press(letter)}
				>
					{letter.toUpperCase()}
				</button>
			{/if}
		{/each}
	</div>
</div>

<style>
	/* No wider than the production client's column, centered in a wider one, so no key reads stretched. */
	.keys {
		box-sizing: border-box;
		max-width: var(--kit-piece);
		margin-inline: auto;
		padding: 6px 12px 12px;
	}

	.keys.short {
		padding: 2px 12px 8px;
	}

	.row {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-bottom: 10px;
	}

	.short .row {
		margin-bottom: 6px;
	}

	.open {
		justify-content: center;
	}

	.send {
		flex: 1;
		min-width: 0;
	}

	/* Every key the same width, in half keys, the shorter rows centered. */
	.grid {
		display: grid;
		grid-auto-rows: 44px;
		row-gap: 7px;
	}

	.short .grid {
		grid-auto-rows: 40px;
	}

	/* Off, as a letter still to ask while the player can't press it, clearly so. */
	.key {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 0;
		margin: 0 2.5px;
		padding: 0;
		border: 0;
		border-radius: 8px;
		background: rgb(255 255 255 / 3%);
		color: rgb(255 255 255 / 27%);
		font: inherit;
		font-size: 18px;
		font-weight: 800;
		line-height: 1;
		cursor: default;
		user-select: none;
		/* No double-tap zoom, so a tap acts at once, and the key itself answers it. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.key.on {
		background: rgb(255 255 255 / 14%);
		color: #fff;
		cursor: pointer;
	}

	.key.hit {
		background: rgb(var(--kit-yellow-rgb) / 85%);
		color: var(--kit-ink);
	}

	.key.miss {
		background: rgb(var(--miss-rgb) / 30%);
		color: rgb(255 255 255 / 75%);
		text-decoration-line: line-through;
		text-decoration-color: var(--miss);
		text-decoration-thickness: 3px;
	}

	.key.erase {
		background: rgb(255 255 255 / 22%);
		color: #fff;
		cursor: pointer;
	}

	@media (hover: hover) {
		.key.on:hover,
		.key.erase:hover {
			background-image: linear-gradient(rgb(255 255 255 / 8%), rgb(255 255 255 / 8%));
		}
	}

	.key.on:active,
	.key.erase:active {
		background-image: linear-gradient(rgb(255 255 255 / 10%), rgb(255 255 255 / 10%));
	}

	.key:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 1px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .key:focus:not(:focus-visible) {
		outline: none;
	}
</style>
