<script lang="ts">
	// A turn's phase, under the header and the turn order, as the production client's: the word's clue,
	// its category, big over its board; the word's board, with the letters the player types into it
	// while risking it, and over its middle for a moment, as the turn becomes the player's, the call
	// that says so; then in a row, the balloon, how many mistakes of how many pop it, what just
	// happened under it, coming in with each turn, in the primary's yellow for a letter that's there
	// and in danger's words for a mistake, and a dot for each mistake the balloon takes, those made
	// filled; under the one the audience's seat asked for, how much of the audience voted it, and the
	// words already risked.
	// Under them, to the player whose turn it is, how each move scores, in one line on a short place,
	// or while they risk the word, how many letters it still needs; on the seat's turn, to someone in
	// the audience, that their letter is a vote, or which one they voted for; to one who watches, that
	// they play from the next word. Each of these lines has its place kept from the word's start,
	// unseen until it's said, so that nothing moves as the turn goes on. The keys are the frame's
	// foot (`Keys.svelte`).
	import { AudienceLine, Enter, Panel } from '@partydita/game-kit';
	import {
		AUDIENCE_SEAT,
		HIDDEN_WORD_POINTS,
		type HiddenWordPhaseViews,
	} from '@partydita/protocol';
	import { lastLineOf } from '../lastMove';
	import { HIDDEN_WORD } from '../lobby/options';
	import Balloon from '../parts/Balloon.svelte';
	import Board from '../parts/Board.svelte';
	import Clue from '../parts/Clue.svelte';
	import TurnCall from '../parts/TurnCall.svelte';
	import type { Play } from '../play';
	import type { Risking } from '../risking.svelte';
	import type { Called } from '../turnCall';

	let {
		view,
		play,
		watching,
		mine,
		audience = false,
		voted = null,
		voteKey = null,
		risking,
		short,
		called = null,
	}: {
		view: HiddenWordPhaseViews['turn'];
		play: Play;
		/** The player has no seat this word. */
		watching: boolean;
		/** It's the player's own turn: in the audience, its seat's. */
		mine: boolean;
		/** The player is in the audience, whose seat only asks for letters, each of its members' a vote. */
		audience?: boolean;
		/** In the audience, the letter the player voted for on this turn, lowercase, or null. */
		voted?: string | null;
		/** The key of the audience's vote for the letter its seat just asked for, or null. */
		voteKey?: string | null;
		risking: Risking;
		short: boolean;
		/** The call on this turn, that it has become the player's, once made; else null. */
		called?: Called | null;
	} = $props();

	const t = $derived(play.t);

	const last = $derived.by(() => {
		const move = view.last;
		const line = move === null ? null : lastLineOf(move);
		if (move === null || line === null) return null;
		const name = play.nameOf(move.by);
		switch (line.text) {
			case 'last.guess':
				return { text: t(line.text, { name, text: line.word }), missed: true };
			case 'last.timeout':
				return { text: t(line.text, { name }), missed: true };
			case 'last.letterMany':
				return {
					text: t(line.text, { name, letter: line.letter, count: line.count }),
					missed: false,
				};
			default:
				return { text: t(line.text, { name, letter: line.letter }), missed: line.missed };
		}
	});

	const tried = $derived(view.wrongWords.map(({ text }) => t('triedWord', { text })).join(', '));

	// The audience's seat plays this word, so that the line of its vote comes after each of its turns.
	const seated = $derived(view.players.includes(AUDIENCE_SEAT));

	const left = $derived(risking.left);

	// The call on the turn on screen only, never one a turn before.
	const call = $derived(called?.turn === view.turn ? called : null);
</script>

