<script lang="ts">
	// One of a question's options, as the production client draws Trivia's: a tile in the color of
	// its place on screen, with its letter in a disc and the option's words, ringed as the player's
	// pick, mint as the right answer and coral as the player's wrong one, faded where it's spent or
	// beside the point, and the mark of how it stands at its end. At the reveal, the faces of up to
	// four who picked it, the audience's seat as its crowd, each ringed so that one in the tile's
	// color still shows, then how many more. A screen reader hears its letter, its words and how it
	// stands. While the player may pick it, it's a button, and it stays one once spent, a press doing
	// nothing, so that the d-pad keeps its place; at the reveal, it's none. Marked by its place, for
	// the focus to come back to it as the next question's options open (`placeFocus('data-place')`).
	// How it comes in, pops or shakes is the game's.
	import type { GameSeat } from './context';
	import Face from './Face.svelte';
	import Icon from './Icon.svelte';
	import type { KitTranslate } from './texts';
	import { facesOf, tileColor, tileLabel, tileLetter, tileMark, type TileLook } from './tile';

	let {
		kit,
		place,
		text,
		look,
		pickers = [],
		onpick,
	}: {
		kit: KitTranslate;
		/** Its place on screen, from 0, which gives it its letter and its color. */
		place: number;
		/** The option's words. */
		text: string;
		look: TileLook;
		/**
		 * Who picked it, at the reveal, in the view's order: each one's id, so that the audience's seat
		 * draws its crowd, and seat, or none for one who left and the audience's seat.
		 */
		pickers?: readonly { readonly id: string; readonly seat: GameSeat | undefined }[];
		/** The player picks it, only while it's open. Without it, as at the reveal, it's no button. */
		onpick?: () => void;
	} = $props();

	const open = $derived(look === 'open');
	const label = $derived(tileLabel(kit, place, text, look));
	const faces = $derived(facesOf(pickers));
	const mark = $derived(tileMark(look));
</script>

{#snippet fill()}
	<span
		class={['fill', { mine: look === 'mine', faded: look === 'dimmed' || look === 'neutral' }]}
		style:background-color="var(--kit-{tileColor(place, look)})"
	>
		<span class="letter">{tileLetter(place)}</span>
		<span class="text">{text}</span>
		{#each faces.shown as { id, seat }, i (i)}
			<span class="ring"><Face {seat} {id} size={22} /></span>
		{/each}
		{#if faces.more > 0}
			<span class="more">{kit('kit.andMore', { count: faces.more })}</span>
		{/if}
		{#if mark !== null}
			<span class="mark"><Icon icon={mark} /></span>
		{/if}
	</span>
{/snippet}

{#if onpick === undefined}
	<div class="tile" role="img" aria-label={label}>
		{@render fill()}
	</div>
{:else}
	<button
		type="button"
		class="tile"
		aria-label={label}
		aria-pressed={look === 'mine'}
		aria-disabled={!open}
		data-place={place}
		onclick={() => {
			if (open) onpick();
		}}
	>
		{@render fill()}
	</button>
{/if}

<style>
	/* What the focus rings and a press reaches, the tile drawn inside it, so that a spent one's ring
	   doesn't fade with it. */
	.tile {
		display: block;
		box-sizing: border-box;
		width: 100%;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 16px;
		background: none;
		color: var(--kit-ink);
		font: inherit;
		text-align: start;
		-webkit-tap-highlight-color: transparent;
	}

	button.tile {
		cursor: default;
		touch-action: manipulation;
	}

	button.tile[aria-disabled='false'] {
		cursor: pointer;
	}

	.fill {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		min-height: 58px;
		padding: 10px 12px;
		border-radius: 16px;
	}

	/* The player's pick, ringed in white inside its edge. */
	.mine {
		border: 3px solid #fff;
	}

	.faded {
		opacity: 0.45;
	}

	.letter {
		display: grid;
		flex: none;
		place-items: center;
		width: 30px;
		height: 30px;
		border-radius: 50%;
		background: rgb(255 255 255 / 45%);
		font-size: 16px;
		font-weight: 900;
		line-height: 1;
	}

	.text {
		flex: 1;
		min-width: 0;
		margin-left: 12px;
		font-size: 18px;
		font-weight: 800;
		overflow-wrap: anywhere;
	}

	.ring {
		display: inline-flex;
		flex: none;
		margin-left: 2px;
		border: 1.5px solid #fff;
		border-radius: 50%;
	}

	.more {
		flex: none;
		margin-left: 4px;
		font-weight: 800;
	}

	.mark {
		display: inline-flex;
		flex: none;
		margin-left: 6px;
	}

	/* Material's state layers, in the tile's ink, while a press still picks it. */
	@media (hover: hover) {
		.tile[aria-disabled='false']:hover .fill {
			background-image: linear-gradient(rgb(var(--kit-ink-rgb) / 8%), rgb(var(--kit-ink-rgb) / 8%));
		}
	}

	.tile[aria-disabled='false']:active .fill {
		background-image: linear-gradient(rgb(var(--kit-ink-rgb) / 12%), rgb(var(--kit-ink-rgb) / 12%));
	}

	.tile:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	:global(html:not([data-gamepad])) .tile:focus:not(:focus-visible) {
		outline: none;
	}
</style>
