<script lang="ts">
	// The top three on their steps, as the production client's podium: laid out second, first and
	// third, each rising in after the one below it, the first with a trophy. Ties share a place and
	// its step's height.
	import Enter from './Enter.svelte';
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';

	/** One on the podium. */
	interface Step {
		readonly id: string;
		readonly name: string;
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

	/** Each place's step, in CSS pixels. */
	const HEIGHTS = [96, 68, 48];
	/** When each of the best three rises, in milliseconds: the third first, the first last. */
	const DELAYS = [500, 250, 0];

	// Second, first, third, as many as there are.
	const slots = $derived([1, 0, 2].filter((i) => i < top.length));
</script>

<div class="podium">
	{#each slots as i (i)}
		{@const step = top[i]}
		{#if step}
			<div class="slot">
				<Enter delay={DELAYS[i] ?? 0} duration={420} offset={0.35}>
					<div class="stand">
						{#if step.place === 1}
							<span class="trophy"><Icon icon={ICONS.trophy} size={30} /></span>
						{/if}
						<span class="name">{step.name}</span>
						<span class="points">{step.points}</span>
						<span
							class={{ step: true, first: step.place === 1 }}
							style:height="{HEIGHTS[step.place - 1] ?? HEIGHTS[2]}px"
						>
							{step.place}
						</span>
					</div>
				</Enter>
			</div>
		{/if}
	{/each}
</div>

<style>
	/* No wider than the production client's column, so that its steps stand as tall as wide, and
	   centered in a wider one. */
	.podium {
		display: flex;
		align-items: flex-end;
		justify-content: center;
		width: 100%;
		max-width: var(--kit-piece);
		margin-inline: auto;
	}

	.slot {
		flex: 1;
		min-width: 0;
	}

	.stand {
		display: flex;
		flex-direction: column;
		align-items: center;
		min-width: 0;
		text-align: center;
	}

	.trophy {
		display: inline-flex;
		color: var(--kit-yellow);
	}

	.name {
		max-width: 100%;
		overflow: hidden;
		font-weight: 800;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.points {
		color: rgb(255 255 255 / 75%);
		font-size: 12px;
	}

	.step {
		box-sizing: border-box;
		align-self: stretch;
		margin: 4px 4px 0;
		padding-top: 6px;
		border-radius: 12px 12px 0 0;
		background: rgb(255 255 255 / 12%);
		font-size: 22px;
		font-weight: 900;
		line-height: 1.2;
		text-align: center;
	}

	.first {
		background: rgb(var(--kit-yellow-rgb) / 35%);
	}
</style>
