<script lang="ts">
	// Who's in the room, as a game's lobby lists them, bots included, on the production client's
	// players card: each one's face and name, "(you)" for the player, their level after it, and in
	// words whether they host the room, are a bot, watch or are away, the row faint while they're
	// away. The host's row for a bot ends in a button that takes it out, and "Add a bot" shows while
	// one more fits, both where the room tells its bots. Where bots don't play the game, a line says
	// they'd watch it, and where they'd play it with too few people, that it's practice. Each press is
	// the lobby's to send: the room decides.
	import { LevelChip, MemberFace } from '@partydita/ui';
	import Card from './Card.svelte';
	import GameButton from './GameButton.svelte';
	import Icon from './Icon.svelte';
	import IconButton from './IconButton.svelte';
	import { ICONS } from './icons';
	import type { LobbyBots, LobbyMember } from './lobby';
	import { wouldBePractice } from './practice';
	import type { KitTranslate } from './texts';

	let {
		kit,
		members,
		bots,
		onAddBot,
		onRemoveBot,
	}: {
		kit: KitTranslate;
		/** Who's in the room, in its order. */
		members: readonly LobbyMember[];
		/** The room's bots, or null while it tells none. */
		bots: LobbyBots | null;
		/** Asks the room for one more bot. */
		onAddBot: () => void;
		/** Asks the room to take the bot with that id out. */
		onRemoveBot: (id: string) => void;
	} = $props();

	const hosting = $derived(members.some((member) => member.host && member.you));
	const withBots = $derived(members.some((member) => member.bot));
	const practice = $derived(wouldBePractice(members, bots));
</script>

<Card title={kit('lobby.players', { count: members.length })}>
	<ul class="members">
		{#each members as member (member.id)}
			{@const removable = member.bot && hosting && bots !== null}
			<li class={{ member: true, away: member.away }}>
				<MemberFace {member} size={32} label={kit('avatar.label', { name: member.name })} />
				<span class="who">
					<span class="line">
						<span class="name"
							>{member.you ? kit('kit.you', { name: member.name }) : member.name}</span
						>
						{#if member.level !== null}
							<LevelChip
								text={kit('member.level', { level: member.level })}
								label={kit('member.levelLabel', { level: member.level })}
							/>
						{/if}
					</span>
					<span class="tags">
						{#if member.host}
							<span class="tag host"><Icon icon={ICONS.star} size={18} />{kit('member.host')}</span>
						{/if}
						{#if member.bot}
							<span class="tag bot">{kit('member.bot')}</span>
						{/if}
						{#if member.watching}
							<span class="tag watching">{kit('member.watching')}</span>
						{/if}
						{#if member.away}
							<span class="tag">{kit('member.away')}</span>
						{/if}
					</span>
				</span>
				{#if removable}
					<span class="drop">
						<IconButton
							icon={ICONS.close}
							label={kit('member.removeBot', { name: member.name })}
							onclick={() => onRemoveBot(member.id)}
						/>
					</span>
				{/if}
			</li>
		{/each}
	</ul>
	{#if withBots && bots?.watch}
		<p class="aside">{kit('lobby.botsWatch')}</p>
	{/if}
	{#if practice}
		<p class="practice"><Icon icon={ICONS.smartToy} size={16} />{kit('lobby.botsPractice')}</p>
	{/if}
	{#if hosting && bots?.more}
		<GameButton look="secondary" onclick={onAddBot}>{kit('lobby.addBot')}</GameButton>
	{/if}
</Card>

<style>
	.members {
		display: flex;
		flex-direction: column;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.member {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 48px;
	}

	.member.away {
		opacity: 0.45;
	}

	.who {
		display: flex;
		flex: 1;
		flex-wrap: wrap;
		align-items: center;
		gap: 2px 10px;
		min-width: 0;
	}

	/* The name, cut short where it doesn't fit, and the level always in view after it, 8px apart as
	   the production client's. */
	.line {
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
	}

	.name {
		overflow: hidden;
		font-size: 16px;
		font-weight: 600;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: 2px 10px;
	}

	.tag {
		display: inline-flex;
		align-items: center;
		gap: 2px;
		color: var(--kit-muted);
		font-size: 13px;
	}

	.host {
		color: var(--kit-yellow);
	}

	.bot,
	.watching {
		color: var(--kit-sky);
	}

	.drop {
		display: inline-flex;
		flex: none;
	}

	.aside {
		margin: 8px 0 0;
		color: var(--kit-muted);
		font-size: 14px;
	}

	/* The production client's: a bot's icon, then the words, muted. */
	.practice {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 6px 0 0;
		color: var(--kit-muted);
		font-size: 13px;
	}
</style>
