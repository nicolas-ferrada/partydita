<script lang="ts">
	// One award, as the production client shows it, its card in the middle of the place, as wide as a
	// card keeps: its own icon in a disc, gold, or pink for an award that teases, beating on each of
	// the drumroll's beats; the game it's about; its title; and, through the drumroll, "And the award
	// goes to…". At the reveal, on the server's clock as the drumroll is, the card is ringed in its
	// color under confetti, its icon beats bigger, and its winners show, with their faces and names,
	// then what an award that quotes says was written, and where, and the award's line. A screen
	// reader hears who takes it as it's revealed. Its place among the ceremony's is the header's.
	// Where the place is shorter than the card, it scrolls on its own, or on a computer, where the
	// frame puts the card in the middle of the height with what's under it, the frame scrolls them.
	// On a computer, the card is bigger, as the founder's design boards draw it: raised, with more
	// room inside, its icon's disc and its title bigger.
	import { Confetti, Face, Icon, Panel, Pop, reachWhileScrolling } from '@partydita/game-kit';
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

<div class="award" {@attach reachWhileScrolling}>
	<div class="card">
		<Panel highlight={roll.revealed} yellow={!look.teases}>
			<div class={{ icon: true, teases: look.teases }}>
				<Pop trigger={roll.revealed ? 'revealed' : roll.beats} to={roll.revealed ? 1.35 : 1.12}>
					<span class="disc"><Icon icon={look.icon} size={40} /></span>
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
	/* The phase's whole height, the card in its middle, scrolling where it's taller: on a computer,
	   as tall as the card, which the frame puts in the middle (Frame's fill 'middle'). */
	.award {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		overflow-x: hidden;
		overflow-y: auto;
		overscroll-behavior: contain;
	}

	p,
	h3 {
		margin: 0;
		text-align: center;
		overflow-wrap: anywhere;
	}

	/* As wide as its column, up to the production client's card, and centered in a wider one and in
	   the height: the confetti falls over it. */
	.card {
		position: relative;
		flex: none;
		width: 100%;
		max-width: var(--kit-piece);
		margin: auto;
	}

	.card :global(.panel) {
		padding: var(--ui-space-6) var(--ui-space-4);
	}

	/* The award's own icon, in ink on a disc of its color: gold for one to be proud of, pink for one
	   that teases. */
	.icon {
		display: flex;
		justify-content: center;
	}

	.disc {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 76px;
		height: 76px;
		border-radius: 50%;
		background: var(--kit-yellow);
		color: var(--kit-ink);
	}

	.teases .disc {
		background: var(--kit-pink);
	}

	.game {
		margin-top: var(--ui-space-3);
		color: var(--ui-muted);
		font: var(--ui-text-label);
	}

	.title {
		margin-top: var(--ui-space-1);
		font-size: 28px;
		font-weight: 700;
		line-height: 1.2;
	}

	.who {
		margin-top: var(--ui-space-4);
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
		gap: var(--ui-space-3) var(--ui-space-4);
		margin: 0 0 var(--ui-space-3);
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
		margin-top: var(--ui-space-2);
		font: var(--ui-text-heading);
		text-align: center;
		overflow-wrap: anywhere;
	}

	.quote {
		margin-bottom: var(--ui-space-1);
		font-size: 18px;
		font-style: italic;
		font-weight: 700;
		line-height: 1.3;
	}

	.line {
		color: var(--ui-muted);
		font-size: 16px;
		line-height: 1.3;
	}

	/* On a computer, bigger in its place, as the founder's design boards draw it: more room inside the
	   card, raised off the sky, its icon in a bigger disc, and its title bigger. */
	:global(html[data-layout='computer']) .card {
		border-radius: var(--ui-radius-card);
		box-shadow: var(--ui-lift-3);
	}

	:global(html[data-layout='computer']) .card :global(.panel) {
		padding: var(--ui-space-7);
	}

	:global(html[data-layout='computer']) .disc {
		width: 96px;
		height: 96px;
	}

	:global(html[data-layout='computer']) .disc :global(svg) {
		width: 48px;
		height: 48px;
	}

	:global(html[data-layout='computer']) .title {
		margin-top: var(--ui-space-2);
		font-size: 32px;
	}

	:global(html[data-layout='computer']) .who {
		margin-top: var(--ui-space-5);
	}
</style>
