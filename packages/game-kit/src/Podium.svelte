<script lang="ts">
	// The podium of every game's end: up to three, laid out second, first and third, each with their
	// face, name and points over a step with their place on it, rising in one after another, the
	// third first, and the first place's trophy in the primary's yellow. A tie shares its place, and so
	// its step's height. On a phone, the steps are in the theme's surface, the trophy beside the first
	// place; on a computer, bigger, as the design boards draw it, in the primary's yellow, lilac and
	// orange, the trophy over the first's face. Screen readers skip it: the ranking says everyone's
	// place and points.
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

	/** When each of the best three rises, in milliseconds: the third first, the first last. */
	const DELAYS = [500, 250, 0];

	// Second, first, third, as many as there are.
	const slots = $derived([1, 0, 2].filter((i) => i < top.length));
</script>

<div class="podium" aria-hidden="true">
	{#each slots as i (i)}
		{@const step = top[i]}
		{#if step}
			{@const level = stepOf(step.place)}
			<div class="slot">
				<Enter delay={DELAYS[i] ?? 0} duration={420} offset={0.35}>
					<div class={{ stand: true, topped: step.place === 1 }}>
						<span class="face-box">
							<Face seat={step.seat} id={step.id} left={step} size={32} />
						</span>
						<span class="name">{step.name}</span>
						<span class="points">{step.points}</span>
						<span
							class={{ step: true, first: level === 0, second: level === 1, third: level === 2 }}
						>
							{#if step.place === 1}
								<span class="trophy"><ChromeIcon name="trophy" small /></span>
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
		/* The steps rise out of its floor, cut at its foot: from below it, they'd reach past the foot
		   of the phase that scrolls, which would show a scrollbar for as long as they rise. */
		overflow-y: clip;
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

	/* Its own box, as tall as the face, with no line around it. */
	.face-box {
		display: flex;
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

	/* Each step's height, highest first, as the design boards draw them. */
	.first {
		height: 64px;
	}

	.second {
		height: 44px;
	}

	.third {
		height: 32px;
	}

	.trophy {
		display: inline-flex;
		color: var(--ui-primary);
	}

	/* On a computer, as the design boards draw it beside the ranking: wider, its faces twice as big,
	   its steps taller, in the primary's yellow, lilac and orange with ink words, and the trophy over
	   the first's face. The steps are as tall as the boards draw them on a screen 720 px high or
	   taller, and give up a share of every pixel a shorter one lacks (--short), each in proportion to
	   its height, down to a phone's heights, so that the actions under them stay in view. */
	:global(html[data-layout='computer']) .podium {
		--short: max(0px, 720px - 100vh / var(--ui-scale));
		gap: var(--ui-space-3);
		max-width: none;
	}

	:global(html[data-layout='computer']) .slot {
		max-width: 140px;
	}

	:global(html[data-layout='computer']) .stand {
		gap: var(--ui-space-2);
	}

	:global(html[data-layout='computer']) .face-box {
		zoom: 2;
	}

	:global(html[data-layout='computer']) .name {
		font: var(--ui-text-subheading);
	}

	:global(html[data-layout='computer']) .points {
		font: var(--ui-text-label);
	}

	:global(html[data-layout='computer']) .step {
		border-radius: var(--ui-radius-tile) var(--ui-radius-tile) 0 0;
		color: var(--ui-ink);
		font: var(--ui-text-title);
	}

	:global(html[data-layout='computer']) .first {
		height: max(64px, 170px - 0.4 * var(--short));
		background: var(--ui-primary);
	}

	:global(html[data-layout='computer']) .second {
		height: max(44px, 120px - 0.28 * var(--short));
		background: var(--kit-lilac);
	}

	:global(html[data-layout='computer']) .third {
		height: max(32px, 86px - 0.2 * var(--short));
		background: var(--kit-orange);
	}

	/* The trophy over the face, in the room the stand leaves over it. */
	:global(html[data-layout='computer']) .topped {
		position: relative;
		padding-top: calc(var(--ui-size-icon-large) + var(--ui-space-2));
	}

	:global(html[data-layout='computer']) .trophy {
		position: absolute;
		top: 0;
		left: 50%;
		transform: translateX(-50%);
	}

	:global(html[data-layout='computer']) .trophy > :global(svg) {
		width: var(--ui-size-icon-large);
		height: var(--ui-size-icon-large);
	}
</style>
