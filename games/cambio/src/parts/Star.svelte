<svelte:options namespace="svg" />

<script lang="ts">
	// The star of a microgame, the player's own character, drawn whole in its flat drawing's frame,
	// reacting as its pose says: with its face for it; jumping for joy among sparkles; its hat
	// knocked off, flying to land beside it; or grey and faded, out of the game. The scene places it,
	// and moves it as the microgame does. With less motion asked for, nothing jumps or flies: the
	// hat is simply off beside it.
	import CharacterFigure from '@partydita/game-kit/CharacterFigure';
	import type { Character } from '@partydita/protocol';
	import type { Pose } from '../reaction';

	let { character, pose }: { character: Character; pose: Pose } = $props();

	// The grey's own filter, apart from any other star's on the page.
	const uid = $props.id();
	const grey = `${uid}-grey`;

	// A sparkle's four points around its middle, `r` from it.
	const sparkle = (x: number, y: number, r: number): string => {
		const k = r * 0.28;
		return `M${x} ${y - r}L${x + k} ${y - k}L${x + r} ${y}L${x + k} ${y + k}L${x} ${y + r}L${x - k} ${y + k}L${x - r} ${y}L${x - k} ${y - k}Z`;
	};
	const SPARKLES = [
		{ d: sparkle(-20, 30, 11), color: 'yellow' },
		{ d: sparkle(130, 20, 11), color: 'sky' },
		{ d: sparkle(115, 85, 11), color: 'pink' },
	] as const;
</script>

{#if pose.grey}
	<filter id={grey}>
		<feColorMatrix type="saturate" values="0" />
	</filter>
{/if}
<g class={['star', pose.grey && 'grey']} filter={pose.grey ? `url(#${grey})` : undefined}>
	{#if pose.cheer}
		{#each SPARKLES as { d, color } (color)}
			<path class={['sparkle', color]} {d} />
		{/each}
	{/if}
	<g class={['body', pose.cheer && 'hop']}>
		<CharacterFigure {character} expression={pose.face} hat={pose.knocked ? 'off' : 'on'} />
	</g>
	{#if pose.knocked}
		<g transform="translate(75 -25) rotate(28) scale(0.775)">
			<g class="knocked">
				<CharacterFigure {character} hat="only" />
			</g>
		</g>
	{/if}
</g>

<style>
	.grey {
		opacity: 0.45;
	}

	.sparkle.yellow {
		fill: var(--kit-yellow);
	}

	.sparkle.sky {
		fill: var(--kit-sky);
	}

	.sparkle.pink {
		fill: var(--kit-pink);
	}

	.knocked {
		transform-origin: 0 0;
	}

	@media (prefers-reduced-motion: no-preference) {
		.hop {
			animation: hop 0.8s ease-in-out infinite;
		}

		/* From on its head, where the drawing's frame puts it, to where it lands. */
		.knocked {
			animation: knocked 0.35s ease-out;
		}
	}

	@keyframes hop {
		0%,
		100% {
			transform: translateY(0);
		}

		50% {
			transform: translateY(-14px);
		}
	}

	@keyframes knocked {
		from {
			transform: scale(1.29) rotate(-28deg) translate(-75px, 25px);
		}
	}
</style>
