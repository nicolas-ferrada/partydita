<script lang="ts">
	// The turn's foot, as the production client's, shown to everyone: on the player's turn, ringed in
	// the pink game-kit marks whose turn it is with, "Your turn!" beside "Risk the word", or while
	// they risk it, Cancel and Send, which waits for every hidden tile, their place kept unseen on a
	// computer on anyone else's turn, for one who plays the word; and the game's
	// own keys, a phone's QWERTY in the view's alphabet, the letters asked filled with ink words: in the
	// primary's yellow where they're in the word, and in danger, struck out, where they aren't. Only
	// the player whose turn it is presses a letter, which asks for it, or while they risk the word,
	// types it into the next hidden tile, with a key to erase the last; on anyone else's turn, the
	// keys are faded as what can't be used. Every other key is off, but keeps the focus, so that the
	// keyboard and a gamepad never lose their place, and a control that goes as the turn changes
	// gives the focus to the nearest that stays. While the word is risked, a physical keyboard types
	// it too, Backspace erasing and Enter sending, and Back (Escape, a controller's B) cancels it. The
	// phone's keyboard never opens. A press that asks, types or sends taps. On the audience's seat's
	// turn, someone in the audience presses a letter as a player would, which is their vote, as often
	// as they change it, and never risks the word.
	import { GameButton, Icon, ICONS as KIT_ICONS, pageKeys } from '@partydita/game-kit';
	import {
		hiddenWordGuess,
		hiddenWordLetter,
		type HiddenWordPhaseViews,
	} from '@partydita/protocol';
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
		audience = false,
		plays = false,
		live,
		sending,
		short,
		onletter,
	}: {
		view: HiddenWordPhaseViews['turn'];
		play: Play;
		risking: Risking;
		/** It's the player's own turn: in the audience, its seat's. */
		mine: boolean;
		/** The player is in the audience, whose seat only asks for letters. */
		audience?: boolean;
		/** The player has turns of their own this word: seated, and not in the audience. */
		plays?: boolean;
		/** The room is live: while it opens again, nothing goes out, and the keys wait. */
		live: boolean;
		/** A letter or the word is on its way. */
		sending: boolean;
		short: boolean;
		/** A letter the player asked for, lowercase, as it goes. */
		onletter?: (letter: string) => void;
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
		onletter?.(letter);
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

	// A physical keyboard, while the word is risked, through game-kit's page keys, which leave alone
	// what isn't the game's.
	const physical = (event: KeyboardEvent, focused: Element | null): boolean => {
		const onLetter =
			focused instanceof HTMLElement &&
			foot?.contains(focused) === true &&
			focused.dataset.letter !== undefined;
		const typed = typedKey(event, {
			alphabet: view.alphabet,
			guessed: view.guessed,
			full,
			controlFocused: focused !== null && focused !== focused.ownerDocument.body && !onLetter,
		});
		if (typed === null) return false;
		if (typed.kind === 'letter') press(typed.letter);
		else if (typed.kind === 'erase') risking.erase();
		else send();
		return true;
	};
</script>

<!-- "Risk the word", which opens the word to risk where `live`, else its place alone. -->
{#snippet open(live: boolean)}
	<div class="row open">
		<span class="sign">{play.t('phase.yourTurn')}</span>
		<GameButton
			look="secondary"
			narrow
			icon={KIT_ICONS.lightbulb}
			onclick={() => live && risking.open()}
		>
			{play.t('guess.open')}
		</GameButton>
	</div>
{/snippet}

<div
	class={{ keys: true, short, lit: mine }}
	bind:this={foot}
	{@attach risked && pageKeys(physical)}
>
	{#if risked}
		<div class="row">
			<GameButton look="secondary" narrow onclick={() => risking.cancel()}
				>{play.t('guess.cancel')}</GameButton
			>
			<div class="send">
				<GameButton disabled={!live || sending || !full} onclick={send}>
					{play.t('guess.send')}
				</GameButton>
			</div>
		</div>
	{:else if mine && !audience}
		{@render open(true)}
	{:else if plays}
		<!-- On anyone else's turn, its place on a computer, unseen, where the turn sits in the middle
		     of what the keys leave, so that the turn doesn't move as it goes on; a phone's turn sits
		     at the top, and its keys keep the room. -->
		<div class="kept" aria-hidden="true" inert>{@render open(false)}</div>
	{/if}
	<div
		class={{ grid: true, off: !mine || !live }}
		style:grid-template-columns="repeat({grid.columns}, minmax(0, 1fr))"
	>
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
		padding: var(--ui-space-2) var(--ui-space-3) var(--ui-space-3);
	}

	.keys.short {
		padding: 0 var(--ui-space-3) var(--ui-space-2);
	}

	/* On the player's turn, a ring around the keys, drawn inside them so that nothing moves as it
	   comes and goes: with the keys at full strength and "Your turn!" beside "Risk the word", it says
	   whose turn it is by more than its color. */
	.keys.lit {
		border-radius: var(--ui-radius-card);
		box-shadow: inset 0 0 0 var(--ui-size-ring) var(--ui-tip);
	}

	.row {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		margin-bottom: var(--ui-space-3);
	}

	.short .row {
		margin-bottom: var(--ui-space-2);
	}

	.open {
		flex-wrap: wrap;
		justify-content: center;
	}

	/* "Your turn!", as the header's: in the pink game-kit marks whose turn it is with, filled. */
	.sign {
		padding: 0 var(--ui-space-3);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-tip);
		color: var(--ui-ink);
		font: var(--ui-text-label);
		line-height: 28px;
	}

	.kept {
		display: none;
		visibility: hidden;
	}

	:global(html[data-layout='computer']) .kept {
		display: block;
	}

	.send {
		flex: 1;
		min-width: 0;
	}

	/* Every key the same width, in half keys, the shorter rows centered. */
	.grid {
		display: grid;
		grid-auto-rows: 44px;
		gap: var(--ui-space-2) var(--ui-space-1);
	}

	.short .grid {
		grid-auto-rows: 40px;
	}

	/* Off the player's turn, or while the room opens again, every key at the one look of what can't
	   be used. */
	.grid.off {
		opacity: var(--ui-disabled);
	}

	/* A letter still to ask, on the theme's surface. */
	.key {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: var(--ui-radius-segment);
		background: var(--ui-surface);
		color: var(--ui-text);
		font: var(--ui-text-button);
		line-height: 1;
		cursor: default;
		user-select: none;
		/* No double-tap zoom, so a tap acts at once, and the key itself answers it. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.key.on {
		cursor: pointer;
	}

	/* A letter asked, filled with ink words: in the primary's yellow where it's in the word, as its
	   tiles on the board, and in danger, struck out, where it isn't, so that the line says it where
	   colors don't. */
	.key.hit {
		background: var(--ui-primary);
		color: var(--ui-ink);
	}

	.key.miss {
		background: var(--ui-danger);
		color: var(--ui-ink);
		text-decoration-line: line-through;
		text-decoration-thickness: 2px;
	}

	.key.erase {
		background: var(--ui-raised);
		color: var(--ui-text);
		cursor: pointer;
	}

	/* Under a mouse, as every fill: a little brighter; a press presses it in. */
	@media (hover: hover) {
		.key.on:hover,
		.key.erase:hover {
			filter: brightness(1.08);
		}
	}

	.key.on:active,
	.key.erase:active {
		transform: scale(0.97);
	}

	/* The theme's ring, closer than its usual 3 px: the keys are 4 px apart, and a neighbor would cover
	   it. */
	.key:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: 1px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .key:focus:not(:focus-visible) {
		outline: none;
	}
</style>
