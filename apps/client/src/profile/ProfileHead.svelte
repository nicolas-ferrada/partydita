<script lang="ts">
	// The head of "Your profile": the player's avatar, which wears their rank's ring, and their name,
	// as the screen's bar shows them, with the guest's badge, and the founder's for a founder; then,
	// once the profile is there, the level line with the coins the player earned at its end, the XP bar with "15/60 XP · 12 games · 3 won" under
	// it, every number as the server sent it, and while the server still makes founders, how far a
	// player who isn't one is, in the tip's pink as words, which reads on the sheet it shows on. While
	// the profile comes, as after "Try again", their shape, once the wait lasts.
	import type { MyProfile, PublicUser } from '@partydita/protocol';
	import { Avatar, Wait, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import Coins from './Coins.svelte';
	import FounderBadge from './FounderBadge.svelte';
	import { founderProgress } from './founders';
	import GuestBadge from './GuestBadge.svelte';
	import HeadShape from './HeadShape.svelte';
	import LevelLine from './LevelLine.svelte';
	import { coinsOf, gamesLine } from './numbers';
	import XpBar from './XpBar.svelte';
	import { xpOf } from './xp';

	let {
		i18n,
		player,
		profile,
		waiting,
	}: {
		i18n: I18n;
		/** The signed-in player, as their session has them now. */
		player: PublicUser;
		/** The profile as the server sent it, once it's there. */
		profile: MyProfile | undefined;
		/** Whether the profile is on its way: not once it failed. */
		waiting: boolean;
	} = $props();

	const progress = $derived(profile && founderProgress(i18n, profile));
	// Whether the profile was there as the head first showed, with the rest of the profile, which
	// fades in as a whole: its numbers show with it, with no wait or fade of their own, as a profile
	// that came stays.
	const came = untrack(() => profile !== undefined);
</script>

{#snippet numbers(profile: MyProfile)}
	<div class="line">
		<LevelLine {i18n} level={profile.level.level} />
		{#if profile.coins !== undefined}
			{@const coins = coinsOf(i18n, profile.coins)}
			<span class="coins"><Coins text={coins} label={coins} /></span>
		{/if}
	</div>
	<div class="xp">
		<XpBar
			{i18n}
			level={profile.level}
			line="{xpOf(i18n, profile.level)} · {gamesLine(i18n, profile.played, profile.won)}"
		/>
	</div>
	{#if progress}
		<p class="founder">{progress}</p>
	{/if}
{/snippet}

<div class="head">
	<Avatar
		id={player.id}
		nickname={player.name}
		avatar={player.avatar}
		size={64}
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
		{#if came && profile}
			{@render numbers(profile)}
		{:else}
			<Wait value={profile} {waiting}>
				{#snippet shape()}
					<HeadShape />
				{/snippet}
				{#snippet children(profile)}
					{@render numbers(profile)}
				{/snippet}
			</Wait>
		{/if}
	</div>
</div>

<style>
	/* The avatar, beside its words from their top: the name, cut short where it doesn't fit, its
	   badges after it; the level under it, the bar under that, and how far from a founder last. */
	.head {
		display: flex;
		align-items: flex-start;
		gap: var(--ui-space-4);
		min-width: 0;
	}

	.about {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--ui-space-1);
		min-width: 0;
	}

	p {
		margin: 0;
	}

	.who {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		min-width: 0;
	}

	.name {
		overflow: hidden;
		font: var(--ui-text-heading);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* The level, and the coins at the line's end, wrapping under it where the line is short. */
	.line {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--ui-space-1) var(--ui-space-3);
	}

	.coins {
		font: var(--ui-text-label);
	}

	.xp {
		margin-top: var(--ui-space-1);
	}

	.founder {
		color: var(--ui-tip);
		font: var(--ui-text-small);
		font-weight: 700;
	}
</style>
