<script lang="ts">
	// One of a question's options: a tile in the gradient of its place on screen, whatever option
	// lands there, with its letter in a white disc and the option's words in ink. How it stands never
	// shows by its color alone: the player's pick is ringed in the theme's selected, the right answer
	// in success and the player's wrong one in danger, each ring out of its edge, each with its mark
	// at its end, whose room every tile keeps, marked or not, so that a mark coming or going changes
	// how it looks, never its size; and one spent or beside the point is faded as anything that can't
	// be used. At the reveal, the faces of up to four who picked it, the audience's seat as its crowd,
	// each ringed so that one in the tile's colors still shows, then how many more. A screen reader
	// hears its letter, its words and how it stands. While the player may pick it, it's a button, and
	// it stays one once spent, a press doing nothing, so that the d-pad keeps its place; at the
	// reveal, it's none.
	// Marked by its place, for the focus to come back to it as the next question's options open
	// (`placeFocus('data-place')`). How it comes in, pops or shakes is the game's.
	import type { GameSeat } from './context';
	import Face from './Face.svelte';
	import Icon from './Icon.svelte';
	import Ring from './Ring.svelte';
	import type { KitTranslate } from './texts';
	import {
		facesOf,
		optionFill,
		tileFaded,
		tileLabel,
		tileLetter,
		tileMark,
		tileRing,
		type TileLook,
	} from './tile';

	let {
		kit,
		place,
		text,
		look,
		pickers = [],
		onpick,
	}: {
		kit: KitTranslate;
		/** Its place on screen, from 0, which gives it its letter and its gradient. */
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
	const ring = $derived(tileRing(look));

	// The mark's size, which its room keeps in every look.
	const MARK = 24;
</script>

{#snippet fill()}
	<span class={['fill', { faded: tileFaded(look) }]} style:--fill={optionFill(place)}>
		<span class="letter">{tileLetter(place)}</span>
		<span class="text">{text}</span>
		{#each faces.shown as { id, seat }, i (i)}
			<span class="picker"><Face {seat} {id} size={22} /></span>
		{/each}
		{#if faces.more > 0}
			<span class="more">{kit('kit.andMore', { count: faces.more })}</span>
		{/if}
		<span class="mark" style:--mark="{MARK}px">
			{#if mark !== null}
				<Icon icon={mark} size={MARK} />
			{/if}
		</span>
	</span>
	{#if ring !== null}
		<Ring tone={ring} radius="var(--ui-radius-option)" />
	{/if}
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
	/* What the rings and a press reach, the tile drawn inside it, so that a spent one's focus ring
	   doesn't fade with it. It keeps the room its ring takes out of its edge above and below, so that
	   the rings of two tiles side by side never meet, as the right answer's and the wrong one's. */
	.tile {
		position: relative;
		display: block;
		box-sizing: border-box;
		width: 100%;
		margin: var(--ui-size-ring-offset) 0;
		padding: 0;
		border: 0;
		border-radius: var(--ui-radius-option);
		background: none;
		color: var(--ui-ink);
		font: var(--ui-text-option);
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
		min-height: var(--ui-size-option);
		padding: var(--ui-space-3) var(--ui-space-4);
		border-radius: var(--ui-radius-option);
		background-image: var(--fill);
	}

	.faded {
		opacity: var(--ui-disabled);
	}

	/* The letter in its white disc, in ink. */
	.letter {
		display: grid;
		flex: none;
		place-items: center;
		width: 30px;
		height: 30px;
		border-radius: 50%;
		background: var(--ui-letter);
		font: var(--ui-text-chip);
		line-height: 1;
	}

	.text {
		flex: 1;
		min-width: 0;
		margin-left: var(--ui-space-3);
		overflow-wrap: anywhere;
	}

	.picker {
		display: inline-flex;
		flex: none;
		margin-left: 2px;
		border: 1.5px solid var(--ui-text);
		border-radius: 50%;
	}

	.more {
		flex: none;
		margin-left: var(--ui-space-1);
		font: var(--ui-text-chip);
	}

	/* There in every look, as wide as a mark, so that one coming or going never takes the words onto
	   another line. */
	.mark {
		display: inline-flex;
		flex: none;
		width: var(--mark);
		margin-left: var(--ui-space-2);
	}

	/* Under a mouse, its gradient brightens a little, which only raises its words' contrast, where a
	   shade of ink would take them under 4.5:1 at the violet end; a press presses it in. Only while a
	   press still picks it. */
	@media (hover: hover) {
		.tile[aria-disabled='false']:hover .fill {
			filter: brightness(1.08);
		}
	}

	.tile[aria-disabled='false']:active .fill {
		transform: scale(0.97);
	}

	/* The keyboard's and a controller's ring, over the pick's while it has the focus: the pick still
	   shows by its mark. */
	.tile:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .tile:focus:not(:focus-visible) {
		outline: none;
	}
</style>
