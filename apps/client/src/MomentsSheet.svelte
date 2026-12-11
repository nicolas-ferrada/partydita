<script lang="ts">
	// The plaza's gestures and quick phrases, from their button in the bar, the dock or at a table: a
	// sheet, its title and its round Close, holding the gestures, each its word, and the phrases, each
	// as its bubble shows it, every one a button in a group that wraps to the sheet's width. A press
	// makes it, on the player's avatar at once and for the room, and the sheet stays open for the
	// next, the focus where it was; a finger, a mouse, the keyboard (Tab, Enter, Space) and a
	// gamepad's d-pad and A all reach them. Close, a tap outside, Escape and B close it. It opens with
	// the focus on the first gesture, and gives it back to the button, as a sheet does.
	//
	// A gesture the shop sells that the player doesn't own carries its price by a coin, and one gotten
	// another way a padlock alone; screen readers hear the price after its name. Its press buys nothing
	// here: its holder opens the Shop over the sheet, on that gesture, and the focus stays on it, for
	// when the Shop closes back to the sheet. Under the gestures, a line screen readers hear as it
	// changes says a gesture isn't the player's yet, once the room refused one the shop said was
	// theirs and the sheet opened again to say so.
	import {
		PLAZA_GESTURES,
		PLAZA_PHRASES,
		type PlazaGesture,
		type PlazaPhrase,
		type Shop,
	} from '@partydita/protocol';
	import { Icon, Sheet, type I18n } from '@partydita/ui';
	import { gestureLock } from './gestureLock';
	import { GESTURE_WORDS, PHRASE_WORDS } from './plazaMoments';
	import Coins from './profile/Coins.svelte';
	import { coinsOf } from './profile/coins';

	let {
		i18n,
		shop,
		refused,
		onGesture,
		onPhrase,
		onShop,
		onClose,
	}: {
		i18n: I18n;
		/** The account's shop, as far as the app knows it: none, every gesture goes out. */
		shop: Shop | undefined;
		/** Whether the room refused a gesture the shop said was the player's: it says why. */
		refused: boolean;
		onGesture: (gesture: PlazaGesture) => void;
		onPhrase: (phrase: PlazaPhrase) => void;
		/** A gesture the player doesn't own, pressed: its holder opens the Shop over the sheet on it. */
		onShop: (gesture: PlazaGesture) => void;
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
				{@const lock = gestureLock(shop, gesture)}
				<button
					type="button"
					class={{ choice: true, locked: lock !== undefined }}
					aria-haspopup={lock ? 'dialog' : undefined}
					onclick={() => (lock ? onShop(gesture) : onGesture(gesture))}
				>
					{i18n.t(GESTURE_WORDS[gesture])}
					{#if lock}
						<span class="tag">
							{#if lock.kind === 'earned'}
								<Icon name="lock" small />
							{:else}
								<Coins text={String(lock.price)} label={coinsOf(i18n, lock.price)} size={14} />
							{/if}
						</span>
					{/if}
				</button>
			{/each}
		</div>
		<!-- Empty, it takes no room, but stays, for screen readers to hear what it then says. -->
		<div class="said" role="status">
			{#if refused}
				{i18n.t('account.lockedCosmetic')}
			{/if}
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

	/* A gesture that isn't the player's: its word, then its price or its padlock, in quieter words. */
	.locked {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-2);
	}

	.tag {
		display: inline-flex;
		align-items: center;
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* That a gesture isn't the player's yet. */
	.said {
		font: var(--ui-text-small);
	}

	.said:empty {
		margin-top: calc(var(--ui-space-3) * -1);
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
