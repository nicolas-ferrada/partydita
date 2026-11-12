<script lang="ts">
	// The podium of every game's end: up to three, laid out second, first and third, each with their
	// face, name and points over a step in the theme's surface with their place on it, rising in one
	// after another, the third first, and the first place's crown in the primary's yellow. A tie
	// shares its place, and so its step's height. Screen readers skip it: the ranking under it says
	// everyone's place and points.
	import { Icon as ChromeIcon } from '@partydita/ui';
	import type { GameSeat } from './context';
	import Enter from './Enter.svelte';
	import Face from './Face.svelte';
	import { stepOf } from './podium';

	/** One on the podium. */
	interface Step {
		readonly id: string;
		readonly name: string;
		/** Their seat, or undefined for one who left or the audience's seat. */
		readonly seat: GameSeat | undefined;
		/** Their points, written. */
		readonly points: string;
		/** Their place, from 1: a tie shares one. */
		readonly place: number;
	}

	let {
		top,
	}: {
		/** Up to three, best first. */
		top: readonly Step[];
	} = $props();

	/** Each step's height, highest first, in CSS pixels, as the design boards draw them. */
	const HEIGHTS = [64, 44, 32];
	/** When each of the best three rises, in milliseconds: the third first, the first last. */
	const DELAYS = [500, 250, 0];

	// Second, first, third, as many as there are.
	const slots = $derived([1, 0, 2].filter((i) => i < top.length));
</script>

<div class="podium" aria-hidden="true">
	{#each slots as i (i)}
		{@const step = top[i]}
		{#if step}
			<div class="slot">
				<Enter delay={DELAYS[i] ?? 0} duration={420} offset={0.35}>
					<div class="stand">
						<Face seat={step.seat} id={step.id} left={step} size={32} />
						<span class="name">{step.name}</span>
						<span class="points">{step.points}</span>
						<span class="step" style:height="{HEIGHTS[stepOf(step.place)]}px">
							{#if step.place === 1}
								<span class="crown"><ChromeIcon name="crown" small /></span>
							{/if}
							{step.place}
						</span>
					</div>
				</Enter>
			</div>
		{/if}
	{/each}
</div>

<style>
	/* As narrow as the design boards draw it, centered in a wider column. */
	.podium {
		display: flex;
		gap: var(--ui-space-2);
		align-items: flex-end;
		justify-content: center;
		width: 100%;
		max-width: var(--kit-piece);
		margin-inline: auto;
	}

	.slot {
		flex: 1 1 0;
		min-width: 0;
		max-width: 120px;
	}

	.stand {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-1);
		align-items: center;
		min-width: 0;
		text-align: center;
	}

	.name {
		max-width: 100%;
		overflow: hidden;
		font: var(--ui-text-label);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.points {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.step {
		box-sizing: border-box;
		display: flex;
		gap: var(--ui-space-1);
		align-items: center;
		align-self: stretch;
		justify-content: center;
		border-radius: var(--ui-radius-button-small) var(--ui-radius-button-small) 0 0;
		background: var(--ui-surface);
		font: var(--ui-text-heading);
	}

	.crown {
		display: inline-flex;
		color: var(--ui-primary);
	}
</style>
