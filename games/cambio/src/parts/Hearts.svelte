<script lang="ts">
	// The strip of hearts in the stage's slot: each player's face over their hearts, the player first,
	// faded and crossed out once out; or with 2, the pair's faces beside their shared hearts. A heart
	// just lost shows broken for a moment, and only once: nothing blinks. Where the screen watches, each
	// player's verdict on the microgame on screen shows over their face as soon as the room has it, a
	// check or a cross by its shape and not only its color. Once a microgame ends, each player's points
	// in it show under their face, side by side, and fly up into their total of the match, which each
	// face carries over its corner all along; with 2, the pair's score shows beside their hearts.
	// As a round of the Zapping, which has no hearts, each face is over its tally instead: a mark for
	// each of the round's microgames, a ring until the room decides it, then a dot where it was made or
	// a cross where it was missed, by shape and not only color. It lines up along the square, in a row
	// under it, or two where they don't fit in one, or a column beside it (`stripRows.ts`). It's drawn for the eye alone: the stage, whose one button holds
	// it, says it in words beside itself.
	import { Face, ICONS, type GameSeat } from '@partydita/game-kit';
	import { untrack } from 'svelte';
	import { heartsBy, heartsLost, type HeartStrip } from '../hearts';
	import { HEART, HEART_BROKEN } from '../icons';
	import type { Mark } from '../marks';
	import { FACE, HEART_GAP, MARK_GAP, PIP, stripRows } from '../stripRows';
	import Total from './Total.svelte';

	let {
		strip,
		at,
		long,
		marks,
		extras,
		totals,
		plus,
		score,
		seatOf,
	}: {
		strip: HeartStrip;
		/** Where the slot is: under the square, or beside it. */
		at: 'below' | 'beside';
		/** How long the slot is, in CSS pixels. */
		long: number;
		/** Each player's verdict on the microgame on screen, by id, where the screen watches. */
		marks: Readonly<Record<string, Mark>>;
		/** Each player's points in the microgame that ended last, in words, by id, where known. */
		extras: Readonly<Record<string, string>>;
		/** Each player's points in the match so far, by id. */
		totals: Readonly<Record<string, number>>;
		/** Points paid, in words, as "+2". */
		plus: (count: number) => string;
		/** With 2, the pair's score; null with 3 or more. */
		score: number | null;
		seatOf: (id: string) => GameSeat | undefined;
	} = $props();

	/** How long a heart just lost shows broken, in milliseconds. */
	const BROKEN_MS = 700;

	const gap = $derived(stripRows(strip, at, long).gap);

	// The hearts each one lost last, by id, while they show broken, each for its own moment.
	let broken = $state<Readonly<Record<string, number>>>({});
	let before = untrack(() => heartsBy(strip));
	// Its timers, cleared as it goes: none of them is drawn.
	const timers: number[] = [];
	$effect(() => () => {
		for (const timer of timers) window.clearTimeout(timer);
	});
	$effect(() => {
		const now = heartsBy(strip);
		const lost = heartsLost(before, now);
		before = now;
		if (Object.keys(lost).length === 0) return;
		untrack(() => {
			broken = { ...broken, ...lost };
		});
		const timer = window.setTimeout(() => {
			broken = Object.fromEntries(Object.entries(broken).filter(([id]) => !(id in lost)));
		}, BROKEN_MS);
		timers.push(timer);
	});
</script>

