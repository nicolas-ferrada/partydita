<script lang="ts">
	// The camera's sheet, under the bar's end: "Drag to OBS", in pink, as wide as the sheet, and one
	// line of help. The control is a real link to the player's stream page, which the player drags
	// onto an OBS scene to make its browser source, and which a press (a tap, a click, Enter, Space,
	// a controller's A) copies instead of opening; the line then says it's copied. Its key is asked
	// for as the sheet opens: meanwhile the control waits, dimmed but in reach, and a failure says
	// why in its place, with "Try again". Where the platform can't copy, or the copy fails, a small
	// dialog over it shows the link to copy by hand. It opens with the focus on the control, and gives
	// it back to what had it. "Close", a tap outside, Escape and B close it, the dialog first. Kept
	// behind the maintenance screen, it takes no focus, and once the screen goes, the control does.
	import type { Platform } from '@partydita/core';
	import { Button, FailureNote, inertWhile, type I18n } from '@partydita/ui';
	import { onDestroy, tick, untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import CopyByHand from './CopyByHand.svelte';
	import { copyLink } from './copyLink';
	import type { ObsKey } from './obsKey';
	import type { ObsLinker } from './obsLinks';

	let {
		i18n,
		clipboard,
		keyOf,
		linkTo,
		claimBack,
		covered = false,
		onClose,
	}: {
		i18n: I18n;
		/** The platform's clipboard, which a press copies the link to. */
		clipboard: Platform['clipboard'];
		/** Asks for the key of the player's OBS link, as the sheet opens. */
		keyOf: () => ObsKey;
		/** Builds the link to the player's stream page from its key. */
		linkTo: ObsLinker;
		/** Takes Back (Escape, B) from the sheet while the dialog shows, until the function it returns. */
		claimBack: (onBack: () => void) => () => void;
		/** Whether the maintenance screen covers it, which then has the focus. */
		covered?: boolean;
		onClose: () => void;
	} = $props();

	const id = $props.id();
	// Asked for once, for as long as the sheet shows.
	const obsKey = untrack(() => keyOf());
	const place = fromStore(obsKey);
	onDestroy(() => obsKey.stop());
	// In the language on screen, which the stream page speaks.
	const link = $derived(
		place.current.kind === 'ready' ? linkTo(place.current.key, i18n.locale) : undefined,
	);
	let copied = $state(false);
	// The link the dialog shows to copy by hand, while it shows.
	let byHand = $state<string>();

	// A press copies the link rather than opening it. While it loads, a press does nothing.
	const press = (event: Event): void => {
		event.preventDefault();
		if (link === undefined) return;
		const pressed = link;
		// Straight from the press: the browser copies only while it still counts.
		void copyLink(clipboard, pressed).then((outcome) => {
			if (outcome === 'copied') copied = true;
			else byHand = pressed;
		});
	};

	// Enter presses a link, as it does a button. Space presses a button, and would scroll the page
	// from a link instead.
	const onkeydown = (event: KeyboardEvent): void => {
		if (event.key !== ' ') return;
		event.preventDefault();
		if (!event.repeat) press(event);
	};

	// What had the focus as the sheet opened, to give it back as it closes.
	const before = document.activeElement;

	const open = () => () => {
		// Once the screen behind is no longer inert, which it is while the sheet shows.
		void tick().then(() => {
			if (before instanceof HTMLElement && before.isConnected) before.focus();
		});
	};

	// The control's place takes the focus as it comes, where nothing in the sheet has it: as the sheet
	// opens, and as the link and why it failed replace each other, which takes the focus the one
	// going had. "Try again", where there's one, or else "Close". Not under the maintenance screen,
	// which has it: reading `covered` runs this again as the screen goes.
	const takeFocus = (part: HTMLElement) => {
		if (covered) return;
		void tick().then(() => {
			const sheet = part.closest<HTMLElement>('.panel');
			const focused = document.activeElement;
			if (!part.isConnected || sheet === null || sheet.inert) return;
			if (focused !== null && focused !== document.body && sheet.contains(focused)) return;
			const control = part.matches('a') ? part : part.querySelector<HTMLElement>('button');
			(control ?? sheet.querySelector<HTMLElement>('.close button'))?.focus();
		});
	};
</script>

<!-- Outside the sheet, a tap closes it. The keyboard and a gamepad close it with Escape and B, so
     this takes no focus. -->
<button
	type="button"
	class="outside"
	tabindex="-1"
	aria-label={i18n.t('obs.close')}
	onclick={onClose}
></button>

<div
	class="panel"
	role="dialog"
	aria-modal="true"
	aria-label={i18n.t('obs.open')}
	aria-busy={place.current.kind === 'loading'}
	{@attach inertWhile(byHand !== undefined)}
	{@attach open}
>
	{#if place.current.kind === 'failed'}
		<div class="failed" {@attach takeFocus}>
			<FailureNote {i18n} note={place.current.note} onRetry={() => obsKey.retry()} />
		</div>
	{:else}
		<!-- A link while it has its address, and in reach meanwhile, so that the focus waits on it.
		     The browser drags a link's address by itself, as OBS takes it. -->
		<a
			class={{ drag: true, waiting: link === undefined }}
			href={link}
			tabindex="0"
			aria-disabled={link === undefined}
			aria-describedby="{id}-line"
			onclick={press}
			{onkeydown}
			{@attach takeFocus}>{i18n.t('obs.drag')}</a
		>
	{/if}
	<p id="{id}-line" class="line" role="status">{i18n.t(copied ? 'obs.copied' : 'obs.hint')}</p>
	<span class="close">
		<Button quiet onclick={onClose}>{i18n.t('obs.close')}</Button>
	</span>
</div>

{#if byHand !== undefined}
	<CopyByHand {i18n} link={byHand} {claimBack} onClose={() => (byHand = undefined)} />
{/if}

<style>
	.outside {
		position: fixed;
		z-index: 5;
		inset: 0;
		padding: 0;
		border: 0;
		background: rgb(0 0 0 / 30%);
		cursor: default;
		-webkit-tap-highlight-color: transparent;
	}

	/* Under the bar's end, in the plaza's ink, and within a phone's narrow screen, as the graphics
	   menu. */
	.panel {
		position: fixed;
		z-index: 6;
		top: 8px;
		right: 8px;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 12px;
		width: min(320px, calc(100vw - 16px));
		max-height: calc(100% - 16px);
		overflow-y: auto;
		padding: 12px;
		border-radius: 16px;
		background: rgb(29 20 64);
		color: #fff;
		box-shadow: 0 8px 24px rgb(0 0 0 / 40%);
		animation: drop 0.2s ease-out;
	}

	@keyframes drop {
		from {
			opacity: 0;
			transform: translateY(-8px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.panel {
			animation: none;
		}
	}

	/* The production client's: 52px tall and as wide as the sheet, rounded 16px, in pink, its words
	   17px and bold, in the plaza's ink rather than white, which reads on pink. A hand that grabs
	   says it drags. */
	.drag {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 52px;
		padding: 8px 16px;
		border-radius: 16px;
		background: #ff5da2;
		color: rgb(29 20 64);
		font-size: 1.0625rem;
		font-weight: 700;
		text-align: center;
		text-decoration: none;
		cursor: grab;
		/* No double-tap zoom, so a tap copies at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.drag:active {
		cursor: grabbing;
	}

	@media (hover: hover) {
		.drag:hover:not(.waiting) {
			background: #ff76b2;
		}
	}

	.drag.waiting {
		cursor: default;
		opacity: 0.5;
	}

	.drag:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 3px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .drag:focus:not(:focus-visible) {
		outline: none;
	}

	.failed {
		min-height: 52px;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.line {
		margin: 0;
		font-size: 0.8125rem;
		text-align: center;
		opacity: 0.8;
	}

	.close {
		display: flex;
		flex-direction: column;
	}
</style>
