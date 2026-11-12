<script lang="ts">
	// What "Your profile" shows, every number as the server sent it, none added up or worked out
	// here: its head; for a guest, what that means, with the ways to sign in, then "Edit your
	// account"; the way to the community's Discord server, which from the silver rank up, and for a
	// founder, says their rank shows there; the beta's notice while the server still makes founders;
	// for an account, "Edit your account" after them; then, once the profile is there, with no game
	// played, what it will show, or each game's numbers; the achievements, by group; who the player
	// played with, where there's anyone, but not while they're live in the room they're in, since its
	// names are current and unfiltered; and their recent games, when each ended and their place in
	// it, in yellow where they won, each list a group of rows. While it loads it says so, and a
	// failure says why, with "Try again". It shows only on the player's own screen. Each section, and
	// each recent game, takes the focus, so that Tab and a controller's d-pad bring it into view as
	// the panel scrolls, down to the last.
	import type { Failure } from '@partydita/core';
	import { PALETTE } from '@partydita/game-kit/palette';
	import type { MyProfile, OAuthStart, PublicUser, WebSignInProvider } from '@partydita/protocol';
	import { Avatar, Button, FailureNote, Row, Rows, type I18n } from '@partydita/ui';
	import { followLink, type CommunityLinks } from '../communityLinks';
	import type { GameRegistry } from '../gameHost/registry';
	import type { Step } from '../maintenance';
	import { DISCORD_SYMBOL } from '../marks/marks';
	import type { Departure } from '../webSignIn';
	import AchievementList from './AchievementList.svelte';
	import { communityLine } from './communityLine';
	import { betaNotice } from './founders';
	import GuestNotice from './GuestNotice.svelte';
	import { gameColor, gameLine, gamesOf, gameTitle } from './numbers';
	import ProfileHead from './ProfileHead.svelte';
	import { endedWhen, placeLine } from './recent';

	let {
		i18n,
		games,
		player,
		profile,
		now,
		failure,
		onRetry,
		onEdit,
		signInWith,
		onMaintenance,
		live = false,
		links,
	}: {
		i18n: I18n;
		/** The games this app has, which name the profile's. */
		games: GameRegistry;
		/** The signed-in player, as their session has them now. */
		player: PublicUser;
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
	} = $props();

	const id = $props.id();
	const beta = $derived(profile && betaNotice(i18n, profile));
	const community = $derived(communityLine(profile));
</script>

{#snippet discord()}
	<!-- Discord's own symbol: the row's words say where it leads. -->
	<img class="mark" src={DISCORD_SYMBOL} alt="" />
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

<div class="view">
	<ProfileHead {i18n} {player} {profile} />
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
	{#if profile === undefined}
		{#if failure === undefined}
			<p class="loading" role="status">{i18n.t('profile.loading')}</p>
		{/if}
	{:else}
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
								<span class="line">{gameLine(i18n, totals)}</span>
							</span>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
		<AchievementList {i18n} {games} achievements={profile.achievements} />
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
	{/if}
</div>

<style>
	/* One part under the other, a step of the spacing apart, as the sheet's own. */
	.view {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-4);
	}

	p {
		margin: 0;
	}

	/* Discord's white symbol, as wide as a chrome icon, at its own 1.32:1. */
	.mark {
		flex: none;
		width: var(--ui-size-icon);
		height: var(--ui-size-icon);
		object-fit: contain;
	}

	.beta {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.edit {
		display: flex;
	}

	.loading {
		text-align: center;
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
