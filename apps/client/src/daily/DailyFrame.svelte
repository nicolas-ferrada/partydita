<script lang="ts">
	// The Daily Trivia's screen, in the frame the screen opens in, as "Your profile"'s: titled by the
	// day, "Daily Trivia #14", with "Close", a tap outside, Escape and B closing it. During a question,
	// which leaving costs, a tap outside does nothing, and "Close", Escape and B ask first, with the
	// focus on "Stay". The frame comes with the entry, so that it opens at once, its focus with it;
	// what it shows is a chunk of its own, the ask included, fetched as it first opens, and meanwhile
	// it says it's loading, or that the device couldn't connect, with "Try again", which fetches it
	// again.
	import type { Session } from '@partydita/core';
	import { FailureNote, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { Step } from '../maintenance';
	import ScreenPanel from '../ScreenPanel.svelte';
	import type { DailyShareWays } from './dailySharing';
	import type { DailyStatusStore } from './dailyStatus';
	import { dailyTitle } from './dailyTexts';
	// Their types alone: their code is a chunk of its own.
	import type DailyLeaveType from './DailyLeave.svelte';
	import type DailyScreenType from './DailyScreen.svelte';

	let {
		i18n,
		session,
		status,
		share,
		claimBack,
		onClose,
		onMaintenance,
		onTerms,
	}: {
		i18n: I18n;
		/** The signed-in player's session, which plays with it. */
		session: Pick<Session, 'send' | 'renew'>;
		/** Today's Daily Trivia, which its card shows too. */
		status: DailyStatusStore;
		/** Where the day's page is, which a shared result links to, and the platform's ways to share it. */
		share: DailyShareWays;
		/** Takes Back (Escape, B) from the screen, until the function it returns. */
		claimBack: (onBack: () => void) => () => void;
		onClose: () => void;
		/** A step met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
		/** The server asked for the current terms, which "Before you play" asks the player for. */
		onTerms: () => void;
	} = $props();

	const cardState = $derived(fromStore(status));
	const card = $derived(cardState.current);

	let Screen = $state.raw<typeof DailyScreenType>();
	let Leave = $state.raw<typeof DailyLeaveType>();
	let failed = $state(false);
	let fetching = false;
	const fetchScreen = (): void => {
		if (fetching || Screen !== undefined) return;
		fetching = true;
		failed = false;
		import('./DailyScreen.svelte').then(
			(module) => {
				fetching = false;
				Leave = module.DailyLeave;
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
	// Whether leaving now would cost a question, and whether the frame asks first: once leaving
	// costs nothing, nothing asks.
	let held = $state(false);
	let asking = $state(false);
	const ask = (): void => {
		asking = true;
	};
	const hold = (now: boolean): void => {
		held = now;
		if (!now) asking = false;
	};
	// While leaving costs a question, Back asks first.
	$effect(() => (held ? claimBack(ask) : undefined));
</script>

<ScreenPanel
	title={dailyTitle(i18n, card.kind === 'today' ? card.status.day : undefined)}
	close={i18n.t('daily.close')}
	busy={(Screen === undefined && !failed) || waiting}
	outsideCloses={!held}
	covered={asking}
	onClose={() => (held ? ask() : onClose())}
>
	{#if Screen}
		<Screen
			{i18n}
			{session}
			{status}
			{share}
			{onMaintenance}
			{onTerms}
			onWaiting={(now) => (waiting = now)}
			onHeld={hold}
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

{#if asking && Leave}
	<Leave {i18n} {claimBack} onStay={() => (asking = false)} onLeave={onClose} />
{/if}

<style>
	.waiting {
		margin: 0;
		opacity: 0.85;
		text-align: center;
	}
</style>
