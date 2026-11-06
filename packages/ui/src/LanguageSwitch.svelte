<script lang="ts">
	// The language switch: a toggle button per locale, each named in its own language so that a
	// player finds theirs whatever the current one is.
	import { LOCALES, localeName } from '@partydita/core';
	import type { I18n } from './i18n.svelte';

	let { i18n }: { i18n: I18n } = $props();
</script>

<div class="switch" role="group" aria-label={i18n.t('language.label')}>
	{#each LOCALES as locale (locale)}
		<button
			type="button"
			lang={locale}
			aria-pressed={i18n.locale === locale}
			onclick={() => i18n.setLocale(locale)}
		>
			{localeName(locale)}
		</button>
	{/each}
</div>

<style>
	.switch {
		display: inline-flex;
		gap: 4px;
		padding: 4px;
		border: 2px solid currentColor;
		border-radius: 999px;
	}

	button {
		/* A finger-sized target. */
		min-width: 44px;
		min-height: 44px;
		padding: 0 20px;
		border: 0;
		border-radius: 999px;
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
		/* No double-tap zoom, so a tap switches at once. */
		touch-action: manipulation;
		/* The pressed state already answers a tap, so the browser's square flash isn't needed. */
		-webkit-tap-highlight-color: transparent;
	}

	/* On a phone, the bar it sits in needs the room: the buttons stay finger-sized. */
	@media (max-width: 480px) {
		button {
			padding: 0 12px;
		}
	}

	button[aria-pressed='true'] {
		background: #5b3cc4;
		color: #fff;
	}

	@media (hover: hover) {
		button[aria-pressed='false']:hover {
			background: rgb(127 127 127 / 20%);
		}
	}

	button:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 3px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do. Browsers don't count a
	   gamepad, so the page carries data-gamepad while one is in use. Safari before 15.4 has no
	   :focus-visible and skips this rule, so it keeps the ring on every focus. */
	:global(html:not([data-gamepad])) button:focus:not(:focus-visible) {
		outline: none;
	}
</style>
