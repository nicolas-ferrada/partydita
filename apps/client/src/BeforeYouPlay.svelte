<script lang="ts">
	// "Before you play", where a sign-in or a session waits for the player to accept the terms: a
	// sheet over the plaza, under the screen's bar, which stays until they answer, with the terms'
	// icon, the consent's line, which names "Accept and continue", that button, which runs the
	// caller's own call, and "Not now", the caller's way out. For a player who accepted earlier terms, its caller makes it "We updated the
	// terms", with a line on what changed. A failure shows under the buttons, or as the maintenance
	// screen. It takes the focus itself, not on "Accept and continue", so that a press meant for
	// something else never accepts the terms: a finger, a mouse, Tab or a controller's d-pad reaches
	// each control. On a computer, the same sheet is a title screen's card at the screen's left, as
	// the entry's, the brand's logo atop it.
	import { Button, FailureNote, Sheet, type I18n } from '@partydita/ui';
	import type { Acceptance } from './acceptance';
	import Consent from './Consent.svelte';
	import Logo from './logo/Logo.svelte';
	import type { Step } from './maintenance';
	import type { OpenPage } from './siteLinks';

	let {
		i18n,
		top,
		openPage,
		changed = false,
		onAccept,
		onNotNow,
		onMaintenance,
	}: {
		i18n: I18n;
		/** How much of its top, in pixels, the screen's bar and notices cover. */
		top: number;
		/** Opens the terms outside the app, where a plain link can't. */
		openPage: OpenPage | undefined;
		/** Whether the player accepted earlier terms, which changed since: "We updated the terms". */
		changed?: boolean;
		/** "Accept and continue": the caller's call that records the acceptance, and what it came to. */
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
</script>

{#snippet logo()}
	<div class="brand">
		<Logo {i18n} title />
	</div>
{/snippet}

<Sheet
	title={i18n.t(changed ? 'beforeYouPlay.updatedTitle' : 'beforeYouPlay.title')}
	icon="terms"
	{top}
	{busy}
	titleCard
	lead={logo}
>
	{#if changed}
		<p>{i18n.t('beforeYouPlay.changed')}</p>
	{/if}
	<Consent {i18n} id="{id}-accepting" action={i18n.t('beforeYouPlay.accept')} {openPage} />
	<div class="choices">
		<Button wide {busy} describedby="{id}-accepting" onclick={() => void accept()}>
			{i18n.t(busy ? 'beforeYouPlay.accepting' : 'beforeYouPlay.accept')}
		</Button>
		<Button variant="secondary" wide onclick={notNow}>{i18n.t('beforeYouPlay.notNow')}</Button>
	</div>
	{#if failure?.kind === 'note'}
		<FailureNote {i18n} note={failure} onRetry={() => void accept()} />
	{:else if failure?.kind === 'outdated'}
		<p class="outdated" role="alert">{i18n.t('beforeYouPlay.outdated')}</p>
	{/if}
</Sheet>

<style>
	p {
		margin: 0;
		font: var(--ui-text-body);
	}

	/* The brand's logo over the title, atop the title card on a computer alone. */
	.brand {
		display: none;
	}

	:global([data-layout='computer']) .brand {
		display: flex;
		flex: none;
	}

	.choices {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
	}

	.outdated {
		color: var(--ui-danger-words);
		font: var(--ui-text-label);
		text-align: center;
	}
</style>
