<script lang="ts">
	// The player's clue, on their turn: the field, what it answers and the button that sends it, kept
	// in sight while the phone's keyboard is open. What they type goes out as a draft as they type,
	// so that the last one counts if time runs out, and again as the room comes back. Enter sends the
	// clue too. One per turn: the next turn starts with an empty field.
	import { Button } from '@partydita/game-kit';
	import { impostorDraftClue } from '@partydita/protocol';
	import { untrack, type Snippet } from 'svelte';
	import { createClueDraft } from '../draft';
	import { followKeyboard } from '../keyboard';
	import type { Play } from '../play';

	let {
		round,
		turn,
		step,
		deadline,
		live,
		sending,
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
		play: Play;
		onsend: (text: string) => void;
		/** What the room said of the clue, under the field. */
		children?: Snippet;
	} = $props();

	const id = $props.id();
	let text = $state('');
	// The last draft was too long even for one: said under the field before the clue is sent.
	let tooLong = $state(false);

	const draft = untrack(() =>
		createClueDraft({
			send: (at, words) => {
				void play
					.act(impostorDraftClue(at.round, at.turn, words), { atStep: at.step })
					.then((outcome) => {
						tooLong = !outcome.ok && outcome.why === 'refused' && outcome.code === 'clue_too_long';
					});
			},
			clock: play.clock,
			timers: play.timers,
		}),
	);

	$effect(() => {
		draft.see({ round, turn, step, mine: true, live, deadline });
	});

	$effect(() => () => draft.stop());

	const blank = $derived(text.trim() === '');

	const send = (): void => {
		if (live && !sending && !blank) onsend(text);
	};

	// Enter sends it, as the phone keyboard's own key does, but not while a word is being composed.
	const onkey = (event: KeyboardEvent): void => {
		if (event.key !== 'Enter' || event.isComposing) return;
		event.preventDefault();
		send();
	};

	// Where a mouse and a keyboard are at hand, the field is ready to type in as the turn comes. A
	// phone's keyboard opens only on a tap of the player's own.
	const ready = (input: HTMLInputElement): void => {
		if (input.ownerDocument.defaultView?.matchMedia('(pointer: fine)').matches) input.focus();
	};
</script>

<div class="composer" {@attach followKeyboard}>
	<label class="prompt" for="{id}-clue">{play.t('clues.yourTurn')}</label>
	<div class="row">
		<input
			id="{id}-clue"
			type="text"
			value={text}
			placeholder={play.t('clues.field')}
			autocomplete="off"
			enterkeyhint="send"
			onkeydown={onkey}
			oninput={(event) => {
				text = event.currentTarget.value;
				draft.type(text);
			}}
			{@attach ready}
		/>
		<Button disabled={!live || sending || blank} onclick={send}>
			{play.t(sending ? 'clues.sending' : 'clues.send')}
		</Button>
	</div>
	<p class="hint">{play.t(tooLong ? 'refused.clueTooLong' : 'clues.hint')}</p>
	<div class="said">{@render children?.()}</div>
</div>

<style>
	.composer {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 12px;
		border-radius: 16px;
		background: #2d2266;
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
		flex-flow: row wrap;
		align-items: center;
		gap: 4px 12px;
		padding: 6px 12px;
		border-radius: 16px 16px 0 0;
		box-shadow: 0 -4px 16px rgb(0 0 0 / 35%);
	}

	.composer:global([data-keyboard]) .row {
		flex: 1 1 260px;
	}

	.composer:global([data-keyboard]) .hint {
		display: none;
	}

	.composer:global([data-keyboard]) .said {
		flex-basis: 100%;
	}

	.prompt {
		font-weight: 700;
		color: #ffd166;
	}

	.row {
		display: flex;
		gap: 8px;
	}

	input {
		box-sizing: border-box;
		flex: 1;
		min-width: 0;
		min-height: 44px;
		padding: 0 14px;
		border: 2px solid rgb(255 255 255 / 40%);
		border-radius: 12px;
		background: #fff;
		color: #1d1440;
		/* 16px or more, so that iOS doesn't zoom the page in as the field takes the focus. */
		font: inherit;
		font-size: 1rem;
	}

	input:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	.hint {
		margin: 0;
		font-size: 0.875rem;
		opacity: 0.8;
	}
</style>
