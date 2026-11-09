<script lang="ts">
	// One award, as the production client shows it: its place among the ceremony's, then its card,
	// as wide as a card keeps: its icon, in gold, or in pink for an award that teases, beating on each
	// of the drumroll's beats; the game it's about; its title; and, through the drumroll, "And the
	// award goes to…". At the reveal, on the server's clock as the drumroll is, the card is ringed in
	// its color under confetti, its icon beats bigger, and its winners show, with their faces and
	// names, then what an award that quotes says was written, and where, and the award's line. A
	// screen reader hears who takes it as it's revealed.
	import { Confetti, Face, Icon, Panel, Pop } from '@partydita/game-kit';
	import type { AwardsPhaseViews } from '@partydita/protocol';
	import type { Drumroll } from '../drumroll';
	import { gameOf, lookOf } from '../look';
	import type { Play } from '../play';

	let {
		view,
		play,
		roll,
	}: {
		view: AwardsPhaseViews['award'];
		play: Play;
		/** The award's drumroll now, on the server's clock. */
		roll: Drumroll;
	} = $props();

	const award = $derived(view.award);
	const look = $derived(lookOf(play.t, award));
	const game = $derived(gameOf(play.t, play.games, award.game));
</script>

<div class="award">
	<p class="of">{play.t('awardOf', { n: view.index + 1, total: view.total })}</p>
	<div class="card">
		<Panel highlight={roll.revealed} yellow={!look.teases}>
			<div class={{ icon: true, teases: look.teases }}>
				<Pop trigger={roll.revealed ? 'revealed' : roll.beats} to={roll.revealed ? 1.35 : 1.12}>
					<Icon icon={look.icon} size={64} />
				</Pop>
			</div>
			<p class="game">{game}</p>
			<h3 class="title">{look.title}</h3>
			<!-- What changes here at the reveal is who takes it, which a screen reader then hears. -->
			<div class="who" role="status">
				{#if roll.revealed}
					<ul class="winners">
						{#each award.winners as id (id)}
							<li class="winner">
								<Face seat={play.seatOf(id)} left={{ id, name: play.nameOf(id) }} size={64} />
								<span class="name">{play.labelOf(id, { away: false })}</span>
							</li>
						{/each}
					</ul>
					{#if award.text !== undefined}
						<p class="quote">
							{play.t('quote', { text: award.text, context: award.context ?? '' })}
						</p>
					{/if}
					<p class="line">{look.line}</p>
				{:else}
					<p class="drumroll">{play.t('drumroll')}</p>
				{/if}
			</div>
		</Panel>
		{#if roll.revealed}
			<Confetti />
		{/if}
	</div>
</div>

<style>
	/* The production client's sizes: "Award n of N" muted, 10 over the card, whose panel has 22 above
	   and below and 16 at its sides; the icon, 64 px, then 10 to the game, 14/700 muted, 2 to the
	   title, 28/900, and 18 to who takes it. Its winners wrap, 18 apart and 12 between rows, each
	   with their face, 64 px, 6 over their name, 20/900; then 12 to the quote, 18, italic, 700, and
	   4 to the line, 16, muted. */
	p,
	h3 {
		margin: 0;
		text-align: center;
		overflow-wrap: anywhere;
	}

	.of {
		color: rgb(255 255 255 / 70%);
	}

	/* As wide as its column, up to the production client's card, and centered in a wider one: the
	   confetti falls over it. */
	.card {
		position: relative;
		width: 100%;
		max-width: var(--kit-piece);
		margin: 10px auto 0;
	}

	.card :global(.panel) {
		padding: 22px 16px;
	}

	.icon {
		display: flex;
		justify-content: center;
		color: var(--kit-yellow);
	}

	.icon.teases {
		color: var(--kit-pink);
	}

	.game {
		margin-top: 10px;
		color: rgb(255 255 255 / 70%);
		font-weight: 700;
	}

	.title {
		margin-top: 2px;
		font-size: 28px;
		font-weight: 900;
		line-height: 1.2;
	}

	.who {
		margin-top: 18px;
	}

	.drumroll {
		font-size: 18px;
		font-weight: 700;
		line-height: 1.3;
	}

	.winners {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 12px 18px;
		margin: 0 0 12px;
		padding: 0;
		list-style: none;
	}

	.winner {
		display: flex;
		flex-direction: column;
		align-items: center;
		min-width: 0;
		max-width: 100%;
	}

	.name {
		margin-top: 6px;
		font-size: 20px;
		font-weight: 900;
		line-height: 1.2;
		text-align: center;
		overflow-wrap: anywhere;
	}

	.quote {
		margin-bottom: 4px;
		font-size: 18px;
		font-style: italic;
		font-weight: 700;
		line-height: 1.3;
	}

	.line {
		color: rgb(255 255 255 / 70%);
		font-size: 16px;
		line-height: 1.3;
	}
</style>
