<script lang="ts">
	// Who's in the room, as a game's lobby lists them, bots included: each one's face, their name,
	// and in words whether they're the player, host the room, are a bot, watch or are away. The
	// host's row for a bot ends in a button that takes it out, and "Add a bot" shows while one more
	// fits, both where the room tells its bots. Where bots don't play the game, a line says they'd
	// watch it. Each press is the lobby's to send: the room decides.
	import { Button, MemberFace } from '@partydita/ui';
	import type { LobbyBots, LobbyMember } from './lobby';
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

	const id = $props.id();
	const hosting = $derived(members.some((member) => member.host && member.you));
	const withBots = $derived(members.some((member) => member.bot));

	/** What a member's row says under their name, in words, so that no mark is told by its look alone. */
	const tagsOf = (member: LobbyMember) =>
		[
			member.you && kit('member.you'),
			member.host && kit('member.host'),
			member.bot && kit('member.bot'),
			member.watching && kit('member.watching'),
			member.away && kit('member.away'),
		].filter((tag) => tag !== false);
</script>

<section class="players" aria-labelledby="{id}-players">
	<h3 id="{id}-players">{kit('lobby.players')}</h3>
	<ul class="members">
		{#each members as member (member.id)}
			{@const tags = tagsOf(member)}
			{@const removable = member.bot && hosting && bots !== null}
			<li class={{ member: true, away: member.away, removable }}>
				<MemberFace {member} size={28} label={kit('avatar.label', { name: member.name })} />
				<span class="who">
					<span class="name">{member.name}</span>
					{#if tags.length > 0}
						<span class="tags">{tags.join(' · ')}</span>
					{/if}
				</span>
				{#if removable}
					<button
						type="button"
						class="drop"
						aria-label={kit('member.removeBot', { name: member.name })}
						onclick={() => onRemoveBot(member.id)}
					>
						<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
					</button>
				{/if}
			</li>
		{/each}
	</ul>
	{#if withBots && bots?.watch}
		<p class="aside">{kit('lobby.botsWatch')}</p>
	{/if}
	{#if hosting && bots?.more}
		<div class="add">
			<Button quiet onclick={onAddBot}>{kit('lobby.addBot')}</Button>
		</div>
	{/if}
</section>

<style>
	.players {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	h3 {
		margin: 0;
		font-size: 1rem;
	}

	p {
		margin: 0;
	}

	.members {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* A member: their face, and their name over what they are, on a pill, with the host's way to
	   take a bot out at its end. */
	.member {
		display: flex;
		align-items: center;
		gap: 8px;
		box-sizing: border-box;
		min-height: 44px;
		max-width: 100%;
		padding: 4px 12px 4px 6px;
		border-radius: 22px;
		background: rgb(255 255 255 / 10%);
	}

	.member.removable {
		padding-right: 0;
	}

	.who {
		display: flex;
		flex-direction: column;
		min-width: 0;
		line-height: 1.2;
	}

	.name,
	.tags {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.name {
		font-weight: 600;
	}

	.member.away .name {
		opacity: 0.7;
	}

	.tags {
		font-size: 0.75rem;
		opacity: 0.8;
	}

	.drop {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
		/* No double-tap zoom, so a tap acts at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		.drop:hover {
			background: rgb(255 255 255 / 15%);
		}
	}

	.drop:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .drop:focus:not(:focus-visible) {
		outline: none;
	}

	.drop svg {
		width: 18px;
		height: 18px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.aside {
		font-size: 0.875rem;
		opacity: 0.85;
	}

	.add {
		display: flex;
	}
</style>
