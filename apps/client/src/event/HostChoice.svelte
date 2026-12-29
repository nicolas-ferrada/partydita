<script lang="ts">
	// What the host's screen is for: the one everyone looks at, or the one in their hand that moves the
	// event on. One laptop alone may be the big screen, which can move on by itself too.
	import { Button } from '@partydita/ui';
	import type { HostScreen } from './address';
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

<main>
	<p class="event">{title}</p>
	<h1>{t('hostTitle')}</h1>
	{#each [{ id: 'big', how: 'bigHow' }, { id: 'control', how: 'controlHow' }] as const as { id, how } (id)}
		<button type="button" onclick={() => onChoose(id)}>
			<strong>{t(id)}</strong>
			<span>{t(how)}</span>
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
		padding: var(--ui-space-6);
		text-align: center;
	}

	.event {
		color: var(--ui-muted);
		overflow-wrap: anywhere;
	}

	h1 {
		margin-bottom: var(--ui-space-2);
		font: var(--ui-text-title);
	}

	button {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-1);
		width: 100%;
		padding: var(--ui-space-5);
		border: 0;
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
		color: var(--ui-text);
		font: var(--ui-text-body);
		text-align: start;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	button strong {
		font: var(--ui-text-heading);
	}

	button span {
		color: var(--ui-muted);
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
