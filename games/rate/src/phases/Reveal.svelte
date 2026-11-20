<script lang="ts">
	// A but's reveal, as the production client's: which of the round's buts it is, the card with it,
	// its number popping in yellow, what the table said on average, or that nobody guessed, who wrote
	// it with what it gave them, and everyone's guess, each a card with their face, their name, the
	// guess and what it scored, the closest first, one that hit the number ringed in success: the
	// player's own as "you", edged, and for someone in the audience, whose seat is all of it, the
	// seat's as "The audience (you)", whole, on two lines, with its crowd. Every number is the view's.
	// On a computer, the guesses lie centered under the rest, each as wide as it needs from the
	// production client's tile up.
	import { Face, Pop, Ring } from '@partydita/game-kit';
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
		<p class="muted of">{play.t('butOf', { n: view.index + 1, total: view.total })}</p>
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
						{#if guess === but.target}
							<Ring tone="success" radius="var(--ui-radius-tile)" />
						{/if}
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

	/* What frames the number, quieter, high on the sky, where the quieter words read whatever the
	   bubbles behind them. */
	.muted {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.of {
		font: var(--ui-text-label);
	}

	.card {
		margin-top: var(--ui-space-2);
	}

	.was {
		margin-top: var(--ui-space-3);
	}

	/* The number, big, in the primary's yellow: large words, which read at 3:1 on any of the sky. */
	.target {
		color: var(--ui-primary);
		font-size: 72px;
		font-weight: 700;
		line-height: 1;
	}

	/* The author's face, their name on up to two lines, and what it gave them on a chip in success,
	   which reads wherever the line falls on the sky. */
	.author {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-2);
		margin-top: var(--ui-space-3);
		font: var(--ui-text-subheading);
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
		display: inline-flex;
		flex: none;
		align-items: center;
		box-sizing: border-box;
		height: var(--ui-size-chip);
		padding: 0 var(--ui-space-3);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-success);
		color: var(--ui-ink);
		font: var(--ui-text-chip);
	}

	/* Everyone's guess, each on a card at least as wide as the production client's tile, as many to
	   a line as fit, with room between them for a ring out of each one's edge. */
	.guesses {
		--tile: 96px;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(var(--tile), 1fr));
		gap: var(--ui-space-3);
		margin: var(--ui-space-4) 0 0;
		padding: 0;
		list-style: none;
	}

	/* On a computer, as many to a line as fit, centered under the rest rather than from its start. */
	:global(html[data-layout='computer']) .guesses {
		grid-template-columns: repeat(auto-fit, minmax(var(--tile), max-content));
		justify-content: center;
	}

	.tile {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
		min-width: 0;
		padding: var(--ui-space-3) var(--ui-space-2);
		border-radius: var(--ui-radius-tile);
		background: var(--ui-surface);
	}

	/* The player's own, edged inside, besides its name, "you". */
	.tile.mine {
		box-shadow: inset 0 0 0 var(--ui-size-edge) var(--ui-border);
	}

	.name {
		max-width: 100%;
		margin-top: var(--ui-space-1);
		overflow: hidden;
		color: var(--ui-muted);
		font: var(--ui-text-chip);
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
		font: var(--ui-text-title);
	}

	/* What it scored, in success, the one look of points won, on the card; empty where it scored
	   nothing, keeping its line, so that the tiles line up. */
	.tile .gain {
		min-height: 1.4em;
		color: var(--ui-success);
		font: var(--ui-text-label);
		line-height: 1.4;
	}
</style>
