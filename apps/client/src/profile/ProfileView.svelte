<script module lang="ts">
	/** A step "Your profile" shows in its place, as its achievements or the Shop. */
	export interface ProfileStep {
		/** What heads the frame while it shows. */
		readonly title: string;
		/** Back to the profile, as the frame's round Back, Escape and B go. */
		readonly back: () => void;
		/** Whether it fills the frame, as the Shop, which keeps its parts in sight and scrolls within. */
		readonly fills: boolean;
	}
</script>

<script lang="ts">
	// What "Your profile" shows, every number as the server sent it, none added up or worked out
	// here: its head; a row for the achievements, once the profile is there, with how many are
	// unlocked, and one for the Shop, with what the character is in words, side by side on a computer
	// and one under the other on a phone; for a guest, what that means, with the ways to sign in,
	// then "Edit your account"; the way to the community's Discord server, which from the silver rank
	// up, and for a founder, says their rank shows there; the beta's notice while the server still
	// makes founders; for an account, "Edit your account" after them; then, once the profile is
	// there, with no game played, what it will show, or each game's numbers; who the player played
	// with, where there's anyone, but not while they're live in the room they're in, since its names
	// are current and unfiltered; and their recent games, when each ended and their place in it, in
	// yellow where they won, each list a group of rows. It fades in as a whole as it shows, where its
	// frame's shape stood while it came. A failure says why, with "Try again"; while that loads, it
	// says so, and where that lasts, the shape of what's coming shows in each part's place, where what
	// comes then fades in. It shows only on the player's own screen. Each section, and each recent
	// game, takes the focus, so that Tab and a controller's d-pad bring it into view as the panel
	// scrolls, down to the last.
	//
	// Each of the two rows shows a step in the profile's place, a step of the frame it's in, which its
	// title heads with a round Back: the achievements, by group, which their count heads, and the
	// Shop, which saving leaves, and which fills the frame. Each takes the focus as it shows, with the
	// frame back at its top, the achievements on their first group and the Shop on the frame until its
	// choices show; and Back, Escape and B go back to the profile, the focus on its row again, as
	// saving the character does.
	import type { Failure, Session } from '@partydita/core';
	import { PALETTE } from '@partydita/game-kit/palette';
	import type {
		Character,
		MyProfile,
		PlazaGesture,
		OAuthStart,
		PublicUser,
		WebSignInProvider,
	} from '@partydita/protocol';
	import {
		Avatar,
		Button,
		FailureNote,
		fadeIn,
		Row,
		Rows,
		Skeleton,
		SkeletonRows,
		Wait,
		type I18n,
	} from '@partydita/ui';
	import { tick, untrack } from 'svelte';
	import CharacterFlat from '../CharacterFlat.svelte';
	import { characterLine, startingCharacter } from '../characterChoices';
	import { followLink, type CommunityLinks } from '../communityLinks';
	import type { GameRegistry } from '../gameHost/registry';
	import type { GestureShop } from '../gestureShop';
	import type { Step } from '../maintenance';
	import DiscordSymbol from '../marks/DiscordSymbol.svelte';
	import type { Departure } from '../webSignIn';
	import AchievementList from './AchievementList.svelte';
	import { achievementCount } from './achievements';
	import { communityLine } from './communityLine';
	import { betaNotice } from './founders';
	import GuestNotice from './GuestNotice.svelte';
	import { gameColor, gameLine, gamesOf, gameTitle } from './numbers';
	import ProfileHead from './ProfileHead.svelte';
	import { endedWhen, placeLine } from './recent';
	import ShopStep from './ShopStep.svelte';

	let {
		i18n,
		session,
		games,
		player,
		threeD,
		profile,
		now,
		failure,
		onRetry,
		onEdit,
		signInWith,
		onMaintenance,
		live = false,
		links,
		claimBack,
		onStep,
		onTry,
		onPlay,
		shop,
	}: {
		i18n: I18n;
		/** The signed-in player's session, which the Shop loads and saves with. */
		session: Pick<Session, 'send' | 'replaceWith'>;
		/** The games this app has, which name the profile's. */
		games: GameRegistry;
		/** The signed-in player, as their session has them now. */
		player: PublicUser;
		/** Whether the character's preview may draw in 3D: not with the plaza off or fallen back to 2D. */
		threeD: boolean;
		/** The profile as the server sent it, once it's there. */
		profile: MyProfile | undefined;
		/** When it came, in milliseconds since the epoch, which tells today's games from older ones. */
		now: number;
		/** Why it didn't load, the last time it was asked for. */
		failure: Extract<Failure, { kind: 'note' }> | undefined;
		/** Asks for it again. */
		onRetry: () => void;
		/** Opens the account screen. */
		onEdit: () => void;
		/** Sends the page to a provider and back, where the platform can: none, no sign-in to offer. */
		signInWith:
			((provider: WebSignInProvider, start?: OAuthStart) => Promise<Departure>) | undefined;
		/** A press met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
		/** Whether the player is live in the room they're in, where their stream may show this. */
		live?: boolean;
		/** The ways to the community, the invite among them. */
		links: Pick<CommunityLinks, 'invite' | 'open'>;
		/** Lets a step take Back (Escape, B) while it shows, until the function it returns. */
		claimBack: (onBack: () => void) => () => void;
		/** The step that shows in the profile's place, as it changes: none once it's back. */
		onStep: (step: ProfileStep | undefined) => void;
		/**
		 * The character the Shop shows the player in, picked or as saved, on each change, and null as
		 * it goes.
		 */
		onTry: (character: Character | null) => void;
		/** A gesture picked in the Shop, or picked again: its holder plays it on the player. */
		onPlay: (gesture: PlazaGesture) => void;
		/** The account's shop, which the Shop loads, reads and buys with, as the gestures' sheet does. */
		shop: Pick<GestureShop, 'subscribe' | 'replace' | 'buy'>;
	} = $props();

	const id = $props.id();
	// Whether the profile is on its way, which its shape shows where it lasts: not once it failed.
	const waiting = $derived(profile === undefined && failure === undefined);
	// Whether its waits are over, and the profile as they show it: only then, so that nothing of it
	// changes around their shapes while they stay.
	let over = $state(untrack(() => !waiting));
	const seen = $derived(over ? profile : undefined);
	// Whether the profile is on its way for the parts that follow its numbers' wait, which goes last.
	const coming = $derived(seen === undefined && failure === undefined);
	// Whether the profile was there as the view first showed, which then fades in as a whole: its
	// parts show with it, with no wait or fade of their own, as a profile that came stays. Where it
	// didn't come, each part that waits for it has a shape of its own on "Try again".
	const came = untrack(() => profile !== undefined);
	const beta = $derived(seen && betaNotice(i18n, seen));
	const community = $derived(communityLine(seen));
	const character = $derived(startingCharacter(player));
	// The step that shows in the profile's place, from its row, until Back: the achievements only
	// once the profile is there.
	let step = $state<'achievements' | 'shop'>();
	const stepShows = $derived(step === 'shop' || (step === 'achievements' && profile !== undefined));
	/** The id of each step's row, which takes the focus again as it goes. */
	const rowOf = { achievements: `${id}-achievements`, shop: `${id}-shop` } as const;

	/**
	 * Back from a step to the profile, from the frame's top, where its rows stand under the head,
	 * whatever the step scrolled; the focus on its row, which scrolls into view where the top doesn't
	 * hold it, as zoomed in.
	 */
	const back = () => {
		const from = step;
		step = undefined;
		if (from === undefined) return;
		void tick().then(() => {
			const row = document.getElementById(rowOf[from]);
			row?.closest('[role="dialog"]')?.scrollTo({ top: 0 });
			row?.focus();
		});
	};

	// The frame's head says the step, the achievements with their count, and its Back goes back,
	// while it shows; and the Shop fills it.
	$effect(() => {
		const title =
			step === 'shop'
				? i18n.t('shop.title')
				: step === 'achievements' && profile !== undefined
					? i18n.t('achievements.title', achievementCount(profile.achievements))
					: undefined;
		if (title === undefined) return;
		onStep({ title, back, fills: step === 'shop' });
		return () => onStep(undefined);
	});

	/** A step shows from the frame's top, its head with Back in view: the frame it's in, if any. */
	const frameTop = (shown: HTMLElement): HTMLElement | null => {
		const frame = shown.closest<HTMLElement>('[role="dialog"]');
		frame?.scrollTo({ top: 0 });
		return frame;
	};

	// The achievements take the focus on their first group, and Back from Escape and B while they
	// show.
	const achievementsShow = (shown: HTMLElement) => {
		frameTop(shown);
		shown.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true });
		return claimBack(back);
	};

	// The Shop holds the focus on the frame until its choices show and take it, and Back from Escape
	// and B while it shows.
	const shopShows = (shown: HTMLElement) => {
		frameTop(shown)?.focus({ preventScroll: true });
		return claimBack(back);
	};
