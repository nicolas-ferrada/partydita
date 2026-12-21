<script lang="ts">
	// A character's preview, as the plaza draws it: the plaza's code is fetched only once the preview
	// shows, a chunk the entry never carries, and it draws the character alone on a small canvas of
	// its own. Until it has drawn, and wherever it can't (no WebGL2, the 3D plaza off or fallen back
	// to 2D, its code failing to load, or its canvas losing its context), the character is drawn
	// flat, with the same choices. A gesture asked for plays on whichever shows, once, the flat
	// drawing moving its whole body as the plaza moves it, and with less motion, held still. Bare, it
	// fills its place on whatever is behind it, as over the entry's plaza, with no frame of its own.
	import { lessMotion } from '@partydita/game-kit/motion';
	import type { CharacterPreview } from '@partydita/plaza';
	import { PORTRAIT_DUSK } from '@partydita/plaza/characters';
	import { GESTURE_SECONDS } from '@partydita/plaza/gestures';
	import type { Character, PlazaGesture } from '@partydita/protocol';
	import CharacterFlat, { FLAT_HEIGHT } from './CharacterFlat.svelte';
	import { flatGestureFrames, flatStand } from './flatGesture';
	import { nextPlay, playAge, type GesturePlay } from './previewGesture';

	let {
		label,
		id,
		character,
		threeD,
		gesture = null,
		gestureKey = 0,
		bare = false,
	}: {
		/** What the preview shows, for screen readers. */
		label: string;
		/** The player's id, whose mood and gaze the character keeps. */
		id: string;
		character: Character;
		/** Whether it may draw in 3D: not where the plaza is off or fell back to 2D. */
		threeD: boolean;
		/**
		 * A gesture to play once, from when it's asked: another one, or the same with another
		 * `gestureKey`, plays over the one under way, from its start. Null asks for none, and lets
		 * one under way end.
		 */
		gesture?: PlazaGesture | null;
		/** Changed to play `gesture` again from its start, as each time it's picked. */
		gestureKey?: number;
		/** Whether it fills its place on what's behind it, rather than in the portrait's own frame. */
		bare?: boolean;
	} = $props();

	// The 3D preview once it has drawn, and whether it can't.
	let drawn = $state(false);
	let failed = $state(false);
	let preview: CharacterPreview | undefined;

	// The gesture asked for, from when it was asked, worked out again only as the ask changes: the one
	// before it is kept to go on with, where the ask is the same, or none.
	let asked: GesturePlay | null = null;
	const playing = $derived.by(() => {
		asked = nextPlay(asked, gesture, gestureKey, performance.now());
		return asked;
	});

	/** Plays the gesture under way on the 3D preview, from as far in as it is. */
	const playOn = (on: CharacterPreview | undefined, play: GesturePlay | null): void => {
		const age = playAge(play, performance.now());
		if (on && play && age !== null) on.gesture(play.gesture, age, lessMotion());
	};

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
				// The character now: it may have changed while the code loaded, and a gesture asked
				// meanwhile goes on from where the flat drawing has it.
				preview.show(id, character);
				playOn(preview, playing);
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

	$effect(() => {
		playOn(preview, playing);
	});

	/**
	 * The flat drawing's motion for the gesture under way, from as far in as it is, as it shows or a
	 * gesture is asked: the graphics card moves it, and nothing runs while it's still.
	 */
	const flatMotion = (drawing: HTMLElement) => {
		const play = playing;
		const age = playAge(play, performance.now());
		if (play === null || age === null) return;
		const motion = drawing.animate(flatGestureFrames(play.gesture, lessMotion(), FLAT_HEIGHT), {
			duration: GESTURE_SECONDS * 1000,
			delay: -age * 1000,
		});
		return () => motion.cancel();
	};
</script>

<div
	class={{ preview: true, bare }}
	role="img"
	aria-label={label}
	style:--dusk-top={PORTRAIT_DUSK[0]}
	style:--dusk-bottom={PORTRAIT_DUSK[1]}
>
	{#if !drawn}
		<div class="flat" style:--stand={flatStand(FLAT_HEIGHT)} {@attach flatMotion}>
			<CharacterFlat {character} />
		</div>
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
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		box-sizing: border-box;
		flex: none;
		width: 120px;
		height: 144px;
		padding: 8px 4px 6px;
		overflow: hidden;
		border-radius: var(--ui-radius-card);
		background: linear-gradient(var(--dusk-top), var(--dusk-bottom));
	}

	/* On the bottom edge, with the room a gesture lifts it into over it, as the 3D one is framed, and
	   moved about its feet. */
	.flat {
		flex: none;
		height: calc(var(--stand) * 100%);
		transform-origin: 50% 100%;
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

	/* Bare: as big as its place, on whatever is behind it. */
	.preview.bare {
		width: 100%;
		height: 100%;
		padding: 0;
		border-radius: 0;
		background: none;
	}

	.bare .canvas {
		inset: 0;
	}
</style>
