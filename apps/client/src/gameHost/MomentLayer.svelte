<script lang="ts">
	// The end-of-round moment over a game's screen: what happened, in the game's own words, at the
	// foot of the strip grown to the whole screen, clear of whom the camera moved in on, or as a card
	// where the strip doesn't grow. A tap anywhere on it skips it, as A, Enter, B and Escape do, and
	// screen readers hear the words as they show.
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
	<div class="words" role="status">
		{#if moment}
			<p class="title">{moment.title}</p>
			<p class="detail">{moment.detail}</p>
		{/if}
	</div>
</div>

<style>
	/* Over the whole screen, the strip grown included, and as nothing while no moment plays. */
	.moment {
		position: fixed;
		z-index: 3;
		inset: 0;
		pointer-events: none;
	}

	/* The whole screen takes a tap, a click, or a press of its own once the keyboard or a controller
	   reaches it: "Skip" says so at its foot. */
	.skip {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		padding: 0 16px calc(16px + env(safe-area-inset-bottom));
		border: 0;
		background: linear-gradient(to bottom, transparent 55%, rgb(29 20 64 / 85%));
		color: #fff;
		font: inherit;
		cursor: pointer;
		pointer-events: auto;
		/* No double-tap zoom, so a tap skips at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.card .skip {
		background: rgb(29 20 64 / 70%);
	}

	.skip:focus {
		outline: 3px solid #0b62d6;
		outline-offset: -6px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .skip:focus:not(:focus-visible) {
		outline: none;
	}

	.hint {
		padding: 6px 14px;
		border-radius: 999px;
		background: rgb(255 255 255 / 16%);
		font-size: 0.875rem;
		font-weight: 600;
	}

	/* The words, over the lower third the camera leaves clear, above "Skip". Taps go through them to
	   the screen under them. They're sized by the screen's height as well as its width, so that on a
	   phone turned sideways, with "Skip" under them, they still take no more than its lower third:
	   sized by the width alone, they'd rise over whom the camera moved in on. */
	.words {
		position: absolute;
		right: calc(16px + env(safe-area-inset-right));
		bottom: calc(clamp(52px, 10vh, 72px) + env(safe-area-inset-bottom));
		left: calc(16px + env(safe-area-inset-left));
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		color: #fff;
		text-align: center;
		text-shadow: 0 2px 8px rgb(0 0 0 / 55%);
	}

	p {
		max-width: 640px;
		margin: 0;
		overflow-wrap: anywhere;
	}

	.title {
		font-size: clamp(1.25rem, min(6vw, 6vh), 2.5rem);
		font-weight: 800;
		line-height: 1.15;
	}

	.detail {
		font-size: clamp(1.0625rem, min(3.5vw, 4vh), 1.375rem);
		font-weight: 700;
	}

	/* Once the strip has mostly grown, the words rise into place. */
	.moment:not(.card) p {
		animation: said 0.4s ease-out 0.35s both;
	}

	.moment:not(.card) .detail {
		animation-delay: 0.5s;
	}

	@keyframes said {
		from {
			opacity: 0;
			transform: translateY(12px);
		}
	}

	/* As a card: in the middle of the screen, in the round's result's colors, and still. */
	.card .words {
		top: 50%;
		bottom: auto;
		left: 50%;
		right: auto;
		box-sizing: border-box;
		width: min(420px, calc(100% - 32px));
		padding: 20px 24px;
		border-radius: 18px;
		background: #fff6dc;
		color: #1d1440;
		text-shadow: none;
		transform: translate(-50%, -50%);
	}

	.card .title {
		font-size: 1.5rem;
	}

	.card .detail {
		font-size: 1.125rem;
	}

	@media (prefers-reduced-motion: reduce) {
		.moment p {
			animation: none;
		}
	}
</style>
