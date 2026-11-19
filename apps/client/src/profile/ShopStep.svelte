<script lang="ts">
	// The Shop, as a step of "Your profile" or over the gestures' sheet: the account's shop, as the
	// server says it as the Shop shows (`GET /api/me`), which goes into the shop's store
	// (`gestureShop.ts`), which the Shop reads and buys with, as the gestures' sheet does, so that the
	// two never disagree. While it loads it says so, and shows the Shop's shape where that lasts, at
	// once where the frame it shows in had it already, as while its code came, laid out as the Shop
	// is, where it then fades in; and a failure says why, with "Try again", or shows as the
	// maintenance screen; once it's gone, nothing it asked for shows. Its choices take the focus as
	// they show, on the first one picked, the tab that shows, unless the player took it elsewhere
	// meanwhile.
	import type { Session } from '@partydita/core';
	import type { Character, Me, PlazaGesture, PublicUser } from '@partydita/protocol';
	import { FailureNote, Wait, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { loadMe, type Loaded } from '../account';
	import type { GestureShop } from '../gestureShop';
	import type { Step } from '../maintenance';
	import Shop from '../Shop.svelte';
	import ShopShape from '../ShopShape.svelte';
	import type { ShopTab } from '../shopTabs';

	let {
		i18n,
		session,
		player,
		threeD,
		shop,
		opensOn,
		picks,
		shown = false,
		onSaved,
		onSpent = () => {},
		onTry,
		onPlay,
		onMaintenance,
	}: {
		i18n: I18n;
		/** The signed-in player's session, which each change sends and keeps anew. */
		session: Pick<Session, 'send' | 'replaceWith'>;
		/** The signed-in player, as their session has them now. */
		player: PublicUser;
		/** Whether the preview may draw in 3D: not where the plaza is off or fell back to 2D. */
		threeD: boolean;
		/** The account's shop, as the server last said it, which the gestures' sheet reads too. */
		shop: Pick<GestureShop, 'subscribe' | 'replace' | 'buy'>;
		/** The tab the Shop opens on. */
		opensOn?: ShopTab | undefined;
		/** The gesture picked as the Shop opens, which plays. */
		picks?: PlazaGesture | undefined;
		/** Whether the Shop's shape showed already, in the frame it shows in, as its code came. */
		shown?: boolean;
		/** The character is saved, or the profile had it already: its holder takes the player back. */
		onSaved: () => void;
		/**
		 * Coins were spent: what says them behind it, as the profile, is out of date. None where only
		 * the shop's store says them, which the purchase replaced.
		 */
		onSpent?: () => void;
		/** The character it shows, picked or as saved, on each change, and null as it goes. */
		onTry: (character: Character | null) => void;
		/** A gesture picked, or picked again: its holder plays it on the player in the plaza. */
		onPlay: (gesture: PlazaGesture) => void;
		/** A step met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
	} = $props();

	// What the server said the account is, replaced whole by each answer.
	let me = $state.raw<Me>();
	let loading = $state(false);
	let failure = $state.raw<Extract<Loaded, { kind: 'note' }>>();
	const kept = $derived(fromStore(shop));
	// Once the step is gone, an answer still on its way shows nothing.
	let gone = false;

	/** Loads the account's shop: the maintenance screen's "Try again" repeats it. */
	const load = async (): Promise<void> => {
		if (loading) return;
		loading = true;
		failure = undefined;
		const loaded = await loadMe(session);
		loading = false;
		if (gone) return;
		if (loaded.kind === 'loaded') {
			// Before the Shop shows, so that it shows this shop from its first frame.
			shop.replace(loaded.me.cosmetics);
			me = loaded.me;
		} else if (loaded.kind === 'maintenance') onMaintenance(load);
		else if (loaded.kind === 'note') failure = loaded;
		// Signed out: the sheet it's in closes.
	};

	// As it shows. Untracked, so that what the load changes never loads it again.
	$effect(() => {
		untrack(() => void load());
		return () => {
			gone = true;
		};
	});

	// Without scrolling the preview out of a short screen. Until they show, the focus is on the
	// sheet, where the step put it, or nowhere.
	const choicesShow = (shown: HTMLElement) => {
		const now = document.activeElement;
		if (now !== null && now !== document.body && now !== shown.closest('[role="dialog"]')) return;
		shown.querySelector<HTMLElement>('input:checked')?.focus({ preventScroll: true });
	};
</script>

{#if failure}
	<FailureNote {i18n} note={failure} onRetry={() => void load()} />
{/if}
<Wait value={me} waiting={failure === undefined} {shown} label={i18n.t('shop.loading')}>
	{#snippet shape()}
		<ShopShape />
	{/snippet}
	<div class="choices" {@attach choicesShow}>
		<Shop
			{i18n}
			{session}
			user={player}
			{threeD}
			shop={kept.current.shop}
			buy={shop.buy}
			{opensOn}
			{picks}
			{onSaved}
			{onSpent}
			{onTry}
			{onPlay}
			{onMaintenance}
		/>
	</div>
</Wait>

<style>
	/* As tall as the sheet leaves it, as the Shop's shape it takes the place of. */
	.choices {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		min-width: 0;
	}
</style>
