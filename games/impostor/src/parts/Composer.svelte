<script lang="ts">
	// The player's clue, on their turn, as the production client's: "Your turn! Give a clue", the
	// first time a tip over the field, the field and "Send", and under them that it goes by itself
	// as time runs out, kept in sight while the phone's keyboard is open. What they type goes out as a
	// draft as they type, so that the last one counts if time runs out, and again as the room comes
	// back, and one too long even for a draft says so under the field. Enter sends the clue too. A
	// refused clue gives the field the focus back, its words selected to fix. One per turn: the next
	// turn starts with an empty field.
	import { GameButton, takeTip, Tip } from '@partydita/game-kit';
	import { IMPOSTOR_CLUE_WORDS, impostorDraftClue } from '@partydita/protocol';
	import { tick, untrack, type Snippet } from 'svelte';
	import { createClueDraft } from '../draft';
	import { followKeyboard } from '../keyboard';
	import type { Play } from '../play';
	import { sayRefusal } from '../refusals';

	let {
		round,
		turn,
		step,
		deadline,
		live,
		sending,
		refused,
		play,
		onsend,
		children,
	}: {
		round: number;
		/** The turn in the round, from 0. */
		turn: number;
		step: number;
		/** When the turn ends, on the server's clock, or null. */
		deadline: number | null;
		/** The room is live: while it opens again, nothing goes out. */
		live: boolean;
		/** The clue is on its way. */
		sending: boolean;
		/** The room's last refusal of the clue, a new one each time, or undefined. */
		refused: object | undefined;
		play: Play;
		onsend: (text: string) => void;
		/** What the room said of the clue, under the field. */
		children?: Snippet;
	} = $props();

	const id = $props.id();
	let text = $state('');
	// The words of the clue the player last sent, to select them again where it's refused.
	let sent = '';
	// The player wrote in the field: the tip goes.
	let wrote = $state(false);
	// The last draft was too long even for one: said under the field before the clue is sent, as a
	// refusal of it would be, since a draft too long won't count as the clue when time runs out.
	let tooLong = $state(false);
	let input: HTMLInputElement | undefined;

	const draft = untrack(() =>
		createClueDraft({
			send: (at, words) =>
				play.act(impostorDraftClue(at.round, at.turn, words), { atStep: at.step }),
			heard: (long) => (tooLong = long),
			clock: play.clock,
			timers: play.timers,
		}),
	);

	$effect(() => {
		draft.see({ round, turn, step, mine: true, live, deadline });
	});

	$effect(() => () => draft.stop());

	// A refused clue: back in the field to fix it, its words selected if they're still the ones sent.
	$effect(() => {
		if (refused === undefined) return;
		void tick().then(() => {
			input?.focus();
			if (input && text === sent) input.select();
		});
	});

	const blank = $derived(text.trim() === '');

	const send = (): void => {
		if (!live || sending || blank) return;
		sent = text;
		onsend(text);
	};

	// Enter sends it, as the phone keyboard's own key does, but not while a word is being composed.
	const onkey = (event: KeyboardEvent): void => {
		if (event.key !== 'Enter' || event.isComposing) return;
		event.preventDefault();
		send();
	};

	// Where a mouse and a keyboard are at hand, the field is ready to type in as the turn comes. A
	// phone's keyboard opens only on a tap of the player's own.
	const ready = (field: HTMLInputElement): (() => void) => {
		input = field;
		if (field.ownerDocument.defaultView?.matchMedia('(pointer: fine)').matches) field.focus();
		return () => (input = undefined);
	};
</script>

<div class="composer" {@attach followKeyboard}>
	<label class="prompt" for="{id}-clue">{play.t('clues.yourTurn')}</label>
	<Tip
		text={play.t('tip.clue')}
		when
		done={wrote || sending}
		hold={8_000}
		take={() => takeTip(play.memory, 'clue')}
	/>
	<div class="row">
		<input
			id="{id}-clue"
			type="text"
			value={text}
			placeholder={play.t('clues.field', { words: IMPOSTOR_CLUE_WORDS })}
			autocomplete="off"
			enterkeyhint="send"
			onkeydown={onkey}
			oninput={(event) => {
				text = event.currentTarget.value;
				wrote = true;
				draft.type(text);
			}}
			{@attach ready}
		/>
		<GameButton narrow disabled={!live || sending} onclick={send}>
			{play.t('clues.send')}
		</GameButton>
	</div>
	<p class="auto">{play.t('clues.autoSend')}</p>
	{#if tooLong && refused === undefined}
		<p class="long" role="status">{sayRefusal(play.t, 'refused.clueTooLong')}</p>
	{/if}
	<div class="said">{@render children?.()}</div>
</div>

<style>
	/* No wider than the production client's column, centered in a wider one. */
	.composer {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		width: 100%;
		max-width: var(--kit-piece);
		margin-inline: auto;
		/* Scrolled into view with the room it needs above the keyboard. */
		scroll-margin-bottom: calc(var(--keyboard, 0px) + 8px);
	}

	/* With the phone's keyboard open over the page's foot, it sits right above the keyboard, as wide
	   as the screen, whatever the game shows behind it. Turned sideways, the keyboard leaves little
	   height under the strip, so what it answers goes beside the field, on one line, where the screen
	   is wide enough. */
	.composer:global([data-keyboard]) {
		position: fixed;
		z-index: 1;
		right: 0;
		bottom: var(--keyboard);
		left: 0;
		max-width: none;
		flex-flow: row wrap;
		align-items: center;
		gap: 4px 12px;
		padding: 6px 12px;
		border-radius: 16px 16px 0 0;
		background: var(--kit-bottom);
		box-shadow: 0 -4px 16px rgb(0 0 0 / 35%);
	}

	.composer:global([data-keyboard]) .prompt,
	.composer:global([data-keyboard]) .auto,
	.composer:global([data-keyboard]) :global(.tip) {
		display: none;
	}

	.composer:global([data-keyboard]) .row {
		flex: 1 1 260px;
		margin: 0;
	}

	.composer:global([data-keyboard]) .said {
		flex-basis: 100%;
	}

	.prompt {
		font-size: 17px;
		font-weight: 800;
	}

	.row {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-top: 8px;
	}

	input {
		box-sizing: border-box;
		flex: 1;
		min-width: 0;
		height: 56px;
		padding: 0 16px;
		border: 0;
		border-radius: 16px;
		background: rgb(255 255 255 / 10%);
		color: #fff;
		/* 16px or more, so that iOS doesn't zoom the page in as the field takes the focus. */
		font: inherit;
		font-size: 16px;
		letter-spacing: 0.5px;
	}

	input::placeholder {
		color: var(--kit-on-surface-variant);
		opacity: 1;
	}

	input:focus {
		outline: 2px solid var(--kit-pink);
		outline-offset: -2px;
	}

	.long {
		margin: 8px 0 0;
		color: var(--kit-yellow);
	}

	.auto {
		margin: 4px 0 0;
		color: rgb(255 255 255 / 70%);
		font-size: 12px;
	}
</style>
