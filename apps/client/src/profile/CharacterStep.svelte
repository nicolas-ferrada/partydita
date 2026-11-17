<script lang="ts">
	// "Your character" as a step of "Your profile": the account's avatar choices, as the server says
	// them as it shows, which "Your character" holds under its preview. While they load it says so,
	// and shows their shape where that lasts, where they then fade in; and a failure says why, with
	// "Try again", or shows as the maintenance screen; once it's gone, nothing it asked for shows.
	// Its choices take the focus as they show, on the first one picked, unless the player took it
	// elsewhere meanwhile. The account brings the shop of what the character may wear, which a
	// purchase replaces, and which loads again where it was out of date; under the choices, the
	// gestures it sells, to buy there too. Its holder hears the shop as it comes and changes.
	import type { Session } from '@partydita/core';
	import type { Character, Me, PublicUser, Shop } from '@partydita/protocol';
	import { FailureNote, Skeleton, Wait, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { loadMe, type Loaded } from '../account';
	import { avatarOptions } from '../avatarChoices';
	import AvatarPicker from '../AvatarPicker.svelte';
	import CharacterPicker from '../CharacterPicker.svelte';
	import type { Step } from '../maintenance';
	import GesturesForSale from './GesturesForSale.svelte';

	let {
		i18n,
		session,
		player,
		threeD,
		onSaved,
		onSpent,
		onTry,
		onShop,
		onMaintenance,
	}: {
		i18n: I18n;
		/** The signed-in player's session, which each change sends and keeps anew. */
		session: Pick<Session, 'send' | 'replaceWith'>;
		/** The signed-in player, as their session has them now. */
		player: PublicUser;
		/** Whether the preview may draw in 3D: not where the plaza is off or fell back to 2D. */
		threeD: boolean;
		/** The character is saved, or the profile had it already: the profile shows again. */
		onSaved: () => void;
		/** Coins were spent: the profile behind it, which says them, is out of date. */
		onSpent: () => void;
		/** The character it shows, picked or as saved, on each change, and null as it goes. */
		onTry: (character: Character | null) => void;
		/** The shop as the server last said it: as the account came, and as each purchase left it. */
		onShop: (shop: Shop | undefined) => void;
		/** A step met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
	} = $props();

	// What the server said the account is, replaced whole by each answer.
	let me = $state.raw<Me>();
	let loading = $state(false);
	let failure = $state.raw<Extract<Loaded, { kind: 'note' }>>();
	const options = $derived(me ? avatarOptions(me) : []);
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
		if (loaded.kind === 'loaded') me = loaded.me;
		else if (loaded.kind === 'maintenance') onMaintenance(load);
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

	// Once the account came, and as a purchase replaces its shop.
	$effect(() => {
		if (me) onShop(me.cosmetics);
	});

	// Without scrolling the preview out of a short screen. Until they show, the focus is on the
	// sheet, where the step put it, or nowhere.
	const choicesShow = (shown: HTMLElement) => {
		const now = document.activeElement;
		if (now !== null && now !== document.body && now !== shown.closest('[role="dialog"]')) return;
		shown.querySelector<HTMLElement>('input:checked')?.focus({ preventScroll: true });
	};

	/** An item bought: the shop as the server answered it, with fewer coins. */
	const shopBought = (cosmetics: Shop) => {
		if (me) me = { ...me, cosmetics };
		// At once, and not only through the effect above, which no longer runs once the step is gone.
		onShop(cosmetics);
		onSpent();
	};

	/** An avatar the server saved: the player as it answered them, and the choice now marked. */
	const avatarSaved = (user: PublicUser, choice: string) => {
		if (me) me = { ...me, user, avatar: { ...me.avatar, choice } };
	};
</script>

{#if failure}
	<FailureNote {i18n} note={failure} onRetry={() => void load()} />
{/if}
<Wait value={me} waiting={failure === undefined} label={i18n.t('account.characterLoading')}>
	{#snippet shape()}
		<!-- As "Your character" lays itself out: its preview beside its words, then its choices. -->
		<div class="shaped">
			<div class="head">
				<Skeleton width="120px" height="144px" radius="card" />
				<div class="about">
					<Skeleton text="subheading" width="60%" />
					<Skeleton text="small" width="80%" />
					<Skeleton text="small" width="70%" />
				</div>
			</div>
			<!-- The avatar's choices, then the body's colors. -->
			{#each [14, 10] as count (count)}
				<div class="group">
					<Skeleton text="label" width="30%" />
					<div class="discs">
						{#each { length: count }, disc (disc)}
							<Skeleton round width="var(--ui-size-touch)" />
						{/each}
					</div>
				</div>
			{/each}
		</div>
	{/snippet}
	{#snippet children(account)}
		<div class="choices" {@attach choicesShow}>
			<CharacterPicker
				{i18n}
				{session}
				user={player}
				{threeD}
				shop={account.cosmetics}
				{onSaved}
				onBought={shopBought}
				onStale={() => void load()}
				{onTry}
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
			</CharacterPicker>
			<GesturesForSale
				{i18n}
				{session}
				shop={account.cosmetics}
				onBought={shopBought}
				onStale={() => void load()}
				{onMaintenance}
			/>
		</div>
	{/snippet}
</Wait>

<style>
	.choices {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-6);
	}

	.shaped,
	.group {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-5);
	}

	.group {
		gap: var(--ui-space-2);
	}

	.head {
		display: flex;
		align-items: center;
		gap: var(--ui-space-4);
	}

	.about {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--ui-space-1);
		min-width: 0;
	}

	.discs {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-4);
	}
</style>
