<script lang="ts">
	// The spin before each round, as the production client's: "Up next…" over the wheel, and under it
	// a card whose games' names flip by, slower and slower, from the server's spin on its clock, and
	// land on the server's pick, which then says its line in the card, and in the last round that it
	// counts double; after a skip, which game the host skipped. Its flips pop softly and its landing
	// sounds only while the player sees it turn: a screen that comes in after it landed shows the pick
	// in place, silent. With less motion, the wheel stands on the pick and nothing pops; the landing
	// still comes at its moment. The pick's game is fetched as the spin shows, for its round. Where the
	// place is shorter than the spin, it scrolls on its own. On a computer, the card is beside the
	// wheel rather than under it.
	import {
		lessMotion,
		Panel,
		Pop,
		reachWhileScrolling,
		type GameTranslate,
		type OtherGames,
		type ServerClock,
		type Sounds,
	} from '@partydita/game-kit';
	import type { ShufflePhaseViews } from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { gameNameOf } from '../banner';
	import Wheel from '../parts/Wheel.svelte';
	import type { en } from '../texts/en';
	import {
		elapsedSince,
		flipsAt,
		flipSound,
		LANDING_POP,
		landedAt,
		roomToPop,
		shownAt,
		turnWheel,
		wheelOf,
	} from '../wheel';

	let {
		t,
		games,
		view,
		clock,
		sounds,
		preload,
		still,
	}: {
		t: GameTranslate<typeof en>;
		/** The app's games, by name and by their lines. */
		games: OtherGames;
		view: ShufflePhaseViews['spin'];
		clock: ServerClock;
		/** The game's sounds. */
		sounds: Sounds;
		/** Fetches the game the room names by an id ahead, for its round. */
		preload: (id: string) => void;
		/** The player asks for less motion: as the browser says, unless told. */
		still?: boolean;
	} = $props();

	// Decided as the spin shows, which comes in anew with each spin: its wheel, where it is then, and
	// whether the player asks for less motion.
	const shows = untrack(() => {
		const elapsed = elapsedSince(view.spinAt, clock.now());
		return {
			spinAt: view.spinAt,
			wheel: wheelOf(view.pool, view.next),
			elapsed,
			from: flipsAt(elapsed),
			still: still ?? lessMotion(),
		};
	});
	const { wheel } = shows;
	// It turns on this screen only where it shows before its landing.
	const turns = !landedAt(shows.from);

	let flips = $state(shows.from);
	const landed = $derived(landedAt(flips));
	const shown = $derived(shownAt(wheel, flips, shows.still));
	// Only a landing this screen saw beats.
	const beat = $derived(landed && turns);
	const names = $derived(wheel.games.map((id) => gameNameOf(t, games, id)));
	const line = $derived(
		games.rounds.find((round) => round.id === view.next)?.line() ?? t('letsPlay'),
	);

	$effect(() =>
		untrack(() =>
			turnWheel({
				from: shows.from,
				spinAt: shows.spinAt,
				clock,
				timers: window,
				onflip(before, after) {
					flips = after;
					const effect = flipSound(before, after, shows.still);
					if (effect !== null) sounds.play(effect);
				},
			}),
		),
	);

	// The card's room on each side of it, as a share of its place's width, whether it beats or not:
	// what its beat grows into, so that the beat's peak fills the place rather than go past it, where
	// the phase's own scroll, and on a phone the screen's edges, would cut it.
	const room = `${(roomToPop(LANDING_POP) * 100).toFixed(3)}%`;

	// Its round shows as the spin ends, rather than wait for its game then.
	$effect(() => {
		preload(view.next);
	});
</script>

