<script lang="ts">
	// The end-of-round moment over a game's screen: what happened, in the game's own words, on a card
	// at the foot of the plaza grown to the whole screen, clear of whom the camera moved in on, or on
	// a card in the middle, over a veil, where the plaza doesn't grow. A tap anywhere on it skips it,
	// as A, Enter, B and Escape do, and screen readers hear the words as they show.
	import type { I18n } from '@partydita/ui';
	import type { MomentShown } from './moment';

	let {
		i18n,
		moment,
		onSkip,
	}: {
		i18n: I18n;
		/** The moment that plays, or null. */
		moment: MomentShown | null;
		onSkip: () => void;
	} = $props();
</script>

<div class={{ moment: true, card: moment?.grow === false }}>
	{#if moment}
		<button type="button" class="skip" onclick={onSkip}>
			<span class="hint">{i18n.t('moment.skip')}</span>
		</button>
	{/if}
	<!-- There before the words, so that a screen reader reads them as they show. -->
	<div class={{ words: true, shown: moment !== null }} role="status">
		{#if moment}
			<p class="title">{moment.title}</p>
			<p class="detail">{moment.detail}</p>
		{/if}
	</div>
</div>

<style>
	/* Over the whole screen, the plaza grown included, and as nothing while no moment plays. */
	.moment {
		position: fixed;
		z-index: 3;
		inset: 0;
		pointer-events: none;
	}

	/* The whole screen takes a tap, a click, or a press of its own once the keyboard or a controller
	   reaches it: "Skip" says so at its foot, on a chip of its own over the plaza. */
	.skip {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		padding: 0 var(--ui-space-4) calc(var(--ui-space-4) + env(safe-area-inset-bottom));
		border: 0;
		background: none;
		color: var(--ui-text);
		font: inherit;
		cursor: pointer;
		pointer-events: auto;
		/* No double-tap zoom, so a tap skips at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.card .skip {
		background: var(--ui-veil);
	}

	.skip:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: calc(-2 * var(--ui-size-ring));
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .skip:focus:not(:focus-visible) {
		outline: none;
	}

	.hint {
		display: inline-flex;
		align-items: center;
		height: var(--ui-size-chip);
		padding: 0 var(--ui-space-3);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-surface);
		box-shadow: var(--ui-lift-1);
		font: var(--ui-text-chip);
	}

	/* The words, on a card of their own over the lower third the camera leaves clear, above "Skip".
	   Taps go through them to the screen under them. They're sized by the screen's height as well as
	   its width, so that on a phone turned sideways, with "Skip" under them, they still take no more
	   than its lower third: sized by the width alone, they'd rise over whom the camera moved in on. */
	.words {
		position: absolute;
		right: calc(var(--ui-space-4) + env(safe-area-inset-right));
		bottom: calc(var(--ui-size-chip) + 2 * var(--ui-space-4) + env(safe-area-inset-bottom));
		left: calc(var(--ui-space-4) + env(safe-area-inset-left));
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--ui-space-1);
		width: fit-content;
		max-width: 640px;
		margin: 0 auto;
		color: var(--ui-text);
		text-align: center;
	}

	.words.shown {
		box-sizing: border-box;
		padding: var(--ui-space-3) var(--ui-space-5);
		border-radius: var(--ui-radius-card);
		background: var(--ui-sheet);
		box-shadow: var(--ui-lift-2);
	}

	p {
		margin: 0;
		overflow-wrap: anywhere;
	}

	.title {
		font: var(--ui-text-title);
		font-size: clamp(1.25rem, min(6vw, 6vh) / var(--ui-scale), 2.5rem);
	}

	.detail {
		color: var(--ui-muted);
		font: var(--ui-text-subheading);
		font-size: clamp(1rem, min(3.5vw, 4vh) / var(--ui-scale), 1.375rem);
	}

	/* Once the plaza has mostly grown, the words rise into place. */
	.moment:not(.card) .words.shown {
		animation: said 0.4s ease-out 0.35s both;
	}

	@keyframes said {
		from {
			opacity: 0;
			transform: translateY(var(--ui-space-3));
		}
	}

	/* As a card: in the middle of the screen, over its veil, and still. */
	.card .words {
		top: 50%;
		right: auto;
		bottom: auto;
		left: 50%;
		width: min(420px, calc(100% - 2 * var(--ui-space-4)));
		padding: var(--ui-space-5) var(--ui-space-6);
		border-radius: var(--ui-radius-dialog);
		box-shadow: var(--ui-lift-3);
		transform: translate(-50%, -50%);
	}

	.card .title {
		font: var(--ui-text-heading);
	}

	.card .detail {
		font: var(--ui-text-subheading);
	}

	@media (prefers-reduced-motion: reduce) {
		.moment .words {
			animation: none;
		}
	}
</style>
