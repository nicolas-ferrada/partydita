<script lang="ts">
	// The player's own character over the entry, big, in the middle of what shows of the plaza: on a
	// phone held upright, the plaza's box over the sheet, beside the gear and under its notices; on a
	// computer, the plaza at the right of the title card. It's the character the new guest is saved
	// wearing as the player gets in (entryLook.ts), told to the entry as it shows, with the nickname
	// over it as the field has it, as the plaza writes a name over a member's head, which the field
	// already says to screen readers. It breathes and sways as the plaza's avatars do while they
	// stand, waves as it first shows and at each `waves`, and with less motion, holds still. It draws
	// in 3D once the 3D plaza shows, on the plaza; until then, so as not to slow its load, and over
	// the 2D plaza, flat, on the plaza's dusk, which covers it. It's out of sight while a phone's
	// keyboard pushes the plaza's box away, and where what the gear's row and its notices leave is too
	// short for it. Nothing in it takes a press.
	import { lessMotion } from '@partydita/game-kit/motion';
	import { PORTRAIT_DUSK } from '@partydita/plaza/characters';
	import type { ApiRequest, AuthResult } from '@partydita/protocol';
	import { borderHeight, sheetRoomHere, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import CharacterPreview from './CharacterPreview.svelte';
	import { pickLook } from './entryLook';
	import { BREATH_LOOP, playIdle, SWAY_LOOP } from './idleMotion';

	let {
		i18n,
		nickname,
		top,
		threeD,
		waves,
		random = Math.random,
		onLook,
	}: {
		i18n: I18n;
		/** The nickname as the field has it now. */
		nickname: string;
		/** How much of the screen's top, in pixels, the row of the gear and its notices cover. */
		top: number;
		/** Whether the 3D plaza shows, as the character then draws in 3D. */
		threeD: boolean;
		/** Changed to wave again, as the dice writes another nickname. */
		waves: number;
		/** Where the look's chance comes from: numbers from 0 up to 1, as `Math.random` gives. */
		random?: () => number;
		/** Told, once, the profile change that saves the look it shows, if it has one. */
		onLook: (save: ApiRequest<AuthResult, string> | undefined) => void;
	} = $props();

	// Picked once, as it first shows, and told at once, so that a press saves what showed.
	const look = untrack(() => pickLook(random));
	untrack(() => onLook(look.save));

	// The least height, in pixels, left under the row and its notices for the character to read as
	// one under its name, about twice a finger's target: under it, it stays out of sight.
	const LEAST = 88;

	const room = sheetRoomHere();
	const still = lessMotion();
	let height = $state(0);
	const name = $derived(nickname.trim());
</script>

<div
	class={{ stage: true, dusk: !threeD, away: room?.box === 'away' }}
	style:--top="{top}px"
	style:--stand="{room?.stand?.height ?? 0}px"
	style:--dusk-top={PORTRAIT_DUSK[0]}
	style:--dusk-bottom={PORTRAIT_DUSK[1]}
>
	<div class="room" {@attach borderHeight((next) => (height = next))}>
		<div class={{ cast: true, cramped: height < LEAST }}>
			{#if name}
				<p class="name" aria-hidden="true">{name}</p>
			{/if}
			<div class="figure" {@attach (element) => playIdle(element, SWAY_LOOP, still)}>
				<div class="breath" {@attach (element) => playIdle(element, BREATH_LOOP, still)}>
					<CharacterPreview
						label={i18n.t('account.characterPreview')}
						id={look.id}
						character={look.character}
						{threeD}
						gesture="wave"
						gestureKey={waves}
						bare
					/>
				</div>
			</div>
		</div>
	</div>
</div>

<style>
	/* On a phone, where the plaza's box over the sheet is, as tall as the sheet leaves it, the
	   screen's inset inside its sides and its top and over the sheet, within the safe area: over the
	   plaza. */
	.stage {
		position: fixed;
		z-index: 1;
		top: calc(var(--ui-size-inset) + env(safe-area-inset-top));
		right: calc(var(--ui-size-inset) + env(safe-area-inset-right));
		left: calc(var(--ui-size-inset) + env(safe-area-inset-left));
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		height: max(
			0px,
			calc(100% - var(--stand) - 2 * var(--ui-size-inset) - env(safe-area-inset-top))
		);
		padding: 0 var(--ui-space-3) var(--ui-space-3);
		border-radius: var(--ui-radius-box);
		pointer-events: none;
		/* How much of the screen's top the notices under the row of the gear cover, if any. */
		--notices: max(
			0px,
			calc(var(--top) - env(safe-area-inset-top) - var(--ui-size-inset) - var(--ui-size-float))
		);
	}

	/* Over the 2D plaza, the plaza's dusk, which covers it, as a portrait stands on. */
	.stage.dusk {
		background: linear-gradient(var(--dusk-top), var(--dusk-bottom));
	}

	/* On a computer, the plaza at the right of the title card, to the screen's edges. */
	:global([data-layout='computer']) .stage {
		top: 0;
		right: 0;
		bottom: 0;
		left: calc(
			env(safe-area-inset-left) + var(--ui-size-title-card-side) + var(--ui-size-title-card)
		);
		height: auto;
		padding: 0 calc(env(safe-area-inset-right) + var(--ui-size-inset))
			calc(env(safe-area-inset-bottom) + var(--ui-size-inset)) var(--ui-size-inset);
		border-radius: 0;
	}

	/* What it stands in, which it measures: the whole box beside the gear, whose row holds nothing
	   else on the entry, or, while notices show under it, what they leave under them. A margin,
	   rather than the stage's padding, so that notices taller than the box never grow it; and as
	   either, since CSS has no condition: the notices' height, times a thousand, is none without
	   them and more than enough with any. */
	.room {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		min-height: 0;
		margin-top: min(
			calc(var(--top) - var(--ui-size-inset) - env(safe-area-inset-top)),
			calc(var(--notices) * 1000)
		);
	}

	:global([data-layout='computer']) .room {
		margin-top: max(
			calc(env(safe-area-inset-top) + var(--ui-size-inset)),
			min(var(--top), calc(var(--notices) * 1000))
		);
	}

	/* The name over the character, in the middle of it, as tall as it is. */
	.cast {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-1);
		min-height: 0;
	}

	/* As the plaza writes a name over a member's head: white, on its ink seen through, rounded. */
	.name {
		flex: none;
		box-sizing: border-box;
		/* Clear of the gear at the box's corner, centered as it is. */
		max-width: calc(100% - 2 * var(--ui-size-float));
		margin: 0;
		padding: var(--ui-space-1) var(--ui-space-3);
		overflow: hidden;
		border-radius: var(--ui-radius-chip);
		background: rgb(var(--ui-prop-ink-rgb) / 72%);
		color: var(--ui-text);
		font: var(--ui-text-subheading);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* As tall as the room leaves it, up to a computer's, in a portrait's shape, and moved about its
	   feet, at the middle of its foot. */
	.figure {
		flex: 1 1 0;
		min-height: 0;
		max-height: 360px;
		aspect-ratio: 5 / 6;
		transform-origin: 50% 100%;
	}

	.breath {
		width: 100%;
		height: 100%;
		transform-origin: 50% 100%;
	}

	/* Out of sight, its drawing kept, which draws nothing while it's out: a 3D one shows its own
	   canvas whatever hides what holds it. Last, over the stage's and the cast's own display. */
	.stage.away,
	.cast.cramped {
		display: none;
	}
</style>
