<script lang="ts">
	// A turn's phase, under the header and the turn order, as the production client's: the word's
	// category, its board, with the letters the player types into it while risking it, the balloon
	// beside how many mistakes of how many pop it, what just happened, coming in with each turn, in
	// yellow for a letter that's there, under the one the audience's seat asked for, how much of the
	// audience voted it, and the words already risked. Under them, to the player whose turn it is,
	// how each move scores, in one line on a short place, or while they risk the word, how many
	// letters it still needs; on the seat's turn, to someone in the audience, that their letter is a
	// vote, or which one they voted for; to one who watches, that they play from the next word. The
	// keys are the frame's foot (`Keys.svelte`).
	import { AudienceLine, Enter, Panel } from '@partydita/game-kit';
	import { HIDDEN_WORD_POINTS, type HiddenWordPhaseViews } from '@partydita/protocol';
	import { lastLineOf } from '../lastMove';
	import { HIDDEN_WORD } from '../lobby/options';
	import Balloon from '../parts/Balloon.svelte';
	import Board from '../parts/Board.svelte';
	import Category from '../parts/Category.svelte';
	import type { Play } from '../play';
	import type { Risking } from '../risking.svelte';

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

	const left = $derived(risking.left);
</script>

<div class={{ turn: true, short }}>
	<Category category={view.category} />
	<div class="board">
		<Board board={view.board} round={view.round} typed={risking.typed ?? []} />
	</div>
	<div class="balloon">
		<Balloon misses={view.misses} max={view.maxMisses} scale={short ? 0.6 : 1} />
		<span class="muted">{t('balloon', { misses: view.misses, max: view.maxMisses })}</span>
	</div>
	{#if last}
		{#key view.turn}
			<Enter>
				<p class={{ last: true, missed: last.missed }}>{last.text}</p>
			</Enter>
		{/key}
	{/if}
	{#if voteKey !== null}
		<AudienceLine
			kit={play.kit}
			game={HIDDEN_WORD}
			{voteKey}
			option={(index) => ([...view.alphabet][index] ?? '').toUpperCase()}
		/>
	{/if}
	{#if tried !== ''}
		<p class="tried muted">{t('tried', { words: tried })}</p>
	{/if}
	<div class="then">
		{#if watching}
			<Panel><p class="watching">{t('watching')}</p></Panel>
		{:else if mine && audience}
			<p class="vote">
				{voted === null ? t('audience.turn') : t('audience.voted', { letter: voted.toUpperCase() })}
			</p>
		{:else if left !== null}
			<p class="small muted">
				{#if left === 0}
					{t('guess.ready')}
				{:else if left === 1}
					{t('guess.leftOne')}
				{:else}
					{t('guess.left', { count: left })}
				{/if}
			</p>
		{:else if mine}
			<p class="small muted">
				{short
					? t('turn.helpShort')
					: t('turn.help', { letter: HIDDEN_WORD_POINTS.letter, guess: HIDDEN_WORD_POINTS.guess })}
			</p>
		{/if}
	</div>
</div>

<style>
	p {
		margin: 0;
		text-align: center;
	}

	.muted {
		color: rgb(255 255 255 / 70%);
	}

	.board {
		margin-top: 12px;
	}

	.short .board {
		margin-top: 8px;
	}

	.balloon {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 12px;
		margin-top: 14px;
	}

	.short .balloon {
		margin-top: 6px;
	}

	.last {
		margin-top: 8px;
		color: var(--kit-yellow);
		font-weight: 800;
	}

	.last.missed {
		color: rgb(255 255 255 / 75%);
	}

	.tried {
		margin-top: 4px;
		font-size: 13px;
	}

	.then {
		margin-top: 14px;
	}

	.short .then {
		margin-top: 8px;
	}

	.small {
		font-size: 13px;
	}

	/* As the production client says it: in white, heavy. */
	.vote {
		font-weight: 700;
	}

	.watching {
		font-weight: 700;
	}
</style>
