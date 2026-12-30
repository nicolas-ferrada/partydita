<script lang="ts">
	// What the host's screen is for: the one everyone looks at, or the one in their hand that moves the
	// event on. One laptop alone may be the big screen, which can move on by itself too.
	import { Button } from '@partydita/ui';
	import type { HostScreen } from './address';
	import Backdrop from './Backdrop.svelte';
	import ScreenPicture from './ScreenPicture.svelte';
	import type { EventTranslate } from './texts';

	let {
		t,
		title,
		onChoose,
		onGuest,
	}: {
		t: EventTranslate;
		title: string;
		onChoose: (screen: HostScreen) => void;
		/** This phone plays as a guest instead, and forgets the host's key. */
		onGuest: () => void;
	} = $props();
</script>

<Backdrop />
<main>
	<p class="event">{title}</p>
	<h1>{t('hostTitle')}</h1>
	{#each [{ id: 'big', how: 'bigHow' }, { id: 'control', how: 'controlHow' }] as const as { id, how } (id)}
		<button type="button" onclick={() => onChoose(id)}>
			<ScreenPicture screen={id} />
			<span class="words"><strong>{t(id)}</strong> <span>{t(how)}</span></span>
		</button>
	{/each}
	<Button variant="link" onclick={onGuest}>{t('asGuest')}</Button>
</main>

<style>
	main {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-4);
		max-width: 480px;
		min-height: calc(100vh / var(--ui-scale));
		margin: 0 auto;
		padding: calc(72px + env(safe-area-inset-top)) var(--ui-space-5) var(--ui-space-6);
		text-align: center;
	}

	.event {
		font: var(--ui-text-display);
		font-kerning: none;
		overflow-wrap: anywhere;
		text-shadow: 0 0.08em 0 rgb(var(--ui-prop-ink-rgb) / 75%);
		text-wrap: balance;
	}

	h1 {
		margin: var(--ui-space-2) 0;
		font: var(--ui-text-heading);
	}

	button {
		display: flex;
		align-items: center;
		gap: var(--ui-space-4);
		width: 100%;
		padding: var(--ui-space-4) var(--ui-space-5) 21px var(--ui-space-4);
		border: 0;
		border-radius: 24px;
		background: var(--ui-surface);
		box-shadow: inset 0 -5px 0 rgb(var(--ui-prop-ink-rgb) / 35%);
		color: var(--ui-text);
		font: var(--ui-text-body);
		text-align: start;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.words {
		flex: 1;
	}

	.words strong {
		display: block;
		margin-bottom: 2px;
		font: var(--ui-text-heading);
	}

	button:active {
		transform: scale(0.98);
	}

	@media (hover: hover) {
		button:hover {
			background: var(--ui-raised);
		}
	}

	button:focus-visible,
	:global(html[data-gamepad]) button:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}
</style>
