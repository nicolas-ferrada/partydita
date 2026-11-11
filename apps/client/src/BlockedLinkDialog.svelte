<script lang="ts">
	// The address of a link to a new tab that a controller's A pressed, where the browser wouldn't
	// open it from the controller: a small dialog over the screen that says to open it in the
	// browser, with the address whole, "Copy" where the platform copies, and "Close". It opens with
	// the focus on its first button, and gives the focus back to what had it, the link. "Close", a tap
	// outside, Escape and B close it.
	import { Button, type I18n } from '@partydita/ui';
	import { tick } from 'svelte';

	let {
		i18n,
		address,
		copy,
		onClose,
	}: {
		i18n: I18n;
		/** Where the link leads. */
		address: string;
		/** Copies a text, and settles with whether it did, where the platform copies: none otherwise. */
		copy: ((text: string) => Promise<boolean>) | undefined;
		onClose: () => void;
	} = $props();

	const id = $props.id();
	// How the last copy went, until the next press.
	let copied = $state<boolean>();

	const copyAddress = async (pressed: (text: string) => Promise<boolean>): Promise<void> => {
		copied = undefined;
		// Straight from the press, as copying asks.
		copied = await pressed(address);
	};

	const open = (dialog: HTMLElement) => {
		const before = document.activeElement;
		dialog.querySelector<HTMLElement>('.buttons button')?.focus();
		return () => {
			// Once the screen behind is no longer inert, which it is while this shows.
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
		aria-label={i18n.t('blockedLink.close')}
		onclick={onClose}
	></button>
	<div
		class="dialog"
		role="dialog"
		aria-modal="true"
		aria-labelledby="{id}-title"
		aria-describedby="{id}-body"
		{@attach open}
	>
		<h2 id="{id}-title">{i18n.t('blockedLink.title')}</h2>
		<p id="{id}-body">{i18n.t('blockedLink.body')}</p>
		<p class="address">{address}</p>
		<div class="buttons">
			{#if copy}
				<Button onclick={() => void copyAddress(copy)}>{i18n.t('blockedLink.copy')}</Button>
			{/if}
			<Button quiet onclick={onClose}>{i18n.t('blockedLink.close')}</Button>
		</div>
		<!-- There from the start, so that screen readers hear how each copy went. -->
		<p class="note" role="status">
			{#if copied !== undefined}
				{i18n.t(copied ? 'blockedLink.copied' : 'blockedLink.copyFailed')}
			{/if}
		</p>
	</div>
</div>

<style>
	/* Over every screen and dialog that a link can be on, and under the maintenance screen. The
	   dialog sits in the middle of the screen. */
	.layer {
		position: fixed;
		z-index: 6;
		inset: 0;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: calc(16px + env(safe-area-inset-top)) calc(16px + env(safe-area-inset-right))
			calc(16px + env(safe-area-inset-bottom)) calc(16px + env(safe-area-inset-left));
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
		gap: 12px;
		width: 100%;
		max-width: 400px;
		max-height: 100%;
		overflow-y: auto;
		padding: 16px;
		border-radius: 16px;
		background: rgb(48 36 98);
		color: #fff;
		box-shadow: 0 8px 24px rgb(0 0 0 / 50%);
	}

	h2 {
		margin: 0;
		font-size: 1.125rem;
	}

	p {
		margin: 0;
	}

	/* Whole, broken anywhere on a narrow screen, and picked whole by a tap or a click, to copy by
	   hand. */
	.address {
		padding: 10px 12px;
		border-radius: 8px;
		background: rgb(0 0 0 / 25%);
		font-family: ui-monospace, Menlo, Consolas, monospace;
		font-size: 0.9375rem;
		overflow-wrap: anywhere;
		-webkit-user-select: all;
		user-select: all;
	}

	/* On one line where they fit, and one under the other where they don't. */
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	.note {
		font-size: 0.875rem;
	}
</style>
