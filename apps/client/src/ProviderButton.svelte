<script lang="ts">
	// A provider's sign-in button, as that provider's own rules draw it, as wide as its place.
	// Google's is the light theme of its branding guidelines, scaled from their 40 px to the app's
	// 44: its "G" on white in a grey ring, with their padding, and their text color, in Google Sans
	// Medium, always one of the texts they allow. Discord's is the flexible button of its brand
	// rules: Blurple, its white symbol as tall to the eye as Google's G, and the app's type. Neither
	// changes its text while the page leaves for the provider: its mark and text dim, and a line
	// under it says so.
	import type { WebSignInProvider } from '@partydita/protocol';
	import type { I18n } from '@partydita/ui';
	import './fonts/google-sans.css';
	import { BUTTON_MARKS } from './marks/marks';
	import { PROVIDER_BUTTON_TEXTS, PROVIDER_NAMES, type ProviderAction } from './providers';

	let {
		i18n,
		provider,
		action,
		leaving = false,
		onclick,
	}: {
		i18n: I18n;
		provider: WebSignInProvider;
		/** What a press does, which picks the button's text. */
		action: ProviderAction;
		/** Whether the page is on its way to this provider. */
		leaving?: boolean;
		onclick: () => void;
	} = $props();

	const name = $derived(i18n.t(PROVIDER_NAMES[provider]));
</script>

<div class="provider">
	<button type="button" class={[provider, { leaving }]} {onclick}>
		<!-- The text names the provider: the mark says nothing more to a screen reader. -->
		<img class="mark" src={BUTTON_MARKS[provider]} alt="" />
		<span class="text">{i18n.t(PROVIDER_BUTTON_TEXTS[provider][action], { provider: name })}</span>
	</button>
	<p class="opening" role="status">{leaving ? i18n.t('entry.opening', { provider: name }) : ''}</p>
</div>

<style>
	.provider {
		display: flex;
		flex-direction: column;
	}

	/* Google's 40 px button times 1.1: 12 px before the mark, 10 between it and the text, 12 after
	   the text, and its text 14/20. A pill, one of the shapes Google offers, as the app's buttons
	   are. */
	button {
		position: relative;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 11px;
		width: 100%;
		min-height: 44px;
		padding: 4px 13.2px;
		border: 1px solid;
		border-radius: 999px;
		font-size: 15.4px;
		line-height: 22px;
		cursor: pointer;
		/* No double-tap zoom, so a tap acts at once. */
		touch-action: manipulation;
		/* The press itself answers a tap, so the browser's square flash isn't needed. */
		-webkit-tap-highlight-color: transparent;
	}

	/* Google's light theme: white, a 1 px #747775 ring inside its edge, and #1F1F1F text. */
	button.google {
		--state: #303030;
		border-color: #747775;
		background: #fff;
		color: #1f1f1f;
		font-family:
			'Google Sans',
			Roboto,
			system-ui,
			-apple-system,
			'Segoe UI',
			sans-serif;
		font-weight: 500;
	}

	.google .mark {
		width: 22px;
		height: 22px;
	}

	/* Discord's Blurple, white words in the app's own type, as heavy as its buttons'. */
	button.discord {
		--state: #fff;
		border-color: #5865f2;
		background: #5865f2;
		color: #fff;
		font-family: inherit;
		font-weight: 600;
	}

	/* Its symbol keeps its own 1.32:1, as tall as Google's G looks beside it. */
	.discord .mark {
		width: 24.5px;
		height: 18.6px;
	}

	.mark {
		flex: none;
		object-fit: contain;
	}

	.text {
		min-width: 0;
		text-align: center;
	}

	/* Google's own states, over the whole button: a shadow and a layer of its ink at 8% under the
	   pointer, and at 12% while pressed. */
	button::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		background: var(--state);
		opacity: 0;
		pointer-events: none;
	}

	@media (hover: hover) {
		button:hover {
			box-shadow:
				0 1px 2px 0 rgb(60 64 67 / 30%),
				0 1px 3px 1px rgb(60 64 67 / 15%);
		}

		button:hover::after {
			opacity: 0.08;
		}
	}

	button:active {
		transform: scale(0.97);
	}

	button:active::after {
		opacity: 0.12;
	}

	/* On its way: the mark and the text at 38%, as Google dims its own, the white staying white. */
	.leaving .mark,
	.leaving .text {
		opacity: 0.38;
	}

	/* The app's own ring, as on every control: the providers' rules leave the focus to the app. */
	button:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) button:focus:not(:focus-visible) {
		outline: none;
	}

	.opening {
		margin: 0;
		font-size: 0.875rem;
		text-align: center;
	}

	.opening:not(:empty) {
		padding-top: 6px;
	}
</style>
