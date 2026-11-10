<script lang="ts">
	// The head of "Your profile", as the production client's: the player's avatar, which wears their
	// rank's ring, and their name, as the screen's bar shows them, with the guest's badge, and the
	// founder's for a founder; then, once the profile is there, the level line, the XP bar with "15/60
	// XP · 12 games · 3 won" under it, every number as the server sent it, and while the server still
	// makes founders, how far a player who isn't one is, in pink.
	import { PALETTE } from '@partydita/game-kit/palette';
	import type { MyProfile, PublicUser } from '@partydita/protocol';
	import { Avatar, type I18n } from '@partydita/ui';
	import FounderBadge from './FounderBadge.svelte';
	import { founderProgress } from './founders';
	import GuestBadge from './GuestBadge.svelte';
	import LevelLine from './LevelLine.svelte';
	import { gamesLine } from './numbers';
	import XpBar from './XpBar.svelte';
	import { xpOf } from './xp';

	let {
		i18n,
		player,
		profile,
	}: {
		i18n: I18n;
		/** The signed-in player, as their session has them now. */
		player: PublicUser;
		/** The profile as the server sent it, once it's there. */
		profile: MyProfile | undefined;
	} = $props();

	const progress = $derived(profile && founderProgress(i18n, profile));
</script>

<div class="head" style:--head-pink={PALETTE.pink}>
	<Avatar
		id={player.id}
		nickname={player.name}
		avatar={player.avatar}
		size={72}
		label={i18n.t('avatar.label', { name: player.name })}
	/>
	<div class="about">
		<p class="who">
			<span class="name">{player.name}</span>
			{#if player.kind === 'guest'}
				<GuestBadge {i18n} />
			{/if}
			{#if profile?.founder}
				<FounderBadge {i18n} />
			{/if}
		</p>
		{#if profile}
			<div class="level"><LevelLine {i18n} level={profile.level.level} /></div>
			<div class="xp">
				<XpBar
					{i18n}
					level={profile.level}
					slim
					line="{xpOf(i18n, profile.level)} · {gamesLine(i18n, profile.played, profile.won)}"
				/>
			</div>
			{#if progress}
				<p class="founder">{progress}</p>
			{/if}
		{/if}
	</div>
</div>

<style>
	/* The production client's: the avatar, 72 px, 16 px from its words; the name, 22 px, 800, cut
	   short where it doesn't fit, its badges 8 px after it; the level 4 px under it, the bar 6 px
	   under that, and how far from a founder, 13 px, 700, 4 px under the bar's line. */
	.head {
		display: flex;
		align-items: center;
		gap: 16px;
		min-width: 0;
	}

	.about {
		flex: 1;
		min-width: 0;
	}

	p {
		margin: 0;
	}

	.who {
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
	}

	.name {
		overflow: hidden;
		font-size: 1.375rem;
		font-weight: 800;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.level {
		margin-top: 4px;
	}

	.xp {
		margin-top: 6px;
	}

	.founder {
		margin-top: 4px;
		color: var(--head-pink);
		font-size: 0.8125rem;
		font-weight: 700;
	}
</style>