{#snippet panel()}
	<Panel highlight={landed} yellow>
		<!-- Every name in one place, so that it's as tall as the longest and nothing moves as they flip. -->
		<div class="names" aria-hidden={landed ? undefined : 'true'}>
			{#each names as name, index (index)}
				<p class={{ name: true, shown: index === shown }}>{name}</p>
			{/each}
		</div>
		<p
			class={{ line: true, waiting: !landed, fade: beat }}
			aria-hidden={landed ? undefined : 'true'}
		>
			{line}
		</p>
	</Panel>
{/snippet}

{#snippet double()}
	<p class="double">{t('lastRound')}</p>
{/snippet}

<div class="spin" {@attach reachWhileScrolling}>
	<div class="column">
		{#if view.skippedNow !== null}
			<p class="skipped">{t('skipped', { game: gameNameOf(t, games, view.skippedNow) })}</p>
		{/if}
		<p class="up">{t('upNext')}</p>
		<Wheel {wheel} turning={turns && !shows.still} elapsed={shows.elapsed ?? 0} {landed} />
		<!-- What it lands on comes anew as it lands, for a screen reader to say it then. -->
		<div class="landing" role="status" style:padding-inline={room}>
			{#key landed}
				{#if beat}
					<Pop trigger="landed" to={LANDING_POP} duration={500}>{@render panel()}</Pop>
				{:else}
					{@render panel()}
				{/if}
				{#if view.double}
					{#if beat}
						<Pop trigger="landed" to={1.3}>{@render double()}</Pop>
					{:else}
						{@render double()}
					{/if}
				{/if}
			{/key}
		</div>
	</div>
</div>

<style>
	/* The phase's whole place, to the column's edges, which it fills, as the production client
	   centers the spin, scrolling on its own where it's taller, never sideways. The card's beat grows
	   into the room its place leaves it (`room`), never past the place. */
	.spin {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		margin: 0 -16px;
		padding: 0 16px;
		overflow-x: hidden;
		overflow-y: auto;
		overscroll-behavior: contain;
	}

	/* The production client's column, centered in a wider one, and in the height where there's room. */
	.column {
		box-sizing: border-box;
		display: flex;
		flex: none;
		flex-direction: column;
		width: 100%;
		max-width: var(--kit-piece);
		margin: auto;
		padding: 8px 0;
		text-align: center;
	}

	p {
		margin: 0;
	}

	.skipped {
		margin-bottom: var(--ui-space-2);
		color: var(--ui-muted);
		font: var(--ui-text-body);
	}

	.up {
		margin-bottom: var(--ui-space-4);
		font: var(--ui-text-heading);
	}

	.landing {
		margin-top: var(--ui-space-4);
	}

	.names {
		display: grid;
		padding: var(--ui-space-1) 2px 0;
	}

	.name {
		grid-area: 1 / 1;
		align-self: center;
		visibility: hidden;
		font-size: 34px;
		font-weight: 700;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}

	.shown {
		visibility: visible;
	}

	/* The pick's line, in the card under its name. */
	.line {
		margin-top: var(--ui-space-2);
		font: var(--ui-text-subheading);
	}

	.waiting {
		opacity: 0;
	}

	.fade {
		animation: fade 250ms backwards;
	}

	@keyframes fade {
		from {
			opacity: 0;
		}
	}

	/* The last round's warning, filled in the game's yellow with ink words, as the banner's ×2, which
	   reads wherever the sky behind it is. */
	.double {
		display: inline-block;
		margin-top: var(--ui-space-4);
		padding: var(--ui-space-1) var(--ui-space-3);
		border-radius: var(--ui-radius-chip);
		background: var(--kit-yellow);
		color: var(--kit-ink);
		font: var(--ui-text-subheading);
	}

	@media (prefers-reduced-motion: reduce) {
		.fade {
			animation: none;
		}
	}

	/* On a computer, side by side in the column's width rather than one under the other: "Up next…"
	   over the wheel at the left, and the card it lands on at the right, in the middle of the wheel's
	   height; what the host skipped over both. */
	:global(html[data-layout='computer']) .column {
		display: grid;
		grid-template-areas:
			'skipped skipped'
			'up landing'
			'wheel landing';
		grid-template-columns: auto minmax(0, 1fr);
		column-gap: var(--ui-space-7);
		align-items: center;
		max-width: none;
	}

	:global(html[data-layout='computer']) .skipped {
		grid-area: skipped;
	}

	:global(html[data-layout='computer']) .up {
		grid-area: up;
	}

	:global(html[data-layout='computer']) .column > :global(.wheel) {
		grid-area: wheel;
	}

	:global(html[data-layout='computer']) .landing {
		grid-area: landing;
		margin-top: 0;
	}
</style>
