<script lang="ts">
	// The sound menu, from the game's speaker: a sheet over the game, its title and its round Close,
	// holding the volume's levels, off included, as a group of radio buttons drawn as rows, the picked
	// one with its check, which a finger, a mouse, the keyboard (Tab, the arrows, Space) and a
	// gamepad's d-pad and A all pick from. Close, a tap outside, Escape and B close it. It opens with
	// the focus on the current level, and gives it back to the speaker, as a sheet does.
	import { Icon, Sheet, type I18n } from '@partydita/ui';
	import { VOLUME_NAMES, VOLUMES } from './volume';
	import type { VolumeSetting } from './volumeSetting.svelte';

	let {
		i18n,
		volume,
		onClose,
	}: {
		i18n: I18n;
		volume: VolumeSetting;
		onClose: () => void;
	} = $props();

	const id = $props.id();

	// Before the sheet takes the focus on itself, which it leaves where what it holds put it.
	const focusPicked = (group: HTMLElement): void => {
		group.querySelector<HTMLInputElement>('input:checked')?.focus({ preventScroll: true });
	};
</script>

<Sheet title={i18n.t('sound.title')} close={i18n.t('sound.close')} {onClose}>
	<div class="levels" role="radiogroup" aria-label={i18n.t('sound.title')} {@attach focusPicked}>
		{#each VOLUMES as level (level)}
			<label class="level">
				<input
					type="radio"
					name="{id}-volume"
					value={level}
					checked={volume.current === level}
					onchange={() => volume.set(level)}
				/>
				<span class="face">
					{i18n.t(VOLUME_NAMES[level])}
					<span class="check"><Icon name="check" small /></span>
				</span>
			</label>
		{/each}
	</div>
</Sheet>

<style>
	/* A group of rows on the surface tone, a thin line between them, as the settings' groups. */
	.levels {
		display: flex;
		flex-direction: column;
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
	}

	.level {
		position: relative;
		display: block;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	.level:not(:last-child) {
		border-bottom: var(--ui-size-divider) solid var(--ui-raised);
	}

	/* The radio itself is kept for the keyboard, screen readers and a gamepad's focus, over the row
	   drawn for it, which a finger or a mouse presses through it. */
	input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: inherit;
	}

	.face {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--ui-space-3);
		min-height: var(--ui-size-row);
		padding: var(--ui-space-2) var(--ui-space-4);
		color: var(--ui-text);
		font: var(--ui-text-option);
	}

	/* The group's corners, so that a ring or a mouse's shade on its first or last row follows them. */
	.level:first-child .face {
		border-top-left-radius: var(--ui-radius-group);
		border-top-right-radius: var(--ui-radius-group);
	}

	.level:last-child .face {
		border-bottom-left-radius: var(--ui-radius-group);
		border-bottom-right-radius: var(--ui-radius-group);
	}

	.check {
		display: flex;
		color: var(--ui-primary);
		visibility: hidden;
	}

	input:checked + .face {
		font-weight: 700;
	}

	input:checked + .face .check {
		visibility: visible;
	}

	/* Darker under a mouse, which only raises the contrast of its words. */
	@media (hover: hover) {
		input:not(:checked):hover + .face {
			background: rgb(var(--ui-sheet-rgb) / 50%);
		}
	}

	input:focus + .face {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. Safari
	   before 15.4 has no :focus-visible and skips this rule, so it keeps the ring on every focus. */
	:global(html:not([data-gamepad])) input:focus:not(:focus-visible) + .face {
		outline: none;
	}
</style>
