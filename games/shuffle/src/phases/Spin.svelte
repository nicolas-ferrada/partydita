<script lang="ts">
	// The spin before each round, as the production client's: "Up next…" over the wheel, whose games'
	// names flip by, slower and slower, from the server's spin on its clock, and land on the server's
	// pick, which then says its line, and in the last round that it counts double; after a skip, which
	// game the host skipped. Its flips pop softly and its landing sounds only while the player sees it
	// turn: a screen that comes in after it landed shows the pick in place, silent. With less motion,
	// the wheel stands on the pick and nothing pops; the landing still comes at its moment. The pick's
	// game is fetched as the spin shows, for its round.
	import {
		lessMotion,
		Panel,
		Pop,
		soundsOf,
		type GameSound,
		type GameTranslate,
		type OtherGames,
		type ServerClock,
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
		landedAt,
		shownAt,
		SPIN_SOUNDS,
		turnWheel,
		wheelOf,
	} from '../wheel';

	let {
		t,
		games,
		view,
		clock,
		sound,
		preload,
		still,
	}: {
		t: GameTranslate<typeof en>;
		/** The app's games, by name and by their lines. */
		games: OtherGames;
		view: ShufflePhaseViews['spin'];
		clock: ServerClock;
		sound: GameSound;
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
	const sounds = soundsOf(
		untrack(() => sound),
		SPIN_SOUNDS,
	);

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
	</Panel>
{/snippet}

{#snippet double()}
	<p class="double">{t('lastRound')}</p>
{/snippet}

<div class="spin">
	<div class="column">
		{#if view.skippedNow !== null}
			<p class="skipped">{t('skipped', { game: gameNameOf(t, games, view.skippedNow) })}</p>
		{/if}
		<p class="up">{t('upNext')}</p>
		<Wheel {wheel} turning={turns && !shows.still} elapsed={shows.elapsed ?? 0} {landed} />
		<!-- What it lands on comes anew as it lands, for a screen reader to say it then. -->
		<div class="landing" role="status">
			{#key landed}
				{#if beat}
					<Pop trigger="landed" to={1.25} duration={500}>{@render panel()}</Pop>
				{:else}
					{@render panel()}
				{/if}
				<p
					class={{ line: true, waiting: !landed, fade: beat }}
					aria-hidden={landed ? undefined : 'true'}
				>
					{line}
				</p>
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
	   centers the spin, scrolling on its own where it's taller. Its beats grow past the column without
	   it scrolling sideways. */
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
		margin-bottom: 8px;
		color: rgb(255 255 255 / 60%);
		font-size: 14px;
	}

	.up {
		margin-bottom: 12px;
		color: rgb(255 255 255 / 75%);
		font-size: 16px;
		font-weight: 700;
	}

	.landing {
		margin-top: 12px;
	}

	.names {
		display: grid;
		padding: 8px 2px;
	}

	.name {
		grid-area: 1 / 1;
		align-self: center;
		visibility: hidden;
		font-size: 38px;
		font-weight: 900;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}

	.shown {
		visibility: visible;
	}

	.line {
		margin-top: 16px;
		font-size: 20px;
		font-weight: 800;
		line-height: 1.3;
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

	.double {
		margin-top: 16px;
		color: var(--kit-yellow);
		font-size: 22px;
		font-weight: 900;
		line-height: 1.3;
	}

	@media (prefers-reduced-motion: reduce) {
		.fade {
			animation: none;
		}
	}
</style>
