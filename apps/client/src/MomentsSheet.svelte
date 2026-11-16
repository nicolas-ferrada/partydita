<script lang="ts">
	// The plaza's gestures and quick phrases, from their button in the bar, the dock or at a table: a
	// sheet, its title and its round Close, holding the gestures, each its word, and the phrases, each
	// as its bubble shows it, every one a button in a group that wraps to the sheet's width. A press
	// makes it, on the player's avatar at once and for the room, and closes the sheet, so that the
	// player sees it; a finger, a mouse, the keyboard (Tab, Enter, Space) and a gamepad's d-pad and A
	// all reach them. Close, a tap outside, Escape and B close it. It opens with the focus on the
	// first gesture, and gives it back to the button, as a sheet does.
	import {
		PLAZA_GESTURES,
		PLAZA_PHRASES,
		type PlazaGesture,
		type PlazaPhrase,
	} from '@partydita/protocol';
	import { Sheet, type I18n } from '@partydita/ui';
	import { GESTURE_WORDS, PHRASE_WORDS } from './plazaMoments';

	let {
		i18n,
		onGesture,
		onPhrase,
		onClose,
	}: {
		i18n: I18n;
		onGesture: (gesture: PlazaGesture) => void;
		onPhrase: (phrase: PlazaPhrase) => void;
		onClose: () => void;
	} = $props();

	const id = $props.id();

	// Before the sheet takes the focus on itself, which it leaves where what it holds put it.
	const focusFirst = (groups: HTMLElement): void => {
		groups.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
	};
</script>

<Sheet title={i18n.t('moments.title')} icon="smile" close={i18n.t('moments.close')} {onClose}>
	<div class="groups" {@attach focusFirst}>
		<h3 id="{id}-gestures">{i18n.t('moments.gestures')}</h3>
		<div class="choices" role="group" aria-labelledby="{id}-gestures">
			{#each PLAZA_GESTURES as gesture (gesture)}
				<button type="button" class="choice" onclick={() => onGesture(gesture)}>
					{i18n.t(GESTURE_WORDS[gesture])}
				</button>
			{/each}
		</div>
		<h3 id="{id}-phrases">{i18n.t('moments.phrases')}</h3>
		<div class="choices" role="group" aria-labelledby="{id}-phrases">
			{#each PLAZA_PHRASES as phrase (phrase)}
				<button type="button" class="choice phrase" onclick={() => onPhrase(phrase)}>
					{i18n.t(PHRASE_WORDS[phrase])}
				</button>
			{/each}
		</div>
	</div>
</Sheet>

<style>
	.groups {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
	}

	h3 {
		margin: 0;
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* As many in a row as fit, each as wide as its words, a finger's height at least. */
	.choices {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-2);
	}

	.choice {
		box-sizing: border-box;
		min-height: var(--ui-size-control);
		padding: 0 var(--ui-space-4);
		border: 0;
		border-radius: var(--ui-radius-chip);
		background: var(--ui-raised);
		color: var(--ui-text);
		font: var(--ui-text-button);
		cursor: pointer;
		/* No double-tap zoom, so a tap acts at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/* A phrase as its bubble shows it: the bubble's white and ink. */
	.phrase {
		background: var(--ui-card-face);
		color: var(--ui-ink);
	}

	@media (hover: hover) {
		.choice:hover {
			filter: brightness(1.08);
		}
	}

	.choice:active {
		transform: scale(0.97);
	}

	.choice:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (ui's Button.svelte says
	   how). */
	:global(html:not([data-gamepad])) .choice:focus:not(:focus-visible) {
		outline: none;
	}
</style>