<div class={{ turn: true, short }}>
	<Clue category={view.category} {short} />
	<!-- The call that the turn is the player's, over the board's middle, drawn over it. -->
	<div class="word">
		<Board board={view.board} round={view.round} typed={risking.typed ?? []} />
		<TurnCall turn={call?.turn ?? null} words={call ? t(`call.${call.call}`) : null} />
	</div>
	<div class="state">
		<div class="balloon">
			<Balloon misses={view.misses} max={view.maxMisses} scale={short ? 0.45 : 0.6} />
		</div>
		<div class="words">
			<p class="count">{t('balloon', { misses: view.misses, max: view.maxMisses })}</p>
			{#if last}
				{#key view.turn}
					<Enter>
						<p class={{ last: true, missed: last.missed }}>{last.text}</p>
					</Enter>
				{/key}
			{/if}
		</div>
		<!-- The words beside them say it: screen readers skip it. -->
		<span class="dots" aria-hidden="true">
			{#each { length: view.maxMisses }, i (i)}
				<span class={{ dot: true, made: i < view.misses }}></span>
			{/each}
		</span>
	</div>
	<!-- Every line a turn can bring has its place kept, unseen until it's said, so that nothing moves
	     as the turn goes on: the audience's vote while its seat plays the word, the words already
	     risked, and to one who plays, what their turn says. -->
	{#if seated}
		<div class="crowd">
			<AudienceLine
				kit={play.kit}
				game={HIDDEN_WORD}
				{voteKey}
				option={(index) => ([...view.alphabet][index] ?? '').toUpperCase()}
				keep
			/>
		</div>
	{/if}
	<p class={{ tried: true, unseen: tried === '' }}>{t('tried', { words: tried })}</p>
	<div class="then">
		{#if watching}
			<Panel><p class="watching">{t('watching')}</p></Panel>
		{:else if audience}
			<p class={{ vote: true, unseen: !mine }}>
				{voted === null ? t('audience.turn') : t('audience.voted', { letter: voted.toUpperCase() })}
			</p>
		{:else}
			<p class={{ help: true, unseen: !mine }}>
				{#if left === null}
					{short
						? t('turn.helpShort')
						: t('turn.help', {
								letter: HIDDEN_WORD_POINTS.letter,
								guess: HIDDEN_WORD_POINTS.guess,
							})}
				{:else if left === 0}
					{t('guess.ready')}
				{:else if left === 1}
					{t('guess.leftOne')}
				{:else}
					{t('guess.left', { count: left })}
				{/if}
			</p>
		{/if}
	</div>
</div>

<style>
	p {
		margin: 0;
		text-align: center;
	}

	/* The board, close under its clue, the call's place. */
	.word {
		position: relative;
		margin-top: var(--ui-space-2);
	}

	/* The balloon, its words and its dots in a row under the board, as wide as the column. */
	.state {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		margin-top: var(--ui-space-3);
	}

	.short .state {
		margin-top: var(--ui-space-2);
	}

	.balloon {
		display: flex;
		flex: none;
	}

	.words {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}

	.words p {
		text-align: start;
	}

	.count {
		font: var(--ui-text-subheading);
	}

	/* What just happened: a letter that's there in the primary's yellow, heavy, as its tiles and its
	   key, and any mistake in the words danger reads in, as a missed key's fill. */
	.last {
		color: var(--ui-primary);
		font: var(--ui-text-small);
		font-weight: 700;
	}

	.last.missed {
		color: var(--ui-danger-words);
		font-weight: 400;
	}

	/* A dot for each mistake the balloon takes, those made filled in danger, wrapping before the words
	   get too narrow. */
	.dots {
		display: flex;
		flex: 0 1 auto;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: var(--ui-space-1);
		max-width: 40%;
	}

	.dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--ui-raised);
	}

	.dot.made {
		background: var(--ui-danger);
	}

	.tried {
		margin-top: var(--ui-space-2);
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* Unseen, which no screen reader reads either. */
	.unseen {
		visibility: hidden;
	}

	/* On a phone, the turn sits at the top, where a line coming under the balloon moves only what's
	   under it, and the turn is short of room under the strip: the places of the audience's line and
	   the words already risked are a computer's, where the turn sits in the middle of the height. */
	:global(html:not([data-layout='computer'])) .tried.unseen,
	:global(html:not([data-layout='computer'])) .crowd :global(.kept) {
		display: none;
	}

	/* A little closer than the turn's parts were before the clue came over the board, so that a
	   computer's turn still fits what its keys leave at 1280×720. */
	.then {
		margin-top: var(--ui-space-3);
	}

	.short .then {
		margin-top: var(--ui-space-2);
	}

	/* Low on the sky, where its foot under a bubble takes the quieter words under 4.5:1: in the
	   theme's words. */
	.help {
		font: var(--ui-text-small);
	}

	/* As the production client says it: in white, heavy. */
	.vote,
	.watching {
		font: var(--ui-text-label);
	}
</style>