{#snippet mark(id: string)}
	{@const verdict = marks[id]}
	{#if verdict !== undefined}
		<svg class={['mark', verdict === 1 ? 'passed' : 'failed']} viewBox="0 0 24 24">
			<circle cx="12" cy="12" r="10.5" />
			{#if verdict === 1}
				<path d="M6.5,12.5 L10.5,16.5 L17.5,8" />
			{:else}
				<path d="M7.5,7.5 L16.5,16.5 M16.5,7.5 L7.5,16.5" />
			{/if}
		</svg>
	{/if}
{/snippet}

{#snippet points(id: string)}
	{@const words = extras[id]}
	{#if words !== undefined}
		{#key words}
			<span class="extra" data-words={words}></span>
		{/key}
	{/if}
	<Total value={totals[id] ?? 0} {plus} />
{/snippet}

{#snippet hearts(id: string, count: number, max: number, size: number)}
	<span class="hearts">
		{#each { length: max }, k (k)}
			{@const lost = k >= count && k < count + (broken[id] ?? 0)}
			<svg
				class={['heart', k < count && 'full', lost && 'lost']}
				viewBox="0 0 24 24"
				width={size}
				height={size}
			>
				<path d={lost ? HEART_BROKEN : HEART} />
			</svg>
		{/each}
	</span>
{/snippet}

<!-- Seen here, and read beside the stage, whose one button holds it. -->
<ul
	class={['strip', at, strip.mode]}
	style:--gap="{gap}px"
	style:--heart-gap="{HEART_GAP}px"
	style:--mark-gap="{MARK_GAP}px"
	aria-hidden="true"
>
	{#if strip.mode === 'duo'}
		<li class="pair">
			<span class="faces">
				{#each strip.players as id (id)}
					<span class="face">
						<Face seat={seatOf(id)} {id} size={FACE} />
						{@render mark(id)}
						{@render points(id)}
					</span>
				{/each}
			</span>
			{@render hearts('pair', strip.hearts, strip.max, 16)}
			{#if score !== null}
				<span class="pair-score">
					<svg viewBox="0 0 24 24" width="14" height="14"><path d={ICONS.star.d} /></svg>
					<span data-words={score}></span>
				</span>
			{/if}
		</li>
	{:else if strip.mode === 'zapping'}
		{#each strip.rows as row (row.id)}
			<li class={['chip', row.you && 'you']}>
				<span class="face">
					<Face seat={seatOf(row.id)} id={row.id} size={FACE} />
					{@render mark(row.id)}
					{@render points(row.id)}
				</span>
				<span class="verdicts">
					{#each row.verdicts as verdict, k (k)}
						<svg
							class={['pip', verdict === 1 ? 'made' : verdict === 0 ? 'missed' : 'open']}
							viewBox="0 0 10 10"
							width={PIP}
							height={PIP}
						>
							{#if verdict === 0}
								<path d="M2,2 L8,8 M8,2 L2,8" />
							{:else}
								<circle cx="5" cy="5" r="3.6" />
							{/if}
						</svg>
					{/each}
				</span>
			</li>
		{/each}
	{:else}
		{#each strip.rows as row (row.id)}
			<li class={['chip', row.out && 'out', row.you && 'you']}>
				<span class="face">
					<Face seat={seatOf(row.id)} id={row.id} size={FACE} />
					{#if row.out}
						<svg class="cross" viewBox="0 0 24 24">
							<path d="M5,5 L19,19 M19,5 L5,19" />
						</svg>
					{/if}
					{@render mark(row.id)}
					{@render points(row.id)}
				</span>
				{@render hearts(row.id, row.hearts, strip.max, PIP)}
			</li>
		{/each}
	{/if}
</ul>

<style>
	/* Its faces far enough apart that each one's total, over its corner, clears its neighbor's
	   verdict, points and hearts. */
	.strip {
		display: flex;
		flex-wrap: wrap;
		align-content: center;
		justify-content: center;
		gap: var(--ui-space-2) var(--gap);
		width: 100%;
		height: 100%;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.beside {
		flex-direction: column;
	}

	.chip,
	.pair {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
	}

	.pair {
		flex-direction: row;
		gap: var(--ui-space-2);
	}

	.beside .pair {
		flex-direction: column;
	}

	.beside.duo .hearts {
		flex-direction: column;
	}

	.face {
		position: relative;
		display: inline-flex;
	}

	/* Far enough apart that one's total, over its corner, clears the other's verdict and points. */
	.faces {
		display: flex;
		gap: var(--ui-space-4);
	}

	.beside .faces {
		flex-direction: column;
	}

	.out {
		opacity: 0.45;
	}

	.cross {
		position: absolute;
		inset: 0;
		fill: none;
		stroke: var(--kit-red);
		stroke-width: 3;
		stroke-linecap: round;
	}

	/* A verdict over the face's corner, its check or cross in the cream of the stage's own. */
	.mark {
		position: absolute;
		top: -5px;
		right: -5px;
		width: 15px;
		height: 15px;
		stroke: var(--ui-prop-ink);
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.mark path {
		fill: none;
		stroke: var(--ui-prop-cream);
		stroke-width: 3.2;
	}

	.mark.passed circle {
		fill: var(--kit-mint);
	}

	.mark.failed circle {
		fill: var(--kit-red);
	}

	/* Points under the face's corner, on the stage's yellow, as the goal's mark has them. */
	.extra {
		position: absolute;
		bottom: -6px;
		left: -8px;
		padding: 0 3px;
		border: 1.5px solid var(--ui-prop-ink);
		border-radius: 999px;
		background: var(--kit-yellow);
		color: var(--ui-prop-ink);
		font: var(--ui-text-small);
		font-size: 10px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		line-height: 1.2;
	}

	.pair-score {
		display: inline-flex;
		align-items: center;
		gap: 2px;
		font: var(--ui-text-subheading);
		font-variant-numeric: tabular-nums;
	}

	.pair-score svg {
		fill: var(--kit-yellow);
		stroke: var(--ui-prop-ink);
		stroke-width: 1.5;
	}

	[data-words]::before {
		content: attr(data-words);
	}

	.hearts {
		display: flex;
		gap: var(--heart-gap);
	}

	.heart {
		display: block;
		fill: rgb(var(--kit-ink-rgb) / 35%);
	}

	.full {
		fill: var(--kit-coral);
	}

	.lost {
		fill: var(--kit-red);
	}

	/* A round's tally under each face: a ring for each microgame not decided yet, then a dot made or
	   a cross missed. */
	.verdicts {
		display: flex;
		gap: var(--mark-gap);
	}

	.pip {
		display: block;
		stroke-width: 2;
		stroke-linecap: round;
	}

	.open {
		fill: none;
		stroke: rgb(var(--kit-ink-rgb) / 35%);
	}

	.made {
		fill: var(--kit-mint);
		stroke: var(--ui-prop-ink);
		stroke-width: 1.2;
	}

	.missed {
		fill: none;
		stroke: var(--kit-red);
		stroke-width: 2.4;
	}

	@media (prefers-reduced-motion: no-preference) {
		.lost {
			animation: drop 0.7s ease-out;
		}

		.extra {
			animation: drop 0.25s ease-out;
		}
	}

	@keyframes drop {
		from {
			transform: scale(1.6);
		}

		to {
			transform: scale(1);
		}
	}
</style>
