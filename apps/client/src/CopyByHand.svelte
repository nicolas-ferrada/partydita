<script lang="ts">
	// A link to copy by hand, where it couldn't be copied for the player: a small dialog over the
	// screen, "Copy this link", with the link in a field that opens focused and selected, and
	// "Close". It gives the focus back to what had it as it closes. "Close", a tap outside, Escape
	// and B close it, and only it.
	import { Button, type I18n } from '@partydita/ui';
	import { tick } from 'svelte';

	let {
		i18n,
		link,
		claimBack,
		onClose,
	}: {
		i18n: I18n;
		/** The link to copy. */
		link: string;
		/** Takes Back (Escape, B) from what's under it while it shows, until the function it returns. */
		claimBack: (onBack: () => void) => () => void;
		onClose: () => void;
	} = $props();

	const id = $props.id();

	const open = (dialog: HTMLElement) => {
		const before = document.activeElement;
		const field = dialog.querySelector('textarea');
		field?.focus();
		// Some browsers, as Safari on iOS, don't select a field's text with select() alone.
		field?.select();
		field?.setSelectionRange(0, field.value.length);
		const release = claimBack(onClose);
		return () => {
			release();
			// Once what's under it is no longer inert, which it is while this shows.
			void tick().then(() => {
				if (before instanceof HTMLElement && before.isConnected) before.focus();
			});
		};
	};
</script>

<div class="layer">
	<!-- Outside the dialog, a tap closes it. The keyboard and a gamepad close it with Escape and B, so
	     this takes no focus. -->
	<button
		type="button"
		class="outside"
		tabindex="-1"
		aria-label={i18n.t('copy.close')}
		onclick={onClose}
	></button>
	<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="{id}-title" {@attach open}>
		<p id="{id}-title">{i18n.t('copy.title')}</p>
		<!-- Read-only, so that a phone opens no keyboard for it, and its text can still be selected
		     and copied. -->
		<textarea readonly rows="3" spellcheck="false" aria-labelledby="{id}-title" value={link}
		></textarea>
		<Button quiet onclick={onClose}>{i18n.t('copy.close')}</Button>
	</div>
</div>

<style>
	/* Over the camera's sheet, which comes before it at the same level, and under the maintenance
	   screen. The dialog sits in the middle of the screen. */
	.layer {
		position: fixed;
		z-index: 6;
		inset: 0;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 16px;
	}

	.outside {
		position: absolute;
		inset: 0;
		padding: 0;
		border: 0;
		background: rgb(0 0 0 / 40%);
		cursor: default;
		-webkit-tap-highlight-color: transparent;
	}

	.dialog {
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 16px;
		width: 100%;
		max-width: 360px;
		max-height: 100%;
		overflow-y: auto;
		padding: 16px;
		border-radius: 16px;
		background: rgb(48 36 98);
		color: #fff;
		box-shadow: 0 8px 24px rgb(0 0 0 / 50%);
	}

	p {
		margin: 0;
		font-weight: 600;
	}

	/* The whole link in view, wrapped where it's long, in a type that tells its characters apart. */
	textarea {
		box-sizing: border-box;
		width: 100%;
		padding: 8px 12px;
		border: 2px solid rgb(255 255 255 / 40%);
		border-radius: 12px;
		background: rgb(29 20 64);
		color: inherit;
		font-family: ui-monospace, Menlo, Consolas, monospace;
		font-size: 0.875rem;
		word-break: break-all;
		resize: none;
	}

	textarea:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}
</style>
