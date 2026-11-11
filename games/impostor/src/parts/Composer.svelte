<script lang="ts">
	// The player's clue, on their turn, as the production client's: "Your turn! Give a clue", the
	// first time a tip over the field, the field, which holds no more than a clue's longest length,
	// and "Send", and under them that it goes by itself as time runs out, kept in sight while the
	// phone's keyboard is open. What they type goes out as a draft as they type, so that the last
	// one counts if time runs out, and again as the room comes back, and one too long even for a
	// draft says so under the field. Enter sends the clue too. A refused clue gives the field the
	// focus back, its words selected to fix. While the field has the focus, Back leaves the field
	// first, and only the next one the table. One per turn: the next turn starts with an empty
	// field.
	import {
		followKeyboard,
		GameButton,
		leaveOnBack,
		takeTip,
		TextField,
		Tip,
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

	// Where a mouse and a keyboard are at hand, the field is ready to type in as the turn comes. A
	// phone's keyboard opens only on a tap of the player's own.
	$effect(() => {
		if (input?.ownerDocument.defaultView?.matchMedia('(pointer: fine)').matches) input.focus();
	});
</script>

<div class="composer" {@attach followKeyboard}>
	<label class="prompt" for="{id}-clue">{play.t('clues.yourTurn')}</label>
	<Tip
		text={play.t('tip.clue')}
		when
		done={wrote || sending}
		hold={8_000}
		take={() => takeTip(play.memory, 'clue', play)}
	/>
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
					wrote = true;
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
		<p class="long" role="status">{sayOwnRefusal(play.t, 'refused.clueTooLong')}</p>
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
	   as the screen, whatever the game shows behind it, the field and "Send" on one line. */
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
		padding: 6px calc(12px + env(safe-area-inset-right)) 6px calc(12px + env(safe-area-inset-left));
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
		font-size: 17px;
		font-weight: 800;
	}

	.row {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-top: 8px;
	}

	/* The field takes what "Send" leaves of the row. */
	.entry {
		flex: 1;
		min-width: 0;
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
