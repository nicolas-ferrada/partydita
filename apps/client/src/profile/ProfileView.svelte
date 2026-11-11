<script lang="ts">
	// What "Your profile" shows, as the production client's, every number as the server sent it,
	// none added up or worked out here: its head; the way to the community's Discord server, which
	// from the silver rank up, and for a founder, says their rank shows there; the beta's notice
	// while the server still makes founders; "Edit your account"; for a guest, what that means, with
	// the ways to sign in; then, once
	// the profile is there, with no game played, what it will show, or each game's numbers; the
	// achievements, by group; who the player played with, where there's anyone, but not while they're
	// live in the room they're in, since its names are current and unfiltered; and their recent
	// games, when each ended and their place in it, in yellow where they won. While it loads it says
	// so, and a failure says why, with "Try again". It shows only on the player's own screen.
	// Each section, and each recent game, takes the focus, so that Tab and a controller's d-pad bring
	// it into view as the panel scrolls, down to the last.
	import type { Failure } from '@partydita/core';
	import { PALETTE } from '@partydita/game-kit/palette';
	import type { MyProfile, OAuthStart, PublicUser, WebSignInProvider } from '@partydita/protocol';
	import { Avatar, Button, FailureNote, type I18n } from '@partydita/ui';
	import CommunityLink from '../CommunityLink.svelte';
	import type { CommunityLinks } from '../communityLinks';
	import type { GameRegistry } from '../gameHost/registry';
	import type { Step } from '../maintenance';
	import type { Departure } from '../webSignIn';
	import AchievementList from './AchievementList.svelte';
	import { communityLine } from './communityLine';
	import { betaNotice } from './founders';
	import GuestNotice from './GuestNotice.svelte';
	import { gameLine, gamesOf, gameTitle } from './numbers';
	import ProfileHead from './ProfileHead.svelte';
	import { EDIT_ICON } from './profileIcons';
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

<div class="view" style:--view-muted={PALETTE.muted} style:--view-yellow={PALETTE.yellow}>
	<ProfileHead {i18n} {player} {profile} />
	<div class="community">
		<CommunityLink href={links.invite} open={links.open} label={i18n.t(community.label)} />
		{#if community.hint}
			<p class="rank-hint">{i18n.t(community.hint)}</p>
		{/if}
	</div>
	{#if beta}
		<p class="beta">{beta}</p>
	{/if}
	<div class="edit">
		<Button quiet onclick={onEdit}>
			<span class="with-icon">
				<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
					<path d={EDIT_ICON} />
				</svg>
				{i18n.t('profile.edit')}
			</span>
		</Button>
	</div>
	{#if player.kind === 'guest'}
		<GuestNotice {i18n} {signInWith} {onMaintenance} />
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
			<section class="card reach" aria-labelledby="{id}-games" tabindex="0">
				<h3 id="{id}-games">{i18n.t('profile.byGame')}</h3>
				<ul>
					{#each profile.games as totals, index (index)}
						<li class="game">
							<span class="title">{gameTitle(i18n, games, totals.game)}</span>
							<span class="line">{gameLine(i18n, totals)}</span>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
		<div class="card">
			<AchievementList {i18n} {games} achievements={profile.achievements} />
		</div>
		{#if profile.playedWith.length > 0 && !live}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<section class="card reach" aria-labelledby="{id}-with" tabindex="0">
				<h3 id="{id}-with">{i18n.t('profile.playedWith')}</h3>
				<ul class="with">
					{#each profile.playedWith as friend, index (index)}
						<li>
							<!-- Their face as it is now, without a ring: the profile doesn't say their level. -->
							<Avatar
								id={friend.id}
								nickname={friend.name}
								avatar={friend.avatar}
								size={28}
								framed={false}
							/>
							<span aria-hidden="true">{friend.name} {friend.games}</span>
							<span class="hidden">{friend.name}, {gamesOf(i18n, friend.games)}</span>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
		{#if profile.recent.length > 0}
			<section class="card" aria-labelledby="{id}-recent">
				<h3 id="{id}-recent">{i18n.t('profile.recent')}</h3>
				<ul>
					{#each profile.recent as game, index (index)}
						<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
						<li class="recent reach" tabindex="0">
							<span class="title">{gameTitle(i18n, games, game.game)}</span>
							<span class="when">{endedWhen(i18n, game.endedAt, now)}</span>
							<span class={{ place: true, won: game.won }}>{placeLine(i18n, game)}</span>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	{/if}
</div>

<style>
	/* In the frame's column, 20 px between its parts, as the frame's own. */
	.view {
		display: flex;
		flex-direction: column;
		gap: 20px;
		font-size: 0.875rem;
	}

	p {
		margin: 0;
	}

	/* The production client's beta line: small, muted and in italics. */
	.beta {
		color: var(--view-muted);
		font-size: 0.6875rem;
		font-style: italic;
	}

	/* The way to the community, under the head, and the production client's line under it: muted,
	   12 px. Its finger-sized line leaves room around its words, so it starts 12 px nearer the head,
	   and its words look as far from it as the parts' 20 px. */
	.community {
		margin-top: -12px;
	}

	.rank-hint {
		color: var(--view-muted);
		font-size: 0.75rem;
	}

	.edit {
		display: flex;
	}

	.with-icon {
		display: inline-flex;
		align-items: center;
		gap: 8px;
	}

	.with-icon svg {
		flex: none;
		fill: currentColor;
	}

	.loading {
		text-align: center;
	}

	/* The production client's cards: white at 10%, 20 px corners, 16 px inside; each title 17 px,
	   700. */
	.card {
		margin: 0;
		padding: 16px;
		border-radius: 20px;
		background: rgb(255 255 255 / 10%);
	}

	.empty {
		text-align: center;
	}

	h3 {
		margin: 0;
		font-size: 1.0625rem;
		font-weight: 700;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* A game's name, 700, over its line, muted 13 px, 10 px under the one before. */
	.game {
		display: flex;
		flex-direction: column;
		padding-top: 10px;
	}

	.game .title {
		font-weight: 700;
	}

	.game .line,
	.when {
		color: var(--view-muted);
		font-size: 0.8125rem;
	}

	/* Each one's face, 28 px, 6 px from their name and how many games together, in a wrap 14 px
	   apart and 10 px between lines. */
	.with {
		display: flex;
		flex-wrap: wrap;
		gap: 10px 14px;
		margin-top: 10px;
	}

	.with li {
		display: flex;
		align-items: center;
		gap: 6px;
	}

	/* A recent game: its name, cut short where it doesn't fit, when, and 12 px on, the place in a
	   92 px column to the end, 700, in yellow where the player won. */
	.recent {
		display: flex;
		align-items: center;
		gap: 12px;
		margin-top: 10px;
	}

	.recent .title {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.when {
		flex: none;
		white-space: nowrap;
	}

	.place {
		flex: none;
		width: 92px;
		font-weight: 700;
		text-align: end;
	}

	.place.won {
		color: var(--view-yellow);
	}

	.reach:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .reach:focus:not(:focus-visible) {
		outline: none;
	}

	/* For screen readers only. */
	.hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
</style>
