<script lang="ts">
	// The address of a link to a new tab that a controller's A pressed, where the browser wouldn't
	// open it from the controller: a dialog over the whole screen that says to open it in the
	// browser, with the address whole, "Copy" where the platform copies, and "Close". It opens with
	// the focus on its first button, and gives the focus back to what had it, the link. "Close", a
	// tap outside, Escape and B close it.
	import { Button, Dialog, type I18n } from '@partydita/ui';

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

	// Its first button takes the focus, before the dialog would take it on itself.
	const focusFirst = (first: HTMLElement) => {
		first.querySelector('button')?.focus();
	};
</script>

<Dialog
	title={i18n.t('blockedLink.title')}
	describedby="{id}-body"
	close={i18n.t('blockedLink.close')}
	{onClose}
>
	<p id="{id}-body">{i18n.t('blockedLink.body')}</p>
	<div class="where">
		<p class="address">{address}</p>
		<!-- There from the start, so that screen readers hear how each copy went. -->
		<p class="note" role="status">
			{#if copied !== undefined}
				{i18n.t(copied ? 'blockedLink.copied' : 'blockedLink.copyFailed')}
			{/if}
		</p>
	</div>
	{#snippet actions()}
		<span class="first" {@attach focusFirst}>
			{#if copy}
				<Button onclick={() => void copyAddress(copy)}>{i18n.t('blockedLink.copy')}</Button>
			{:else}
				<Button variant="secondary" onclick={onClose}>{i18n.t('blockedLink.close')}</Button>
			{/if}
		</span>
		{#if copy}
			<Button variant="secondary" onclick={onClose}>{i18n.t('blockedLink.close')}</Button>
		{/if}
	{/snippet}
</Dialog>

<style>
	p {
		margin: 0;
	}

	/* Whole, broken anywhere on a narrow screen, and picked whole by a tap or a click, to copy by
	   hand. */
	.address {
		padding: var(--ui-space-3);
		border-radius: var(--ui-radius-field);
		background: var(--ui-sunken);
		font-family: ui-monospace, Menlo, Consolas, monospace;
		overflow-wrap: anywhere;
		-webkit-user-select: all;
		user-select: all;
	}

	/* The address, and under it, how a copy went. */
	.where {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
	}

	.note {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}
</style>
