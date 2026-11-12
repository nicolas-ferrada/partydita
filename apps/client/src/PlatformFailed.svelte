<script lang="ts">
	// The error where the platform couldn't get ready, as a Discord Activity whose handshake never
	// came, over everything else, the maintenance screen too, on the sky: the brand's logo, that it
	// couldn't connect to the platform, that something went wrong, what to do, and the platform's
	// button that does it, as wide as its words, which works whether the platform got ready or not. It
	// opens with the focus on that button, for Enter, Space and a gamepad's A, and never goes, since
	// nothing under it can go on.
	import type { LifecycleFailure } from '@partydita/core';
	import { Button, Icon, type I18n } from '@partydita/ui';
	import type { Attachment } from 'svelte/attachments';
	import Logo from './logo/Logo.svelte';

	let {
		i18n,
		platform,
		failure,
		onLeave,
	}: {
		i18n: I18n;
		/** The platform's name, in the language on screen, as "Discord". */
		platform: string;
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
	<div class="column">
		<Logo {i18n} />
		<span class="mark"><Icon name="message" /></span>
		<p class="cause">{i18n.t('status.error', { platform })}</p>
		<h2 id="{id}-title">{i18n.t('platformFailed.title')}</h2>
		<p class="hint" id="{id}-hint">{i18n.t(failure.hint)}</p>
		<Button onclick={onLeave}>{i18n.t(failure.label)}</Button>
	</div>
</div>

<style>
	/* The whole screen, over the maintenance screen too, on the sky, everything in its middle, and
	   scrolling where it's too short for what it says. */
	.failed {
		position: fixed;
		z-index: 8;
		inset: 0;
		box-sizing: border-box;
		display: grid;
		place-items: center;
		overflow-y: auto;
		padding: calc(var(--ui-space-6) + env(safe-area-inset-top))
			calc(var(--ui-space-6) + env(safe-area-inset-right))
			calc(var(--ui-space-6) + env(safe-area-inset-bottom))
			calc(var(--ui-space-6) + env(safe-area-inset-left));
		background: var(--ui-sky);
		color: var(--ui-text);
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

	/* As wide as a dialog at most, its words' lines with it. */
	.column {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--ui-space-3);
		width: min(var(--ui-size-dialog-width), 100%);
	}

	/* Its icon in a disc of the surface's tone. */
	.mark {
		display: grid;
		flex: none;
		place-items: center;
		width: var(--ui-size-mark);
		height: var(--ui-size-mark);
		margin-top: var(--ui-space-4);
		border-radius: 50%;
		background: var(--ui-surface);
		color: var(--ui-text);
	}

	.mark :global(svg) {
		width: var(--ui-size-icon-large);
		height: var(--ui-size-icon-large);
	}

	p,
	h2 {
		margin: 0;
	}

	/* What couldn't connect, on a chip's pill, which goes on to a second line rather than past the
	   screen's side. */
	.cause {
		box-sizing: border-box;
		max-width: 100%;
		min-height: var(--ui-size-chip);
		padding: var(--ui-space-1) var(--ui-space-3);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-raised);
		font: var(--ui-text-chip);
		line-height: calc(var(--ui-size-chip) - 2 * var(--ui-space-1));
	}

	h2 {
		font: var(--ui-text-title);
	}

	.hint {
		margin-bottom: var(--ui-space-3);
		font: var(--ui-text-body);
	}
</style>
