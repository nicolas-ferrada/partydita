<script lang="ts">
	// The Daily Trivia's screen, in the frame the screen opens in, as "Your profile"'s: titled by the
	// day, "Daily Trivia #14", with "Close", a tap outside, Escape and B closing it. The frame comes
	// with the entry, so that it opens at once, its focus with it; what it shows is a chunk of its own,
	// fetched as it first opens, and meanwhile it says it's loading, or that the device couldn't
	// connect, with "Try again", which fetches it again.
	import type { Session } from '@partydita/core';
	import { FailureNote, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { Step } from '../maintenance';
	import ScreenPanel from '../ScreenPanel.svelte';
	import type { DailyStatusStore } from './dailyStatus';
	import { dailyTitle } from './dailyTexts';
	// Its type alone: its code is a chunk of its own.
	import type DailyScreenType from './DailyScreen.svelte';

	let {
		i18n,
		session,
		status,
		onClose,
		onMaintenance,
		onTerms,
	}: {
		i18n: I18n;
		/** The signed-in player's session, which plays with it. */
		session: Pick<Session, 'send' | 'renew'>;
		/** Today's Daily Trivia, which its card shows too. */
		status: DailyStatusStore;
		onClose: () => void;
		/** A step met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
		/** The server asked for the current terms, which "Before you play" asks the player for. */
		onTerms: () => void;
	} = $props();

	const cardState = $derived(fromStore(status));
	const card = $derived(cardState.current);

	let Screen = $state.raw<typeof DailyScreenType>();
	let failed = $state(false);
	let fetching = false;
	const fetchScreen = (): void => {
		if (fetching || Screen !== undefined) return;
		fetching = true;
		failed = false;
		import('./DailyScreen.svelte').then(
			(module) => {
				fetching = false;
				Screen = module.default;
			},
			() => {
				fetching = false;
				failed = true;
			},
		);
	};
	$effect(() => untrack(fetchScreen));
	// Whether what it shows is on its way, which the frame tells screen readers.
	let waiting = $state(false);
</script>

<ScreenPanel
	title={dailyTitle(i18n, card.kind === 'today' ? card.status.day : undefined)}
	close={i18n.t('daily.close')}
	busy={(Screen === undefined && !failed) || waiting}
	{onClose}
>
	{#if Screen}
		<Screen
			{i18n}
			{session}
			{status}
			{onMaintenance}
			{onTerms}
			onWaiting={(now) => (waiting = now)}
		/>
	{:else if failed}
		<FailureNote
			{i18n}
			note={{ kind: 'note', text: 'failure.offline', retry: true }}
			onRetry={fetchScreen}
		/>
	{:else}
		<p class="waiting" role="status">{i18n.t('daily.loading')}</p>
	{/if}
</ScreenPanel>

<style>
	.waiting {
		margin: 0;
		opacity: 0.85;
		text-align: center;
	}
</style>
