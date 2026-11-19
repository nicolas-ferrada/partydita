<script lang="ts">
	// Everyone ranked by their points, as the production client's round result shows them: drawn for a
	// frame as they stood before the round, then each row slides to its new place while its points
	// count up to the server's new total. With less motion, it shows how things stand at once. It
	// only orders and shows what the server counted. Where it stays on screen through more than one
	// change, as 21's standings from a hand played to its result, each new change plays again from
	// where the rows stood before it: the same rows slide, rather than a list drawn anew.
	// One column, or two, row by row, where the game's styles ask it (`--ranked-columns`: 1 or 2),
	// as a compact list on a phone: each row knows its place in both, so that the styles alone pick,
	// and a row slides across as well as down.
	import type { Snippet } from 'svelte';
	import { COUNT_MS, countAt, lessMotion } from './motion';
	import { rankedMotionOf, type RankedPlayed } from './rankedMotion';
	import { rankedPlaceOf, rankedRowsOf } from './rankedPlace';
	import { standingsOf } from './standings';

	let {
		ids,
		before,
		after,
		row,
		rowHeight = 46,
		change,
	}: {
		/** Who's ranked, in the order that breaks a tie, as the room's. */
		ids: readonly string[];
		/** Each one's points before, as the server's totals less what it gave them this round. */
		before: Readonly<Record<string, number>>;
		/** Each one's points now, as the server counts them. */
		after: Readonly<Record<string, number>>;
		/**
		 * One row, given its id, the points to show while they count, and its place in the list,
		 * from 1, where it's headed.
		 */
		row: Snippet<[id: string, points: number, place: number]>;
		/** Each row's height, in CSS pixels, as the game's rows are tall: the rows move by it. */
		rowHeight?: number;
		/**
		 * Which change it shows, where it stays on screen as the points change, as 21's standings
		 * while a hand is played and once it turned: a new one plays again, from `before` to
		 * `after`. One, where the game doesn't say.
		 */
		change?: unknown;
	} = $props();

	const still = lessMotion();
	// The change the list last started playing, and how long its points have counted since.
	let played = $state.raw<RankedPlayed | null>(null);
	const motion = $derived(rankedMotionOf(change, played, still));

	const rankedBy = (points: Readonly<Record<string, number>>): string[] =>
		standingsOf(Object.fromEntries(ids.map((id) => [id, points[id] ?? 0])), ids).map(
			({ id }) => id,
		);
	const order = $derived(rankedBy(motion.moved ? after : before));
	const rows = $derived(rankedRowsOf(ids.length));

	// A frame as they stood, then everyone moves, and the points count meanwhile: again for each new
	// change.
	$effect(() => {
		if (still) return;
		const playing = change;
		let frame = requestAnimationFrame(() => {
			frame = requestAnimationFrame((start) => {
				played = { change: playing, elapsed: 0 };
				const count = (now: number): void => {
					played = { change: playing, elapsed: now - start };
					if (now - start < COUNT_MS) frame = requestAnimationFrame(count);
				};
				frame = requestAnimationFrame(count);
			});
		});
		return () => cancelAnimationFrame(frame);
	});
</script>

<ol
	class="ranked"
	style:--ranked-row="{rowHeight}px"
	style:--ranked-rows-one={rows.one}
	style:--ranked-rows-two={rows.two}
>
	{#each ids as id (id)}
		{@const at = rankedPlaceOf(order.indexOf(id))}
		<li style:--ranked-one={at.one} style:--ranked-two={at.two} style:--ranked-side={at.side}>
			{@render row(id, countAt(before[id] ?? 0, after[id] ?? 0, motion.elapsed), at.one + 1)}
		</li>
	{/each}
</ol>

<style>
	/* In one column, or two (--ranked-columns), each a share of the width less the gap between them
	   (--ranked-gap): each place is the one-column's, plus as much again as the two-column's differs
	   where there are two (--ranked-paired, 0 or 1). */
	.ranked {
		--ranked-paired: calc(var(--ranked-columns, 1) - 1);
		--ranked-between: var(--ranked-gap, var(--ui-space-4));
		position: relative;
		height: calc(
			(
					var(--ranked-rows-one) + (var(--ranked-rows-two) - var(--ranked-rows-one)) *
						var(--ranked-paired)
				) *
				var(--ranked-row)
		);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		position: absolute;
		top: 0;
		left: 0;
		display: flex;
		flex-direction: column;
		justify-content: center;
		width: calc((100% - var(--ranked-between) * var(--ranked-paired)) / var(--ranked-columns, 1));
		height: var(--ranked-row);
		transform: translate(
			calc(var(--ranked-side) * var(--ranked-paired) * (100% + var(--ranked-between))),
			calc(
				(var(--ranked-one) + (var(--ranked-two) - var(--ranked-one)) * var(--ranked-paired)) *
					var(--ranked-row)
			)
		);
		transition: transform 650ms cubic-bezier(0.645, 0.045, 0.355, 1);
	}

	@media (prefers-reduced-motion: reduce) {
		li {
			transition: none;
		}
	}
</style>
