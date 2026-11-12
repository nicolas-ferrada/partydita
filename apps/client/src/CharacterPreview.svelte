<script lang="ts">
	// A character's preview, as the plaza draws it: the plaza's code is fetched only once the preview
	// shows, a chunk the entry never carries, and it draws the character alone on a small canvas of
	// its own. Until it has drawn, and wherever it can't (no WebGL2, the 3D plaza off or fallen back
	// to 2D, its code failing to load, or its canvas losing its context), the character is drawn
	// flat, with the same choices.
	import type { CharacterPreview } from '@partydita/plaza';
	import { PORTRAIT_DUSK } from '@partydita/plaza/characters';
	import type { Character } from '@partydita/protocol';
	import CharacterFlat from './CharacterFlat.svelte';

	let {
		label,
		id,
		character,
		threeD,
	}: {
		/** What the preview shows, for screen readers. */
		label: string;
		/** The player's id, whose mood and gaze the character keeps. */
		id: string;
		character: Character;
		/** Whether it may draw in 3D: not where the plaza is off or fell back to 2D. */
		threeD: boolean;
	} = $props();

	// The 3D preview once it has drawn, and whether it can't.
	let drawn = $state(false);
	let failed = $state(false);
	let preview: CharacterPreview | undefined;

	const draw3D = (host: HTMLElement) => {
		let gone = false;
		import('@partydita/plaza')
			.then(({ createCharacterPreview }) => {
				if (gone) return;
				preview = createCharacterPreview(host, {
					onLost: () => {
						drawn = false;
						failed = true;
					},
				});
				// The character now: it may have changed while the code loaded.
				preview.show(id, character);
				drawn = true;
			})
			.catch((error: unknown) => {
				if (gone) return;
				// Why helps whoever tests on a device, and holds nothing about the player.
				console.warn('The character’s preview could not draw in 3D:', error);
				failed = true;
			});
		return () => {
			gone = true;
			preview?.dispose();
			preview = undefined;
			drawn = false;
		};
	};

	// Read before the preview is there too, so that a pick made after it came is drawn.
	$effect(() => {
		const shown = { id, character };
		preview?.show(shown.id, shown.character);
	});
</script>

<div
	class="preview"
	role="img"
	aria-label={label}
	style:--dusk-top={PORTRAIT_DUSK[0]}
	style:--dusk-bottom={PORTRAIT_DUSK[1]}
>
	{#if !drawn}
		<CharacterFlat {character} />
	{/if}
	{#if threeD && !failed}
		<div class={{ canvas: true, drawn }} {@attach draw3D}></div>
	{/if}
</div>

<style>
	/* Taller than wide, as an avatar stands, with its accessory's room above it, on the plaza's dusk
	   that its portrait stands on, against which its ink line shows as it does in the plaza. */
	.preview {
		position: relative;
		box-sizing: border-box;
		flex: none;
		width: 120px;
		height: 144px;
		padding: 8px 4px 6px;
		overflow: hidden;
		border-radius: var(--ui-radius-card);
		background: linear-gradient(var(--dusk-top), var(--dusk-bottom));
	}

	/* Over the flat drawing, in the same frame. */
	.canvas {
		position: absolute;
		inset: 8px 4px 6px;
		visibility: hidden;
	}

	.canvas.drawn {
		visibility: visible;
	}
</style>