</script>

{#snippet discord()}
	<DiscordSymbol />
{/snippet}

{#snippet face()}
	<!-- The character as it's saved, drawn flat, at an icon's size: the row's words say what it is. -->
	<span class="face" aria-hidden="true"><CharacterFlat {character} /></span>
{/snippet}

{#snippet communityRow()}
	<Rows>
		<Row
			title={i18n.t(community.label)}
			detail={community.hint && i18n.t(community.hint)}
			mark={discord}
			opens
			href={links.invite}
			onclick={(event) => followLink(event, links.invite, links.open)}
		/>
	</Rows>
	{#if beta}
		<p class="beta">{beta}</p>
	{/if}
{/snippet}

{#snippet edit()}
	<div class="edit">
		<Button variant="secondary" small icon="edit" onclick={onEdit}>
			{i18n.t('profile.edit')}
		</Button>
	</div>
{/snippet}

{#if step === 'achievements' && profile}
	<div class="step" {@attach achievementsShow}>
		<AchievementList {i18n} {games} achievements={profile.achievements} />
	</div>
{:else if step === 'shop'}
	<div class="step shop" {@attach shopShows}>
		<ShopStep
			{i18n}
			{session}
			{player}
			{threeD}
			{shop}
			onSaved={back}
			onSpent={onRetry}
			{onTry}
			{onPlay}
			{onMaintenance}
		/>
	</div>
{/if}

{#snippet achievementsRow(profile: MyProfile)}
	<Rows>
		<Row
			id={rowOf.achievements}
			icon="trophy"
			title={i18n.t('achievements.label')}
			detail={i18n.t('achievements.count', achievementCount(profile.achievements))}
			onclick={() => (step = 'achievements')}
		/>
	</Rows>
{/snippet}

<!-- Kept while a step shows in its place, so that its row is there to go back to. -->
<div class="view" hidden={stepShows} {@attach fadeIn}>
	<ProfileHead {i18n} {player} profile={seen} waiting={coming} />
	<!-- Two tiles, as the founder's design boards draw them: each line under its title, and no
	     chevron, which a computer's half of the panel has no room for. The achievements' in the first
	     column on a computer, as it comes with the profile, so that the character's stands where it
	     stays; its shape there while it comes. -->
	<div class="pair">
		{#if came && seen}
			{@render achievementsRow(seen)}
		{:else}
			<Wait value={seen} waiting={coming}>
				{#snippet shape()}
					<Skeleton surface height="var(--ui-size-row)" radius="group" />
				{/snippet}
				{#snippet children(profile)}
					{@render achievementsRow(profile)}
				{/snippet}
			</Wait>
		{/if}
		<div class="character">
			<Rows>
				<Row
					id={rowOf.shop}
					title={i18n.t('shop.title')}
					detail={characterLine(i18n, character, false)}
					mark={face}
					onclick={() => (step = 'shop')}
				/>
			</Rows>
		</div>
	</div>
	{#if player.kind === 'guest'}
		<GuestNotice {i18n} {signInWith} {onMaintenance} />
		{@render edit()}
		{@render communityRow()}
	{:else}
		{@render communityRow()}
		{@render edit()}
	{/if}
	{#if failure}
		<FailureNote {i18n} note={failure} {onRetry} />
	{/if}
	{#if came && profile}
		{@render numbers(profile)}
	{:else}
		<Wait
			value={profile}
			{waiting}
			label={i18n.t('profile.loading')}
			onLook={(look) => (over = look === 'over')}
		>
			{#snippet shape()}
				<div class="part">
					<Skeleton text="subheading" width="30%" />
					<SkeletonRows count={3} />
				</div>
			{/snippet}
			{#snippet children(profile)}
				{@render numbers(profile)}
			{/snippet}
		</Wait>
	{/if}
</div>

<!-- The profile's numbers, once it's there: what it will show with no game played, or each game's
     numbers; who the player played with; and their recent games. -->
{#snippet numbers(profile: MyProfile)}
	{#if profile.played === 0}
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<p class="card reach empty" tabindex="0">{i18n.t('profile.empty')}</p>
	{:else}
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<section class="part reach" aria-labelledby="{id}-games" tabindex="0">
			<h3 id="{id}-games">{i18n.t('profile.byGame')}</h3>
			<ul class="rows">
				{#each profile.games as totals, index (index)}
					{@const color = gameColor(games, totals.game)}
					<li class="game">
						<span class="dot" style:background={color && PALETTE[color]}></span>
						<span class="words">
							<span class="title">{gameTitle(i18n, games, totals.game)}</span>
							<span class="line">{gameLine(i18n, games, totals)}</span>
						</span>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
	{#if profile.playedWith.length > 0 && !live}
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<section class="part reach" aria-labelledby="{id}-with" tabindex="0">
			<h3 id="{id}-with">{i18n.t('profile.playedWith')}</h3>
			<ul class="rows">
				{#each profile.playedWith as friend, index (index)}
					<li class="friend">
						<!-- Their face as it is now, without a ring: the profile doesn't say their level. -->
						<Avatar
							id={friend.id}
							nickname={friend.name}
							avatar={friend.avatar}
							size={32}
							framed={false}
						/>
						<span class="title">{friend.name}</span>
						<span class="value">{gamesOf(i18n, friend.games)}</span>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
	{#if profile.recent.length > 0}
		<section class="part" aria-labelledby="{id}-recent">
			<h3 id="{id}-recent">{i18n.t('profile.recent')}</h3>
			<ul class="rows">
				{#each profile.recent as game, index (index)}
					<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
					<li class="recent reach" tabindex="0">
						<span class="words">
							<span class="title">{gameTitle(i18n, games, game.game)}</span>
							<span class="when">{endedWhen(i18n, game.endedAt, now)}</span>
						</span>
						<span class={{ place: true, won: game.won }}>{placeLine(i18n, game)}</span>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
{/snippet}

<style>
	/* The Shop, as tall as the frame it fills leaves it. */
	.shop {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		min-width: 0;
	}

	/* One part under the other, a step of the spacing apart, as the sheet's own. */
	.view {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-4);
	}

	.view[hidden] {
		display: none;
	}

	p {
		margin: 0;
	}

	.beta {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.edit {
		display: flex;
	}

	/* The achievements' row and the character's, one under the other a step of the spacing apart;
	   on a computer, side by side, the character's in the second column. */
	.pair {
		display: grid;
		gap: var(--ui-space-2);
	}

	:global(html[data-layout='computer']) .pair {
		grid-template-columns: 1fr 1fr;
	}

	:global(html[data-layout='computer']) .character {
		grid-column: 2;
	}

	/* The character in a disc of the raised tone, an icon's size, from its head down. */
	.face {
		display: block;
		flex: none;
		width: var(--ui-size-icon-large);
		height: var(--ui-size-icon-large);
		overflow: hidden;
		border-radius: 50%;
		background: var(--ui-raised);
	}

	.face :global(svg) {
		display: block;
		width: 100%;
		height: auto;
		margin-top: 10%;
	}

	.card {
		padding: var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
	}

	.empty {
		text-align: center;
	}

	/* A section: its heading over a group of rows. */
	.part {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		border-radius: var(--ui-radius-group);
	}

	h3 {
		margin: 0;
		font: var(--ui-text-subheading);
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.rows {
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
	}

	/* A row of the group: a row's height at least, a thin raised line under it but the last. */
	.rows > li {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		min-height: var(--ui-size-row);
		padding: var(--ui-space-2) var(--ui-space-4);
		border-radius: var(--ui-radius-group);
	}

	.rows > li:not(:last-child) {
		border-bottom: var(--ui-size-divider) solid var(--ui-raised);
		border-bottom-left-radius: 0;
		border-bottom-right-radius: 0;
	}

	.rows > li:not(:first-child) {
		border-top-left-radius: 0;
		border-top-right-radius: 0;
	}

	/* A game's color, from its tile, before its name: the raised tone for one this app doesn't have. */
	.dot {
		flex: none;
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: var(--ui-raised);
	}

	.words {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.title {
		overflow: hidden;
		font: var(--ui-text-subheading);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.friend .title {
		flex: 1;
		min-width: 0;
	}

	.line,
	.when {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.value {
		flex: none;
		color: var(--ui-muted);
		font: var(--ui-text-body);
		white-space: nowrap;
	}

	/* The player's place, at the row's end, in the primary's yellow where they won. */
	.place {
		flex: none;
		font: var(--ui-text-subheading);
		text-align: end;
		white-space: nowrap;
	}

	.place.won {
		color: var(--ui-primary);
	}

	.reach:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .reach:focus:not(:focus-visible) {
		outline: none;
	}
</style>
