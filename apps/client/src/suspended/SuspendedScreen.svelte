<script lang="ts">
	// The screen of a suspended account, instead of the room, over the plaza and its controls and
	// under the sheets and dialogs, which open over it: a veil over the whole screen and, in its
	// middle, a card with a lock in a disc, that the account is suspended, until when or for good,
	// why, that a person on the team reviewed it, and how to appeal, the address a link that writes
	// to it. Under them, what works without a room: the Daily Trivia, while the server has one today,
	// and the account screen, each a wide secondary, one under the other. Nothing on it asks for a
	// room again: the suspension doesn't change before it ends. It opens with the focus on its first
	// button, for Enter, Space and a gamepad's A, and gives it back to what had it once it goes, as a
	// dialog does. Escape and B leave it there: it's where the player stands, not a notice to put
	// away.
	import type { Ban } from '@partydita/protocol';
	import { Button, Icon, type I18n } from '@partydita/ui';
	import { tick } from 'svelte';
	import { followLink, type OpenLink } from '../communityLinks';
	import { suspendedTexts } from './suspendedTexts';

	let {
		i18n,
		ban,
		open,
		onDaily,
		onAccount,
	}: {
		i18n: I18n;
		ban: Ban;
		/** Opens the address through the platform, where a plain link can't. */
		open: OpenLink | undefined;
		/** Opens the Daily Trivia: none while the server has none today. */
		onDaily: (() => void) | undefined;
		/** Opens the account screen. */
		onAccount: () => void;
	} = $props();

	const id = $props.id();
	const texts = $derived(suspendedTexts(i18n, ban, Date.now()));

	const focusFirst = (screen: HTMLElement) => {
		const before = document.activeElement;
		screen.querySelector('button')?.focus();
		return () => {
			// Once the screen behind is no longer inert, which it is while this shows.
			void tick().then(() => {
				if (before instanceof HTMLElement && before.isConnected) before.focus();
			});
		};
	};
</script>

<div
	class="suspended"
	role="alertdialog"
	aria-modal="true"
	aria-labelledby="{id}-title"
	aria-describedby="{id}-body"
	{@attach focusFirst}
>
	<div class="card">
		<span class="mark"><Icon name="lock" /></span>
		<h2 id="{id}-title">{i18n.t('suspended.title')}</h2>
		<div id="{id}-body" class="body">
			<p class="until">{texts.until}</p>
			<p>{texts.why}</p>
			<p>{i18n.t('suspended.reviewed')}</p>
		</div>
		<p class="appeal">
			{#each texts.appeal as part, index (index)}{#if 'address' in part}<a
						href="mailto:{part.address}"
						onclick={(event) => followLink(event, `mailto:${part.address}`, open)}
						>{part.address}</a
					>{:else}{part.text}{/if}{/each}
		</p>
		<div class="ways">
			{#if onDaily}
				<Button wide variant="secondary" icon="calendar" onclick={onDaily}>
					{i18n.t('daily.title')}
				</Button>
			{/if}
			<Button wide variant="secondary" icon="edit" onclick={onAccount}>
				{i18n.t('account.title')}
			</Button>
		</div>
	</div>
</div>

<style>
	/* The whole screen, over the plaza, its controls and its notices, and under the sheets and
	   dialogs, behind a veil, as a dialog's, and scrolling where it's too short for what it says. */
	.suspended {
		position: fixed;
		z-index: 4;
		inset: 0;
		box-sizing: border-box;
		display: grid;
		place-items: center;
		overflow-y: auto;
		padding: calc(var(--ui-space-6) + env(safe-area-inset-top))
			calc(var(--ui-size-dialog-side) + env(safe-area-inset-right))
			calc(var(--ui-space-6) + env(safe-area-inset-bottom))
			calc(var(--ui-size-dialog-side) + env(safe-area-inset-left));
		background: var(--ui-veil);
		animation: fade 0.2s ease-out;
	}

	@keyframes fade {
		from {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.suspended {
			animation: none;
		}
	}

	/* As a dialog: on the sheet's tone, its corners a dialog's, lifted, as wide as a dialog on a
	   computer at most, everything in its middle. */
	.card {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--ui-space-3);
		width: min(var(--ui-size-dialog-width), 100%);
		padding: var(--ui-space-6);
		border-radius: var(--ui-radius-dialog);
		background: var(--ui-sheet);
		color: var(--ui-text);
		box-shadow: var(--ui-lift-3);
		text-align: center;
	}

	/* Its icon in a disc of the surface's tone. */
	.mark {
		display: grid;
		flex: none;
		place-items: center;
		width: var(--ui-size-mark);
		height: var(--ui-size-mark);
		border-radius: 50%;
		background: var(--ui-surface);
		color: var(--ui-text);
	}

	.mark :global(svg) {
		width: var(--ui-size-icon-large);
		height: var(--ui-size-icon-large);
	}

	h2 {
		margin: 0;
		font: var(--ui-text-heading);
	}

	.body {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-1);
	}

	p {
		margin: 0;
		font: var(--ui-text-body);
	}

	/* Until when, first and in the subheading's weight: what the player looks for. */
	.until {
		font: var(--ui-text-subheading);
	}

	.appeal {
		color: var(--ui-muted);
		font: var(--ui-text-small);
		overflow-wrap: anywhere;
	}

	/* The address, in the link's tone and underlined, as a link's words are, whole on one line where
	   it fits. */
	a {
		border-radius: var(--ui-radius-button-small);
		color: var(--ui-link);
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: var(--ui-size-underline);
		-webkit-tap-highlight-color: transparent;
	}

	/* Under a mouse, which nothing depends on, the words turn to the text's color, as a link's do. */
	@media (hover: hover) {
		a:hover {
			color: var(--ui-text);
		}
	}

	a:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (ui's Button.svelte says
	   how). */
	:global(html:not([data-gamepad])) a:focus:not(:focus-visible) {
		outline: none;
	}

	/* Its buttons one under the other, as wide as the card, so that a narrow window keeps their words
	   whole. */
	.ways {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		align-self: stretch;
		margin-top: var(--ui-space-2);
	}
</style>
