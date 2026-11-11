<script lang="ts">
	// The error where the platform couldn't get ready, as a Discord Activity whose handshake never
	// came, over everything else, the maintenance screen too: that something went wrong, what to do,
	// and the platform's button that does it, which works whether the platform got ready or not. It
	// opens with the focus on that button, for Enter, Space and a gamepad's A, and never goes, since
	// nothing under it can go on.
	import type { LifecycleFailure } from '@partydita/core';
	import { Button, type I18n } from '@partydita/ui';
	import type { Attachment } from 'svelte/attachments';

	let {
		i18n,
		failure,
		onLeave,
	}: {
		i18n: I18n;
		/** The platform's way out, and its words. */
		failure: LifecycleFailure;
		/** Takes the platform's way out. */
		onLeave: () => void;
	} = $props();

	const id = $props.id();

	const takeFocus: Attachment<HTMLElement> = (screen) => {
		screen.querySelector('button')?.focus();
	};
</script>

<div
	class="failed"
	role="alertdialog"
	aria-modal="true"
	aria-labelledby="{id}-title"
	aria-describedby="{id}-hint"
	{@attach takeFocus}
>
	<div class="card">
		<h2 id="{id}-title">{i18n.t('platformFailed.title')}</h2>
		<p id="{id}-hint">{i18n.t(failure.hint)}</p>
		<Button big onclick={onLeave}>{i18n.t(failure.label)}</Button>
	</div>
</div>

<style>
	/* The whole screen, over the maintenance screen too, in the plaza's ink whatever the theme. */
	.failed {
		position: fixed;
		z-index: 8;
		inset: 0;
		box-sizing: border-box;
		display: grid;
		place-items: center;
		overflow-y: auto;
		padding: 24px 16px;
		background: rgb(29 20 64 / 94%);
		color: #fff;
		text-align: center;
		animation: fade 0.2s ease-out;
	}

	@keyframes fade {
		from {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.failed {
			animation: none;
		}
	}

	.card {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16px;
		width: min(400px, 100%);
	}

	h2 {
		margin: 0;
		font-size: 1.75rem;
	}

	p {
		margin: 0 0 8px;
	}
</style>
