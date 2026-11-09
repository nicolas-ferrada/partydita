<script lang="ts">
	// Everyone ranked by their points, as the production client's round result shows them: drawn for a
	// frame as they stood before the round, then each row slides to its new place while its points
	// count up to the server's new total. With less motion, it shows how things stand at once. It
	// only orders and shows what the server counted.
	import type { Snippet } from 'svelte';
	import { COUNT_MS, countAt, lessMotion } from './motion';
	import { standingsOf } from './standings';

	let {
		ids,
		before,
		after,
		row,
		rowHeight = 46,
	}: {
		/** Who's ranked, in the order that breaks a tie, as the room's. */
		ids: readonly string[];
		/** Each one's points before, as the server's totals less what it gave them this round. */
		before: Readonly<Record<string, number>>;
		/** Each one's points now, as the server counts them. */
		after: Readonly<Record<string, number>>;
		/** One row, given its id and the points to show while they count. */
		row: Snippet<[id: string, points: number]>;
		/** Each row's height, in CSS pixels, as the game's rows are tall: the rows move by it. */
		rowHeight?: number;
	} = $props();

	const still = lessMotion();
	let settled = $state(still);
	let elapsed = $state(still ? COUNT_MS : 0);

	const rankedBy = (points: Readonly<Record<string, number>>): string[] =>
		standingsOf(Object.fromEntries(ids.map((id) => [id, points[id] ?? 0])), ids).map(
			({ id }) => id,
		);
	const order = $derived(rankedBy(settled ? after : before));

	// A frame as they stood, then everyone moves, and the points count meanwhile.
	$effect(() => {
		if (still) return;
		let frame = requestAnimationFrame(() => {
			frame = requestAnimationFrame((start) => {
				settled = true;
				const count = (now: number): void => {
					elapsed = now - start;
					if (elapsed < COUNT_MS) frame = requestAnimationFrame(count);
				};
				frame = requestAnimationFrame(count);
			});
		});
		return () => cancelAnimationFrame(frame);
	});
</script>

<ol class="ranked" style:height="{ids.length * rowHeight}px">
	{#each ids as id (id)}
		<li
			style:height="{rowHeight}px"
			style:transform="translateY({order.indexOf(id) * rowHeight}px)"
		>
			{@render row(id, countAt(before[id] ?? 0, after[id] ?? 0, elapsed))}
		</li>
	{/each}
</ol>

<style>
	.ranked {
		position: relative;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		position: absolute;
		top: 0;
		right: 0;
		left: 0;
		display: flex;
		flex-direction: column;
		justify-content: center;
		transition: transform 650ms cubic-bezier(0.645, 0.045, 0.355, 1);
	}

	@media (prefers-reduced-motion: reduce) {
		li {
			transition: none;
		}
	}
</style>
