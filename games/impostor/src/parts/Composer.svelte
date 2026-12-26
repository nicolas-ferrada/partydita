<script lang="ts">
	// The player's clue, on their turn, as the production client's: "Your turn! Give a clue" over the
	// field, which holds no more than a clue's longest length, and "Send", and under them that it goes
	// by itself as time runs out, kept in sight while the phone's keyboard is open. What they type
	// goes out as a draft as they type, so that the last one counts if time runs out, and again as
	// the room comes back, and one too long even for a draft says so under the field, in the look of
	// the refusal it foretells. Enter sends the clue too. A refused clue gives the field the focus
	// back, its words selected to fix. While the field has the focus, Back leaves the field first,
	// and only the next one the table. One per turn: the next turn starts with an empty field.
	// On anyone else's turn, it holds its place alone, unseen, with nothing to type in or send, so
	// that the clues don't move as the turn comes to the player and goes on.
	import {
		followKeyboard,
		GameButton,
		Icon,
		ICONS,
		leaveOnBack,
		TextField,
	} from '@partydita/game-kit';
	import { IMPOSTOR_CLUE_MAX, IMPOSTOR_CLUE_WORDS, impostorDraftClue } from '@partydita/protocol';
	import { tick, untrack, type Snippet } from 'svelte';
	import { createClueDraft } from '../draft';
	import type { Play } from '../play';
	import { sayOwnRefusal } from '../refusals';

	let {
		round,
		turn,
		step,
		deadline,
		live,
		sending,
		refused,
		play,
		open = true,
		onsend,
		onwrite,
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
		/** It's the player's turn: else it holds the place alone, unseen and out of reach. */
		open?: boolean;
		onsend: (text: string) => void;
		/** The player wrote in the field. */
		onwrite?: () => void;
		/** What the room said of the clue, under the field. */
		children?: Snippet;
	} = $props();

	const id = $props.id();
	let text = $state('');
	// The words of the clue the player last sent, to select them again where it's refused.
	let sent = '';
	// The last draft was too long even for one: said under the field before the clue is sent, as a
	// refusal of it would be, since a draft too long won't count as the clue when time runs out.
	let tooLong = $state(false);
	let input: HTMLInputElement | undefined = $state();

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
		draft.see({ round, turn, step, mine: open, live, deadline });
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

	// Where a mouse and a keyboard are at hand, the field is ready to type in as the turn comes. A
	// phone's keyboard opens only on a tap of the player's own.
	$effect(() => {
		if (open && input?.ownerDocument.defaultView?.matchMedia('(pointer: fine)').matches) {
			input.focus();
		}
	});
</script>

<div
	class={{ composer: true, kept: !open }}
	aria-hidden={open ? undefined : 'true'}
	inert={!open}
	{@attach open && followKeyboard}
>
	<label class="prompt" for="{id}-clue">{play.t('clues.yourTurn')}</label>
	<div class="row">
		<div class="entry" {@attach leaveOnBack(play.claimBack)}>
			<TextField
				id="{id}-clue"
				bind:value={text}
				bind:input
				max={IMPOSTOR_CLUE_MAX}
				hint={play.t('clues.field', { words: IMPOSTOR_CLUE_WORDS })}
				enterkey="send"
				onenter={send}
				oninput={(typed) => {
					onwrite?.();
					draft.type(typed);
				}}
			/>
		</div>
		<GameButton narrow disabled={!live || sending} onclick={send}>
			{play.t('clues.send')}
		</GameButton>
	</div>
	<p class="auto">{play.t('clues.autoSend')}</p>
	{#if tooLong && refused === undefined}
		<p class="long" role="status">
			<span class="mark"><Icon icon={ICONS.info} size={20} /></span>
			<span>{sayOwnRefusal(play.t, 'refused.clueTooLong')}</span>
		</p>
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
		scroll-margin-bottom: calc(var(--keyboard, 0px) + var(--ui-space-2));
	}

	/* With the phone's keyboard open over the page's foot, it sits right above the keyboard, as wide
	   as the screen, whatever the game shows behind it, the field and "Send" on one line, on a sheet
	   cast upward. Its 6 px over and under the row keep the field where it was measured over the
	   keyboard. */
	.composer:global([data-keyboard]) {
		position: fixed;
		z-index: 1;
		right: 0;
		bottom: var(--keyboard);
		left: 0;
		max-width: none;
		flex-flow: row wrap;
		align-items: center;
		gap: var(--ui-space-1) var(--ui-space-3);
		padding: 6px calc(var(--ui-space-3) + env(safe-area-inset-right)) 6px
			calc(var(--ui-space-3) + env(safe-area-inset-left));
		border-radius: var(--ui-radius-card) var(--ui-radius-card) 0 0;
		background: var(--ui-sheet);
		box-shadow: var(--ui-lift-sheet);
	}

	.composer:global([data-keyboard]) .prompt,
	.composer:global([data-keyboard]) .auto {
		display: none;
	}

	/* Unseen, which no screen reader reads either. */
	.kept {
		visibility: hidden;
	}

	.composer:global([data-keyboard]) .row {
		flex: 1 1 260px;
		margin: 0;
	}

	/* Cramped, as on a phone turned sideways, with the strip and the header out of the way, what it
	   answers shows too, beside the field where the screen is wide enough, or over it. */
	.composer:global([data-cramped]) .prompt {
		display: block;
		flex: 0 1 auto;
	}

	.composer:global([data-keyboard]) .said {
		flex-basis: 100%;
	}

	.prompt {
		font: var(--ui-text-subheading);
	}

	.row {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		margin-top: var(--ui-space-2);
	}

	/* The field takes what "Send" leaves of the row. */
	.entry {
		flex: 1;
		min-width: 0;
	}

	/* As the refusal it foretells says it: in the notice's look, a sheet, lifted, with its icon. */
	.long {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		margin: var(--ui-space-2) 0 0;
		padding: var(--ui-space-3) var(--ui-space-4);
		border-radius: var(--ui-radius-notice);
		background: var(--ui-sheet);
		box-shadow: var(--ui-lift-2);
		color: var(--ui-text);
	}

	.mark {
		display: inline-flex;
		flex: none;
		color: var(--ui-muted);
	}

	/* Clear of the field's focus ring, which goes out of its edge. */
	.auto {
		margin: var(--ui-space-2) 0 0;
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* On a phone turned sideways, whose height is short, what it asks for beside the field, the rest
	   under them. */
	:global(html[data-sideways]) .composer {
		flex-flow: row wrap;
		align-items: center;
		gap: var(--ui-space-1) var(--ui-space-3);
		max-width: none;
	}

	:global(html[data-sideways]) .row {
		flex: 1 1 260px;
		margin: 0;
	}

	:global(html[data-sideways]) .said,
	:global(html[data-sideways]) .auto {
		flex-basis: 100%;
		margin-top: 0;
	}
</style>
