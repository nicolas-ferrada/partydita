<script lang="ts">
	// The Daily Trivia's screen, full screen on a phone and a computer alike, on the sky: a column
	// as wide as a game's, centered, and on a computer as wide as a game's widest phase, for what it
	// shows to go in two columns; titled by the day, "Daily Trivia #14", beside a round "Close".
	// "Close", Escape and B close it, but during a question, which leaving costs: then they ask
	// first, with the focus on "Stay". It takes the focus as it opens, and gives it back to what had
	// it as it closes, as a sheet does. The frame comes with the entry, so that it opens at once, its
	// focus with it; what it shows is a chunk of its own, the ask included, fetched as it first
	// opens, and from the press until that code and today's status are there, one wait, which says
	// it's loading, with its start's one shape where that lasts, where what it shows then fades in
	// once; or that the device couldn't connect, with "Try again", which fetches it again, or, where
	// a newer build took its code away, that a new version is ready, with the platform's relaunch.
	import type { Platform, Session, VersionCheck, WaitLook } from '@partydita/core';
	import { COLUMN_WIDTH, WIDEST_COLUMN_WIDTH } from '@partydita/game-kit/column';
	import {
		ChunkFailureNote,
		focusedNow,
		holdFocus,
		IconButton,
		inertWhile,
		Wait,
		type I18n,
		type WithLaterTexts,
	} from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { GestureShop } from '../gestureShop';
	import type { Step } from '../maintenance';
	import { createChunk } from '../version/chunk.svelte';
	import type { ActivityInstance } from './activityInstance';
	import type { DailyChannel } from './dailyChannel';
	import type { DailyShareWays } from './dailySharing';
	import type { DailyStatusStore } from './dailyStatus';
	import DailyShape from './DailyShape.svelte';
	import { dailyTitle } from './dailyTexts';
	import { dailyWaits, shapeStreak } from './dailyWait';
	// Their types alone: their code is a chunk of its own.
	import type * as DailyScreenModule from './DailyScreen.svelte';

	let {
		i18n,
		withLaterTexts,
		session,
		shop,
		status,
		share,
		instance,
		channel,
		claimBack,
		version,
		relaunch,
		onClose,
		onMaintenance,
		onTerms,
	}: {
		i18n: I18n;
		/** Makes the screen's fetch wait for the texts that come after the first screen too. */
		withLaterTexts: WithLaterTexts;
		/** The signed-in player's session, which plays with it. */
		session: Pick<Session, 'send' | 'renew'>;
		/** The account's shop, told what a finished play gave the player, for the coins it gave. */
		shop: Pick<GestureShop, 'earned'>;
		/** Today's Daily Trivia, which its card shows too. */
		status: DailyStatusStore;
		/** Where the day's page is, which a shared result links to, and the platform's ways to share it. */
		share: DailyShareWays;
		/** The Activity's instance the app runs in, which a start sends: none elsewhere. */
		instance: ActivityInstance;
		/** The offer, under a result, to have the Daily Trivia arrive in the Activity's channel. */
		channel: DailyChannel;
		/** Takes Back (Escape, B) from the screen, until the function it returns. */
		claimBack: (onBack: () => void) => () => void;
		/** Asked where the screen's code didn't come, whether a newer build took it away. */
		version: VersionCheck;
		/** The platform's way to leave this version for the newer one. */
		relaunch: Platform['relaunch'];
		onClose: () => void;
		/** A step met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
		/** The server asked for the current terms, which "Before you play" asks the player for. */
		onTerms: () => void;
	} = $props();

	const id = $props.id();
	const cardState = $derived(fromStore(status));
	const card = $derived(cardState.current);
	// Whether its start's shape holds the streak's place, as today's status says as it opens: read
	// once, so that the shape never moves while it shows.
	const streak = untrack(() => shapeStreak(card));

	const code = untrack(() =>
		createChunk(
			withLaterTexts((): Promise<typeof DailyScreenModule> => import('./DailyScreen.svelte')),
			version,
		),
	);
	const Screen = $derived(code.module?.default);
	const Leave = $derived(code.module?.DailyLeave);
	const failed = $derived(code.failed);
	$effect(() => void untrack(code.fetch));
	// Whether the screen says what it shows is still on its way, today's status: undefined until it
	// says, as it mounts under the shape.
	let coming = $state<boolean>();
	// Whether the shape still stands for what the screen shows, which stays a least time once it
	// showed: until the code and what the screen shows are both there.
	let covered = $state(true);
	const reveal = (look: WaitLook): void => {
		covered = look !== 'over';
	};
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

	// What had the focus as it opened, read before anything it holds can take it.
	const before = focusedNow();
	const open = (screen: HTMLElement) => holdFocus(screen, before);
