<script lang="ts">
	// The Shop as a step of "Your profile": the account's avatar choices, as the server says them as
	// it shows, which the Shop holds after its choices; and the account's shop, which comes with them
	// and goes into the shop's store (`gestureShop.ts`), which the Shop reads and buys with, as the
	// gestures' sheet does, so that the two never disagree. While they load it says so, and shows the
	// Shop's shape where that lasts, laid out as the Shop is, where it then fades in; and a failure
	// says why, with "Try again", or shows as the maintenance screen; once it's gone, nothing it asked
	// for shows. Its choices take the focus as they show, on the first one picked, the tab that shows,
	// unless the player took it elsewhere meanwhile.
	import type { Session } from '@partydita/core';
	import type { Character, Me, PlazaGesture, PublicUser } from '@partydita/protocol';
	import { FailureNote, Skeleton, Wait, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { loadMe, type Loaded } from '../account';
	import { avatarOptions } from '../avatarChoices';
	import AvatarPicker from '../AvatarPicker.svelte';
	import type { GestureShop } from '../gestureShop';
	import type { Step } from '../maintenance';
	import Shop from '../Shop.svelte';
	import ShopFrame from '../ShopFrame.svelte';

	let {
		i18n,
		session,
		player,
		threeD,
		shop,
		onSaved,
		onSpent,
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
		/** The character is saved, or the profile had it already: the profile shows again. */
		onSaved: () => void;
		/** Coins were spent: the profile behind it, which says them, is out of date. */
		onSpent: () => void;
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
	const options = $derived(me ? avatarOptions(me) : []);
	const kept = $derived(fromStore(shop));
	// Once the step is gone, an answer still on its way shows nothing.
	let gone = false;

	/** Loads the avatar's choices: the maintenance screen's "Try again" repeats it. */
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
		// Signed out: the profile closes.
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

	/** An avatar the server saved: the player as it answered them, and the choice now marked. */
	const avatarSaved = (user: PublicUser, choice: string) => {
		if (me) me = { ...me, user, avatar: { ...me.avatar, choice } };
	};
</script>

{#if failure}
	<FailureNote {i18n} note={failure} onRetry={() => void load()} />
{/if}
<Wait value={me} waiting={failure === undefined} label={i18n.t('shop.loading')}>
	{#snippet shape()}
		<!-- As the Shop lays itself out: its preview beside its words, its tabs, the colors' choices,
		     and its foot. -->
		<div class="shaped">
			<ShopFrame>
				{#snippet top()}
					<div class="head">
						<Skeleton
							width="var(--shop-preview-width)"
							height="var(--shop-preview-height)"
							radius="card"
						/>
						<div class="about">
							<Skeleton text="heading" width="60%" />
							<Skeleton text="label" width="40%" />
						</div>
					</div>
				{/snippet}
				{#snippet tabs()}
					<Skeleton
						surface
						height="calc(var(--ui-size-control-small) + 2 * var(--ui-space-1))"
						radius="segmented"
					/>
				{/snippet}
				{#snippet list()}
					<div class="group">
						<Skeleton text="subheading" width="40%" />
						<div class="discs">
							{#each { length: 13 }, disc (disc)}
								<Skeleton round width="var(--ui-size-touch)" />
							{/each}
						</div>
					</div>
				{/snippet}
				{#snippet foot()}
					<div class="foot">
						<Skeleton text="body" width="50%" />
						<Skeleton height="var(--shop-button)" radius="button" />
					</div>
				{/snippet}
			</ShopFrame>
		</div>
	{/snippet}
	{#snippet children(account)}
		<div class="choices" {@attach choicesShow}>
			<Shop
				{i18n}
				{session}
				user={player}
				{threeD}
				shop={kept.current.shop}
				buy={shop.buy}
				{onSaved}
				{onSpent}
				{onTry}
				{onPlay}
				{onMaintenance}
			>
				<AvatarPicker
					{i18n}
					{session}
					playerId={player.id}
					nickname={player.name}
					{options}
					marked={account.avatar.choice}
					onSaved={avatarSaved}
					{onMaintenance}
				/>
			</Shop>
		</div>
	{/snippet}
</Wait>

<style>
	/* As tall as the sheet leaves it, as the Shop that takes its place is. */
	.choices,
	.shaped {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		min-width: 0;
	}

	.head {
		display: flex;
		flex-direction: var(--shop-top);
		align-items: center;
		gap: var(--ui-space-2) var(--ui-space-4);
	}

	.about {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--ui-space-1);
		min-width: 0;
	}

	.group {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
	}

	.discs {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-2);
	}

	.foot {
		display: flex;
		flex-direction: var(--shop-foot);
		gap: var(--ui-space-2) var(--ui-space-4);
	}
</style>
