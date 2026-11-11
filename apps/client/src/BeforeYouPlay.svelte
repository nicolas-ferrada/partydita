<script lang="ts">
	// "Before you play", where a sign-in or a session waits for the player to accept the terms, over
	// the plaza and under the screen's bar: the consent, "Accept", which runs the caller's own call,
	// and "Not now", the caller's way out. A failure shows under the buttons, or as the maintenance
	// screen. It opens with the focus on itself, not on "Accept", so that a press meant for
	// something else never accepts the terms: a finger, a mouse, Tab or a controller's d-pad reaches
	// each control.
	import { Button, FailureNote, type I18n } from '@partydita/ui';
	import type { Acceptance } from './acceptance';
	import Consent from './Consent.svelte';
	import type { Step } from './maintenance';
	import type { OpenPage } from './siteLinks';

	let {
		i18n,
		top,
		openPage,
		onAccept,
		onNotNow,
		onMaintenance,
	}: {
		i18n: I18n;
		/** How much of its top, in pixels, the screen's bar and notices cover. */
		top: number;
		/** Opens the terms outside the app, where a plain link can't. */
		openPage: OpenPage | undefined;
		/** "Accept": the caller's call that records the acceptance, and what it came to. */
		onAccept: () => Promise<Acceptance>;
		/** "Not now": the caller's way out, which never leaves the player with nothing to do. */
		onNotNow: () => void;
		/** A press met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
	} = $props();

	const id = $props.id();
	let busy = $state(false);
	let failure = $state.raw<Extract<Acceptance, { kind: 'note' | 'outdated' }>>();

	const accept = async (): Promise<void> => {
		if (busy) return;
		busy = true;
		failure = undefined;
		const accepted = await onAccept();
		busy = false;
		if (accepted.kind === 'maintenance') onMaintenance(accept);
		else if (accepted.kind === 'note' || accepted.kind === 'outdated') failure = accepted;
		// Accepted, the sign-in ran out and starts again, or the account no longer exists and the
		// session is forgotten: the caller moves on from here.
	};

	const notNow = () => {
		// While accepting, the answer decides.
		if (!busy) onNotNow();
	};

	const focusOnShow = (screen: HTMLElement) => {
		screen.focus({ preventScroll: true });
	};
</script>

<section
	class="before"
	style:padding-top="{top}px"
	style:scroll-padding-top="{top}px"
	tabindex="-1"
	aria-labelledby="{id}-title"
	{@attach focusOnShow}
>
	<div class="card" aria-busy={busy}>
		<h2 id="{id}-title">{i18n.t('beforeYouPlay.title')}</h2>
		<Consent {i18n} id="{id}-accepting" {openPage} />
		<div class="choices">
			<Button big describedby="{id}-accepting" onclick={() => void accept()}>
				{i18n.t(busy ? 'beforeYouPlay.accepting' : 'beforeYouPlay.accept')}
			</Button>
			<Button quiet onclick={notNow}>{i18n.t('beforeYouPlay.notNow')}</Button>
		</div>
		{#if failure?.kind === 'note'}
			<FailureNote {i18n} note={failure} onRetry={() => void accept()} />
		{:else if failure?.kind === 'outdated'}
			<p class="outdated" role="alert">{i18n.t('beforeYouPlay.outdated')}</p>
		{/if}
	</div>
</section>

<style>
	/* Over the plaza, 3D or 2D, in its ink, which lets it show through; under the screen's bar and
	   its notices. The card sits in the middle where it fits, and scrolls from the top where it
	   doesn't. */
	.before {
		position: fixed;
		z-index: 1;
		inset: 0;
		box-sizing: border-box;
		display: flex;
		overflow-y: auto;
		padding-right: calc(16px + env(safe-area-inset-right));
		padding-bottom: calc(16px + env(safe-area-inset-bottom));
		padding-left: calc(16px + env(safe-area-inset-left));
		background: rgb(29 20 64 / 80%);
		color: #fff;
	}

	/* It takes the focus only so that Tab starts from it and a screen reader reads it: no ring. */
	.before:focus {
		outline: none;
	}

	.card {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 16px;
		width: min(420px, 100%);
		margin: auto;
		padding: 20px 16px;
		border-radius: 24px;
		background: rgb(29 20 64);
		box-shadow: 0 8px 24px rgb(0 0 0 / 40%);
	}

	h2 {
		margin: 0;
		font-size: 1.5rem;
		line-height: 1.2;
	}

	.choices {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
	}

	.outdated {
		margin: 0;
		color: #ffc2c2;
		font-weight: 600;
		text-align: center;
	}
</style>