</script>

<!-- The shape of the start, while what it shows comes: its code, then today's status, and later what
     the screen waits for again. Drawn here, with the entry, and handed to the screen: the screen's
     chunk importing it too had the build split much of the entry into chunks of their own, 9 KB
     heavier together. -->
{#snippet start()}
	<DailyShape {streak} />
{/snippet}

<!-- Over the plaza, the screen's bar, its notices and the room's panel, as a sheet is, and under the
     ask over it and the maintenance screen. It covers the whole screen, so nothing outside it takes
     a tap. -->
<div
	class="screen"
	role="dialog"
	aria-modal="true"
	aria-labelledby="{id}-title"
	aria-busy={(Screen === undefined && failed === undefined) || waiting}
	tabindex="-1"
	{@attach inertWhile(asking)}
	{@attach open}
>
	<div class="column" style:--column="{COLUMN_WIDTH}px" style:--wide="{WIDEST_COLUMN_WIDTH}px">
		<div class="head">
			<h2 id="{id}-title">
				{dailyTitle(i18n, card.kind === 'today' ? card.status.day : undefined)}
			</h2>
			<IconButton
				icon="close"
				label={i18n.t('daily.close')}
				onclick={() => (held ? ask() : onClose())}
			/>
		</div>
		<div class="body">
			{#if failed}
				<ChunkFailureNote {i18n} {failed} {relaunch} onRetry={code.fetch} />
			{:else}
				<!-- One shape, from the press until the screen's code and what it shows are both there:
				     the screen mounts under it as its code comes, to ask for today's status, and draws
				     nothing until the shape goes. -->
				<Wait
					waiting={dailyWaits(Screen !== undefined, covered, coming)}
					label={i18n.t('daily.loading')}
					onLook={reveal}
					shape={start}
				/>
				{#if Screen}
					<Screen
						{i18n}
						{session}
						{shop}
						{status}
						{share}
						{instance}
						{channel}
						{onMaintenance}
						{onTerms}
						onWaiting={(now) => (waiting = now)}
						onHeld={hold}
						onComing={(now) => (coming = now)}
						{covered}
						shape={start}
					/>
				{/if}
			{/if}
		</div>
	</div>
</div>

{#if asking && Leave}
	<Leave {i18n} {claimBack} onStay={() => (asking = false)} onLeave={onClose} />
{/if}

<style>
	/* The whole screen, within nothing: it scrolls on its own where what it shows doesn't fit, on
	   the sky, which stays put behind what scrolls, so that words over it keep to its stops. */
	.screen {
		position: fixed;
		z-index: 6;
		inset: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		background: var(--ui-sky);
		color: var(--ui-text);
		font: var(--ui-text-body);
	}

	/* It takes the focus only so that Tab starts from it and a screen reader reads it: no ring. */
	.screen:focus {
		outline: none;
	}

	/* A game's column, centered, at least the screen's height, so that a phone's screen can keep its
	   main action at the foot, within the safe area, with room on every side for a control's focus
	   ring. */
	.column {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-4);
		max-width: calc(var(--column) + 2 * var(--ui-space-4));
		min-height: 100%;
		margin: 0 auto;
		padding: calc(var(--ui-space-3) + env(safe-area-inset-top))
			calc(var(--ui-space-4) + env(safe-area-inset-right))
			calc(var(--ui-space-5) + env(safe-area-inset-bottom))
			calc(var(--ui-space-4) + env(safe-area-inset-left));
	}

	/* On a computer, as wide as a game's widest phase, for what it shows and what stands beside it,
	   and further from the screen's sides. */
	:global([data-layout='computer']) .column {
		max-width: calc(var(--wide) + 2 * var(--ui-space-7));
		padding: calc(var(--ui-space-6) + env(safe-area-inset-top))
			calc(var(--ui-space-7) + env(safe-area-inset-right))
			calc(var(--ui-space-6) + env(safe-area-inset-bottom))
			calc(var(--ui-space-7) + env(safe-area-inset-left));
	}

	.head {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: space-between;
		gap: var(--ui-space-3);
	}

	h2 {
		min-width: 0;
		margin: 0;
		font: var(--ui-text-heading);
		overflow-wrap: anywhere;
	}

	/* What it shows takes the rest of the column's height. */
	.body {
		display: flex;
		flex: 1 0 auto;
		flex-direction: column;
	}
</style>
