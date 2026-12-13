<script lang="ts">
	// Who's in the room, as a game's lobby lists them, bots included, as rows apart by a line: each
	// one's face and name, "(you)" for the player, their level's chip after it, and as chips whether
	// they host the room, with the host's crown, are a bot, watch or are away, the row faint while
	// they're away. For the host, a bot's row ends in a button that takes it out, where the room tells
	// its bots; a public room, which has no host, takes its own out, so there no row has one. Each
	// press is the lobby's to send: the room decides.
	import { Chip, LevelChip, MemberFace } from '@partydita/ui';
	import IconButton from './IconButton.svelte';
	import { ICONS } from './icons';
	import type { LobbyBots, LobbyMember } from './lobby';
	import type { KitTranslate } from './texts';

	let {
		kit,
		members,
		bots,
		keepsBots,
		onRemoveBot,
	}: {
		kit: KitTranslate;
		/** Who's in the room, in its order. */
		members: readonly LobbyMember[];
		/** The room's bots, or null while it tells none. */
		bots: LobbyBots | null;
		/**
		 * The room's bots are the player's to take out: they lead the lobby (`LobbySnapshot.mayStart`)
		 * of a room that isn't public, as its host. A public room takes its own out.
		 */
		keepsBots: boolean;
		/** Asks the room to take the bot with that id out. */
		onRemoveBot: (id: string) => void;
	} = $props();
</script>

<ul class="members">
	{#each members as member (member.id)}
		{@const removable = member.bot && keepsBots && bots !== null}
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
						<Chip text={kit('member.host')} icon="crown" />
					{/if}
					{#if member.bot}
						<Chip text={kit('member.bot')} />
					{/if}
					{#if member.watching}
						<Chip text={kit('member.watching')} />
					{/if}
					{#if member.away}
						<Chip text={kit('member.away')} />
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
		gap: var(--ui-space-3);
		min-height: var(--ui-size-row);
		border-bottom: var(--ui-size-divider) solid var(--ui-raised);
	}

	.member:last-child {
		border-bottom: 0;
	}

	.member.away {
		opacity: 0.45;
	}

	.who {
		display: flex;
		flex: 1;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-1) var(--ui-space-2);
		min-width: 0;
	}

	/* The name, cut short where it doesn't fit, and the level always in view after it. */
	.line {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		min-width: 0;
	}

	.name {
		overflow: hidden;
		font: var(--ui-text-body);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-1);
		margin-left: auto;
	}

	.drop {
		display: inline-flex;
		flex: none;
	}
</style>
