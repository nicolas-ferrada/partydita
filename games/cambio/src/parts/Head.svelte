<script lang="ts">
	// The protagonist's head, drawn as the player's face over the stage's drawing: centered at `x`,
	// `y`, `d` across, in the square's units (100 a side), and tilted `tilt` degrees.
	import { Face, type GameSeat } from '@partydita/game-kit';

	let {
		seat,
		side,
		x,
		y,
		d,
		tilt = 0,
	}: {
		seat: GameSeat | undefined;
		/** The square's side, in CSS pixels. */
		side: number;
		x: number;
		y: number;
		d: number;
		tilt?: number;
	} = $props();

	const size = $derived(Math.max(1, Math.round((side * d) / 100)));
</script>

<div
	class="head"
	style:left="{x}%"
	style:top="{y}%"
	style:width="{d}%"
	style:height="{d}%"
	style:transform="translate(-50%, -50%) rotate({tilt}deg)"
>
	<Face {seat} {size} />
</div>

<style>
	.head {
		position: absolute;
		display: grid;
		place-items: center;
		pointer-events: none;
	}
</style>
