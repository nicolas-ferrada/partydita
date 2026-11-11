<script lang="ts">
	// A but's reveal, as the production client's: which of the round's buts it is, the card with it,
	// its number popping in yellow, what the table said on average, or that nobody guessed, who wrote
	// it with what it gave them, and everyone's guess, each a tile with their face, their name, the
	// guess and what it scored, the closest first: the player's own as "you", and for someone in the
	// audience, whose seat is all of it, the seat's as "The audience (you)", whole, on two lines, with
	// its crowd. Every number is the view's.
	import { Face, Pop } from '@partydita/game-kit';
	import { AUDIENCE_SEAT, type RatePhaseViews } from '@partydita/protocol';
	import ButCard from '../parts/ButCard.svelte';
	import type { Play } from '../play';
	import { guessesOf, revealedOf } from '../reveal';

	let { view, play }: { view: RatePhaseViews['reveal']; play: Play } = $props();

	const but = $derived(revealedOf(view));
	const guesses = $derived(but === null ? [] : guessesOf(but, view.players));

	/** A tile's name: the player's own as "you", or as the audience's seat, whose name it keeps. */
	const tileName = (id: string): string => {
		if (id !== play.you) return play.nameOf(id);
		return id === AUDIENCE_SEAT ? play.labelOf(id, { away: false }) : play.t('you');
	};
</script>

{#if but !== null}
	<div class="reveal">
		<p class="muted">{play.t('butOf', { n: view.index + 1, total: view.total })}</p>
		<div class="card">
			<ButCard prompt={view.prompt} but={but.text} />
		</div>
		<p class="muted was">{play.t('reveal.wasA')}</p>
		<Pop trigger="{view.round}:{but.id}" to={1.3}>
			<p class="target">{but.target}</p>
		</Pop>
		<p class="muted">
			{but.average === null
				? play.t('reveal.nobody')
				: play.t('reveal.average', { average: but.average })}
		</p>
		<p class="author">
			<Face seat={play.seatOf(but.by)} size={28} />
			<span class="by">{play.t('reveal.writtenBy', { name: play.nameOf(but.by) })}</span>
			{#if but.writer > 0}
				<span class="gain">{play.kit('kit.gained', { points: but.writer })}</span>
			{/if}
		</p>
		{#if guesses.length > 0}
			<ul class="guesses">
				{#each guesses as { id, guess, points } (id)}
					<li class={{ tile: true, mine: id === play.you }}>
						<Face seat={play.seatOf(id)} {id} size={30} />
						<span class={{ name: true, whole: id === play.you && id === AUDIENCE_SEAT }}>
							{tileName(id)}
						</span>
						<span class="guess">{guess}</span>
						<span class="gain">{points > 0 ? play.kit('kit.gained', { points }) : ''}</span>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
{/if}

<style>
	.reveal {
		display: flex;
		flex-direction: column;
		text-align: center;
	}

	p {
		margin: 0;
	}

	.muted {
		color: rgb(255 255 255 / 70%);
	}

	.card {
		margin-top: 8px;
	}

	.was {
		margin-top: 14px;
	}

	.target {
		color: var(--kit-yellow);
		font-size: 64px;
		font-weight: 900;
		line-height: 1.1;
	}

	/* The author's face, their name on up to two lines, and their points. */
	.author {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		margin-top: 10px;
		font-size: 18px;
		font-weight: 800;
		line-height: 1.25;
	}

	.by {
		display: -webkit-box;
		min-width: 0;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		overflow-wrap: anywhere;
	}

	.author .gain {
		flex: none;
		color: var(--kit-yellow);
		font-weight: 900;
	}

	/* Everyone's guess, in tiles of the production client's width, as many to a line as fit. */
	.guesses {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 10px;
		margin: 14px 0 0;
		padding: 0;
		list-style: none;
	}

	.tile {
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
		width: 96px;
		padding: 8px 6px;
		border-radius: 14px;
		background: rgb(255 255 255 / 8%);
	}

	.tile.mine {
		background: rgb(255 255 255 / 18%);
	}

	.name {
		max-width: 100%;
		margin-top: 4px;
		overflow: hidden;
		font-size: 13px;
		line-height: 1.3;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* The seat's own name, "The audience (you)", is wider than a tile: it takes a second line rather
	   than lose the "(you)" that says the tile is theirs. */
	.name.whole {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		white-space: normal;
		overflow-wrap: break-word;
	}

	/* At the tile's foot with its points, so that a line's guesses stay level beside a taller tile. */
	.guess {
		margin-top: auto;
		font-size: 26px;
		font-weight: 900;
		line-height: 1.2;
	}

	/* Empty where the guess scored nothing, keeping its line, so that the tiles line up. */
	.tile .gain {
		min-height: 1.3em;
		color: var(--kit-yellow);
		font-weight: 800;
		line-height: 1.3;
	}
</style>
