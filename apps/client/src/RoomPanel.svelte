<script lang="ts">
	// The room the player is in, over the plaza and out of its way: its code, big enough to read out
	// loud, Discord's mark, the way to the community, where the platform can invite, the room's QR
	// code and "Invite", and "Leave", which asks first. Under them, who's in the
	// room, which the player folds away and brings back: each member in the room's order, with their
	// avatar, their name, their level where the room knows it, and whether they host it, are away,
	// only watch the game running or are the player, as the room's view and who's online say on every
	// change. Another person's row opens their menu, and the player's own opens their profile. A
	// bot's row says it's a bot, and in the lobby,
	// the host's ends in a button that takes it out, which says why when the room doesn't. While a game runs, it says which, and tells
	// a player who only watches it that the game lets them in; back in the lobby, which game was last
	// and who won, as its podium named them, with the link that adds Partydita to the player's own
	// Discord server. To a member, one invitation to the community at a time: after the night's
	// awards, under the last game, and while the room waits for players, under who's in it, each in
	// one room per page until the device closes it; and while it waits, under that one, the Daily
	// Trivia's card, whose button opens its screen. Until the room lets the player in, it
	// says they're getting in, and at the door of a room where someone streams, it asks first, with
	// "Join" and "Go back", which leaves at once. A room that put them in its audience shows who's in
	// it with nothing to open, the list taking the focus itself where it scrolls, and under them, the audience's card, with "Leave" alone, which leaves
	// at once too. While anyone in the room streams, its
	// mark over the code says the room is live, and the streamer's row says they are, after their
	// name. Under who's in the room, folded away with them, how many are in its audience, while
	// anyone is, and always for the host, whose count opens the audience's list. To someone in the
	// audience, while a game runs, it says which, with "Watch the game".
	// A stay that's over, and won't open the room again by itself, says why, with "Play here" where
	// another tab or device took over, or "Try again", and the room as it last was. An invite says
	// when it copied the room's link, and shows the code to tell when it couldn't. A nickname or
	// avatar the room didn't take says so, with "Try again" where that can work. A screen reader
	// reads each of them as it changes. On a screen too short for all of it, what's under the first
	// line scrolls.
	import type { InviteOutcome, RoomConnection } from '@partydita/core';
	import { createLobbyRequests } from '@partydita/game-kit/lobbyRequests';
	import { removeBot, type RoomRef } from '@partydita/protocol';
	import {
		Button,
		LevelChip,
		LiveChip,
		MemberFace,
		reachWhileScrolling,
		type I18n,
	} from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import AudienceIcon from './AudienceIcon.svelte';
	import AudiencePlace from './AudiencePlace.svelte';
	import CommunityCard from './CommunityCard.svelte';
	import { cardToShow, dueCards, type CommunityCards } from './communityCards';
	import CommunityLink from './CommunityLink.svelte';
	import { followLink, type CommunityLinks } from './communityLinks';
	import DailyCard from './daily/DailyCard.svelte';
	import { showsDailyIn } from './daily/dailyInRoom';
	import type { DailyStatusStore } from './daily/dailyStatus';
	import type { GameRegistry } from './gameHost/registry';
	import { choicesFor } from './memberMenu';
	import { lastResultOf, sayOutcome } from './lastResult';
	import type { LastRoom } from './lastRoom';
	import { isLive } from './liveRoom';
	import type { Menu } from './menu';
	import LiveDoor from './LiveDoor.svelte';
	import { DISCORD_SYMBOL } from './marks/marks';
	import { isMember, membersOf, tagsOf } from './roomMembers';
	import type { RoomProfile } from './roomProfile';
	import { stayEnd } from './rooms';
	import { runningGame, sayGame } from './runningGame';

	let {
		i18n,
		room,
		connection,
		games,
		unfolded,
		invite,
		profile,
		lastRoom,
		community,
		daily,
		onMember,
		onProfile,
		onAudience,
		onQr,
		onLeave,
		onLeaveNow,
		onDaily,
		onWatch,
	}: {
		i18n: I18n;
		room: RoomRef;
		/** The stay in the room, which says how it goes and who's there. */
		connection: RoomConnection;
		/** The games this app has, which name the game running, or the last one. */
		games: GameRegistry;
		/** Whether who's in the room shows: the player folds it away and brings it back. */
		unfolded: Pick<Menu, 'subscribe' | 'setOpen'>;
		/**
		 * Invites friends to the room by its code, the platform's own way, where it has one. Called
		 * straight from the press, which a browser needs to share or copy.
		 */
		invite: ((code: string) => Promise<InviteOutcome>) | undefined;
		/** Whether the room took the player's own nickname and avatar, saved meanwhile. */
		profile: RoomProfile;
		/** The room as the stay last had it, for once it's over. */
		lastRoom: LastRoom;
		/** The ways to the community: its links, and its cards, which the device closes for good. */
		community: { readonly cards: CommunityCards; readonly links: CommunityLinks };
		/** Today's Daily Trivia, as the server last said it, which its card shows. */
		daily: Pick<DailyStatusStore, 'subscribe' | 'state'>;
		/** Opens the menu of the member with that id. */
		onMember: (id: string) => void;
		/** Opens the player's own profile, from their own row. */
		onProfile: () => void;
		/** Opens the host's list of the room's audience, from its count. */
		onAudience: () => void;
		/** Opens the room's link as a QR code, beside "Invite". */
		onQr: () => void;
		/** Asks whether to leave the room. */
		onLeave: () => void;
		/**
		 * Leaves the room at once: from its audience, or from its door, the player has no place there
		 * to give up.
		 */
		onLeaveNow: () => void;
		/** Opens the Daily Trivia's screen, from its card. */
		onDaily: () => void;
		/**
		 * Takes the player in the room's audience to the game running, which they watch with no seat:
		 * left out while there's none of this app's to watch, or they're one of the room's members.
		 */
		onWatch?: (() => void) | undefined;
	} = $props();

	const id = $props.id();
	const stay = $derived(fromStore(connection));
	const open = $derived(fromStore(unfolded));
	const note = $derived(fromStore(profile));
	const connecting = $derived(stay.current.phase === 'connecting');
	// At the door of a room where someone streams: who streams, for the player to say yes first.
	const door = $derived(stay.current.phase === 'door' ? stay.current.streamers : undefined);
	// Once the stay is over, and while it opens again, the room as it last was, so that the panel
	// doesn't empty under what it says.
	const snapshot = $derived('room' in stay.current ? stay.current.room : lastRoom.of(connection));
	// Why the stay is over, where the panel says it, with the press that opens the room again.
	const stopped = $derived.by(() => {
		const outcome = stay.current.phase === 'out' ? stayEnd(stay.current.exit) : undefined;
		return outcome?.kind === 'stopped' ? outcome : undefined;
	});
	// The room put the player in its audience, as when it's full: they're not one of its members, and
	// see who is with nothing to open. While the stay has the room, its card.
	const audience = $derived(snapshot !== undefined && !isMember(snapshot));
	const inAudience = $derived(
		'room' in stay.current && stay.current.room.audience !== undefined
			? stay.current.room
			: undefined,
	);
	const members = $derived(snapshot ? membersOf(snapshot) : []);
	const game = $derived(runningGame(snapshot, games));
	const last = $derived(audience ? undefined : lastResultOf(snapshot, games));
	// Live while anyone in it streams, for the audience too.
	const live = $derived(isLive(snapshot));
	const lastText = $derived(last ? sayOutcome(i18n, last.outcome) : '');
	const host = $derived(members.find((member) => member.host));
	// The host takes bots out in the lobby, where the room tells its bots, while the stay is on.
	const dropsBots = $derived(
		host?.you === true && stay.current.phase === 'in' && snapshot?.view.bots !== undefined,
	);
	// Taking a bot out, which the room decides on, and why it didn't, until the next one.
	const botRequests = untrack(() =>
		createLobbyRequests<'bots'>((action) => connection.act(action)),
	);
	const botAsk = fromStore(botRequests);
	const botNote = $derived(botAsk.current.note);
	// The room's audience: how many are in it, which everyone sees while anyone is, and the host
	// always, as the way to its list.
	const crowd = $derived(snapshot?.view.audience);
	const hosting = $derived(host?.you === true);
	const crowdShown = $derived(crowd !== undefined && (hosting || crowd.count > 0));
	// How the last invite went, until the next one: the platform's dialog and the share sheet say
	// it themselves.
	let invited = $state<InviteOutcome>();
	const invitedText = $derived(
		invited === 'copied'
			? i18n.t('room.inviteCopied')
			: invited === 'failed'
				? i18n.t('room.inviteFailed', { code: room.code })
				: '',
	);

	// Folded away with the focus on a member, or on the audience's count, as B and Escape fold it,
	// the focus goes to the fold rather than to nowhere.
	const keepFocus = (shown: boolean) => (list: HTMLElement) => {
		if (shown || !list.contains(document.activeElement)) return;
		document.querySelector<HTMLElement>(`[aria-controls~="${list.id}"]`)?.focus();
	};

	const inviteWith = (send: (code: string) => Promise<InviteOutcome>) => {
		invited = undefined;
		// Nothing awaited before it, so that the browser still counts the press.
		void send(room.code).then((outcome) => (invited = outcome));
	};

	// The invitation to the community whose moment came, while the stay has the room: one card at a
	// time, in the first room it showed in since the page loaded, until the device closes it.
	const cards = $derived(fromStore(community.cards));
	const card = $derived(
		cardToShow(
			'room' in stay.current ? dueCards(stay.current.room, games) : [],
			room.roomId,
			cards.current,
		),
	);
	$effect(() => {
		const shown = card;
		const roomId = room.roomId;
		untrack(() => {
			if (shown) community.cards.shown(shown, roomId);
		});
	});
	// The Daily Trivia's card, while the stay has the room and it waits for players.
	const dailyShown = $derived('room' in stay.current && showsDailyIn(stay.current.room));
	// The fold, where the focus goes as a card goes from under it.
	let fold = $state<HTMLButtonElement>();
	const doneWith = (done: NonNullable<typeof card>) => {
		community.cards.close(done);
		fold?.focus();
	};
</script>

<section class="panel" aria-labelledby="{id}-name">
	<div class="top">
		<h2 id="{id}-name">
			<span class={{ label: true, hidden: live }}>{i18n.t('room.label')}</span>
			<span class="code">{room.code}</span>
			{#if live}
				<span class="mark">
					<LiveChip text={i18n.t('live.chip')} label={i18n.t('live.roomLabel')} />
				</span>
			{/if}
		</h2>
		<button
			bind:this={fold}
			type="button"
			class="toggle"
			aria-expanded={open.current}
			aria-controls="{id}-members {id}-audience"
			onclick={() => unfolded.setOpen(!open.current)}
		>
			<svg viewBox="0 0 24 24" aria-hidden="true">
				<circle cx="9" cy="8" r="3.5" />
				<path d="M2.5 20c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5" />
				<path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 13.8c2.1.8 3.5 3 3.5 6.2" />
			</svg>
			<span class="count">{members.length}</span>
			<svg class={{ chevron: true, up: open.current }} viewBox="0 0 24 24" aria-hidden="true">
				<path d="M6 9l6 6 6-6" />
			</svg>
			<span class="hidden">
				{i18n.t(open.current ? 'room.hideMembers' : 'room.showMembers')}
			</span>
		</button>
		<div class="actions">
			<a
				class="community"
				href={community.links.invite}
				target="_blank"
				rel="noopener"
				aria-label={i18n.t('community.join')}
				onclick={(event) => followLink(event, community.links.invite, community.links.open)}
			>
				<img src={DISCORD_SYMBOL} alt="" />
			</a>
			{#if invite && !audience}
				<button
					type="button"
					class="qr"
					aria-label={i18n.t('room.qr')}
					aria-haspopup="dialog"
					onclick={onQr}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<rect class="finder" x="3" y="3" width="5" height="5" rx="1" />
						<rect class="finder" x="16" y="3" width="5" height="5" rx="1" />
						<rect class="finder" x="3" y="16" width="5" height="5" rx="1" />
						<path
							d="M13 13h3v3h-3zM18.5 13h2.5v3h-2.5zM15.5 15.75h3v2.75h-3zM13 18.5h3v2.5h-3zM18.5 18.5h2.5v2.5h-2.5z"
						/>
					</svg>
				</button>
				<Button onclick={() => inviteWith(invite)}>{i18n.t('room.invite')}</Button>
			{/if}
			<Button quiet onclick={audience ? onLeaveNow : onLeave}>{i18n.t('room.leave')}</Button>
		</div>
	</div>
	<div class="body">
		<!-- Each there before what it says, so that a screen reader reads it as it shows. -->
		<p class={{ status: true, said: connecting }} role="status">
			{connecting ? i18n.t('room.connecting') : ''}
		</p>
		{#if door}
			<LiveDoor {i18n} streamers={door} onJoin={() => connection.join()} onBack={onLeaveNow} />
		{/if}
		<p class={{ status: true, said: game !== undefined || last !== undefined }} role="status">
			{#if game}
				<span class="game">{i18n.t('room.gameOn', { game: sayGame(i18n, game.name) })}</span>
				{#if game.watching}
					<span class="watch">{i18n.t('room.youWatch')}</span>
				{/if}
			{:else if last}
				<span class="game">{i18n.t('room.lastGame', { game: sayGame(i18n, last.game) })}</span>
				{#if lastText}
					<span class="last">{lastText}</span>
				{/if}
			{/if}
		</p>
		{#if last && community.links.install}
			<CommunityLink
				href={community.links.install}
				open={community.links.open}
				label={i18n.t('community.addToServer')}
			/>
		{/if}
		{#if card === 'night'}
			{@render invitation(card)}
		{/if}
		{#if onWatch}
			<div class="way">
				<Button onclick={onWatch}>{i18n.t('audienceGame.watch')}</Button>
			</div>
		{/if}
		<p class={{ status: true, said: invitedText !== '' }} role="status">{invitedText}</p>
		{#if stopped}
			<div class="note" role="alert">
				<p>{i18n.t(stopped.text)}</p>
				<Button onclick={() => connection.retry()}>{i18n.t(stopped.again)}</Button>
			</div>
		{/if}
		<ul
			id="{id}-members"
			class="members"
			aria-label={i18n.t('room.members')}
			hidden={!open.current}
			{@attach keepFocus(open.current)}
			{@attach reachWhileScrolling}
		>
			{#each members as member (member.id)}
				{@const tags = tagsOf(member)}
				<li>
					{#snippet who()}
						<MemberFace {member} size={32} label={i18n.t('avatar.label', { name: member.name })} />
						<span class="who">
							<span class="line">
								<span class="name">{member.name}</span>
								{#if member.level !== null}
									<LevelChip
										text={i18n.t('member.level', { level: member.level })}
										label={i18n.t('member.levelLabel', { level: member.level })}
									/>
								{/if}
								{#if member.live}
									<LiveChip
										text={i18n.t('live.chip')}
										label={i18n.t('live.memberLabel', { name: member.name })}
									/>
								{/if}
							</span>
							{#if tags.length > 0}
								<span class="tags">{tags.map((tag) => i18n.t(tag)).join(' · ')}</span>
							{/if}
						</span>
					{/snippet}
					{#if !audience && (member.you || choicesFor(members, member).length > 0)}
						<button
							type="button"
							class={{ member: true, away: member.away, live: member.live }}
							aria-haspopup="dialog"
							onclick={() => (member.you ? onProfile() : onMember(member.id))}
						>
							{@render who()}
						</button>
					{:else}
						<span class={{ member: true, away: member.away, removable: member.bot && dropsBots }}>
							{@render who()}
							{#if member.bot && dropsBots}
								<button
									type="button"
									class="drop"
									aria-label={i18n.t('member.removeBot', { name: member.name })}
									onclick={() => botRequests.send('bots', () => removeBot(member.id))}
								>
									<svg viewBox="0 0 24 24" aria-hidden="true">
										<path d="M6 6l12 12M18 6L6 18" />
									</svg>
								</button>
							{/if}
						</span>
					{/if}
				</li>
			{/each}
		</ul>
		<div
			id="{id}-audience"
			class="crowd"
			hidden={!crowdShown || !open.current}
			{@attach keepFocus(open.current)}
		>
			{#if crowd && crowdShown}
				{#snippet count()}
					<span class="face"><AudienceIcon size={20} /></span>
					<span class="name">{i18n.t('roomAudience.count', { count: crowd.count })}</span>
				{/snippet}
				{#if hosting}
					<button type="button" class="member" aria-haspopup="dialog" onclick={onAudience}>
						{@render count()}
					</button>
				{:else}
					<span class="member">{@render count()}</span>
				{/if}
			{/if}
		</div>
		{#if card === 'waiting'}
			{@render invitation(card)}
		{/if}
		{#if dailyShown}
			<DailyCard {i18n} status={daily} nested onPlay={onDaily} />
		{/if}
		{#if inAudience}
			<AudiencePlace {i18n} {connection} room={inAudience} />
		{/if}
		{#if botNote}
			<div class="note" role="alert">
				<p>{i18n.t(botNote.kind === 'refused' ? botNote.text : 'lobby.noAnswer')}</p>
				{#if botNote.kind === 'unanswered'}
					<Button quiet onclick={botRequests.retry}>{i18n.t('failure.retry')}</Button>
				{/if}
			</div>
		{/if}
		{#if note.current}
			<div class="note" role="alert">
				<p>{i18n.t(note.current.text)}</p>
				{#if 'retry' in note.current}
					<Button quiet onclick={note.current.retry}>{i18n.t('failure.retry')}</Button>
				{/if}
			</div>
		{/if}
	</div>
</section>

<!-- After the night, under the last game; while the room waits, under who's in it. -->
{#snippet invitation(shown: NonNullable<typeof card>)}
	<CommunityCard
		{i18n}
		card={shown}
		invite={community.links.invite}
		open={community.links.open}
		onDone={() => doneWith(shown)}
	/>
{/snippet}

<style>
	/* In the plaza's ink, over it and under the screen's bar, and short enough to leave the player in
	   view on a phone in portrait: the code, the fold and the buttons on one line, and who's in the
	   room on one line under them, which scrolls sideways where they don't fit. No taller than the
	   screen leaves it, where its first line stays and what's under it scrolls. */
	.panel {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		min-height: 0;
		max-width: 560px;
		margin: 8px auto 0;
		padding: 6px 8px 6px 14px;
		border-radius: 16px;
		background: rgb(29 20 64 / 88%);
		color: #fff;
		filter: drop-shadow(0 2px 6px rgb(0 0 0 / 35%));
	}

	/* On one line where it fits: from 440px wide for a member, and on every phone in the audience,
	   which has neither the QR code nor "Invite". */
	.top {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
	}

	/* The code, big and set apart letter by letter, to read out loud. */
	h2 {
		display: flex;
		flex-direction: column;
		margin: 0;
		line-height: 1.1;
	}

	.label {
		font-size: 0.6875rem;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		opacity: 0.8;
	}

	/* While the room is live, its mark over the code, in the label's place, which screen readers
	   still hear: narrower than the code in English and Spanish, so that the line keeps its width,
	   and no taller than the buttons beside it. */
	.mark {
		display: flex;
		order: -1;
	}

	.code {
		font:
			700 1.375rem ui-monospace,
			'SFMono-Regular',
			Menlo,
			Consolas,
			monospace;
		letter-spacing: 0.15em;
	}

	/* How many are in the room and which way it folds, finger-sized. It takes what's left of the
	   line, and pushes the buttons to its end. */
	.toggle {
		display: flex;
		align-items: center;
		gap: 2px;
		min-width: 44px;
		min-height: 44px;
		margin-right: auto;
		padding: 0 6px 0 8px;
		border: 0;
		border-radius: 999px;
		background: rgb(255 255 255 / 10%);
		color: inherit;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		/* No double-tap zoom, so a tap folds it at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		.toggle:hover {
			background: rgb(255 255 255 / 22%);
		}
	}

	.toggle:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .toggle:focus:not(:focus-visible) {
		outline: none;
	}

	.toggle svg {
		width: 20px;
		height: 20px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.toggle .chevron {
		width: 16px;
		height: 16px;
		transition: transform 0.2s ease-out;
	}

	.chevron.up {
		transform: rotate(180deg);
	}

	@media (prefers-reduced-motion: reduce) {
		.chevron {
			transition: none;
		}
	}

	/* Where the line can't hold them, as a member's on a phone, the buttons go together to a second
	   line, at its end. */
	.actions {
		display: flex;
		gap: 6px;
		margin-left: auto;
	}

	/* Narrower than the screens' other buttons, to keep the line. */
	.actions :global(button) {
		padding: 0 14px;
	}

	/* The way to the community: Discord's white symbol, 22 px wide at its own 1.32:1, on a round,
	   finger-sized button as faint as the fold. And beside "Invite", the room's QR code, its glyph
	   as wide, on the same button. */
	.community,
	.qr {
		display: grid;
		flex: none;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		background: rgb(255 255 255 / 10%);
		/* No double-tap zoom, so a tap opens it at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.community img {
		width: 22px;
		height: 16.7px;
	}

	/* None of the line's other buttons' padding, which would push the glyph off its middle. */
	.actions .qr {
		padding: 0;
		border: 0;
		color: inherit;
		cursor: pointer;
	}

	.qr svg {
		width: 22px;
		height: 22px;
		fill: currentColor;
	}

	.qr .finder {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
	}

	@media (hover: hover) {
		.community:hover,
		.qr:hover {
			background: rgb(255 255 255 / 22%);
		}
	}

	.community:focus,
	.qr:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	:global(html:not([data-gamepad])) .community:focus:not(:focus-visible),
	:global(html:not([data-gamepad])) .qr:focus:not(:focus-visible) {
		outline: none;
	}

	/* Everything under the first line, out to the panel's edges, so that it scrolls over the whole
	   width, with room for each focus ring, and only where it doesn't fit. A control the focus
	   scrolls to, coming down, leaves some of what's under it in view, as the line that says more
	   about it. */
	.body {
		min-height: 0;
		margin: 0 -8px -6px -14px;
		padding: 0 8px 6px 14px;
		overflow-y: auto;
		overscroll-behavior: contain;
		scroll-padding-block: 8px 25%;
		scrollbar-width: thin;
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

	/* Each part apart from the one before by margins, so that an empty one, as a status with nothing
	   to say, takes no room. */
	.status,
	.note p {
		margin: 0;
		font-size: 0.875rem;
	}

	.status.said {
		margin-top: 4px;
	}

	/* The game running, and under it, to a player who only watches, when they'll join; or the last
	   game, and under it, who won. */
	.status .game,
	.status .watch,
	.status .last {
		display: block;
	}

	.status .game {
		font-weight: 600;
	}

	/* The way to the game for the audience, under its name. */
	.way {
		margin-top: 6px;
	}

	.members {
		display: flex;
		gap: 6px;
		margin: 6px -8px 0 -14px;
		padding: 2px 8px 4px 14px;
		overflow-x: auto;
		/* A member the focus goes to comes whole into view: the browser leaves one that only peeks
		   into the padding where it is, as a third member on a phone 320px wide. */
		scroll-padding-inline: 14px 8px;
		list-style: none;
		scrollbar-width: thin;
		/* A vertical swipe on it scrolls the panel, where the panel doesn't fit. */
		touch-action: pan-x pan-y;
		overscroll-behavior-x: contain;
	}

	/* A wide and tall screen has room for every member: they go on as many lines as they need. */
	@media (min-width: 600px) and (min-height: 600px) {
		.members {
			flex-wrap: wrap;
			max-height: 156px;
			overflow-y: auto;
			touch-action: auto;
		}
	}

	.members[hidden] {
		display: none;
	}

	/* Where it takes the focus itself, as in the audience, whose members are no buttons. */
	.members:focus {
		outline: 3px solid #0b62d6;
		outline-offset: -3px;
	}

	:global(html:not([data-gamepad])) .members:focus:not(:focus-visible) {
		outline: none;
	}

	.members li {
		display: flex;
		flex: none;
	}

	/* A member: their face, and their name over what they are, on a finger-sized pill. */
	.member {
		display: flex;
		align-items: center;
		gap: 8px;
		box-sizing: border-box;
		min-height: 44px;
		max-width: 12em;
		padding: 4px 12px 4px 6px;
		border: 0;
		border-radius: 999px;
		background: rgb(255 255 255 / 10%);
		color: inherit;
		font: inherit;
		text-align: start;
	}

	/* A streamer's pill grows by their LIVE chip, so that it doesn't cut their name shorter. */
	.member.live {
		max-width: 16em;
	}

	button.member {
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		button.member:hover {
			background: rgb(255 255 255 / 22%);
		}
	}

	button.member:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	:global(html:not([data-gamepad])) button.member:focus:not(:focus-visible) {
		outline: none;
	}

	.who {
		display: flex;
		flex-direction: column;
		min-width: 0;
		line-height: 1.2;
	}

	/* The name, cut short where the pill ends, and the level always in view after it, on a line no
	   taller than the name's, so that the row doesn't grow. */
	.line {
		display: flex;
		align-items: center;
		gap: 6px;
		min-width: 0;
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

	/* A bot the host may take out: its pill ends in the round button that does. */
	.member.removable {
		padding-right: 0;
	}

	.drop {
		display: grid;
		flex: none;
		place-items: center;
		width: 44px;
		height: 44px;
		margin: -4px 0;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: inherit;
		cursor: pointer;
		/* No double-tap zoom, so a tap acts at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		.drop:hover {
			background: rgb(255 255 255 / 22%);
		}
	}

	.drop:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	:global(html:not([data-gamepad])) .drop:focus:not(:focus-visible) {
		outline: none;
	}

	.drop svg {
		width: 16px;
		height: 16px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.5;
		stroke-linecap: round;
	}

	.tags {
		font-size: 0.75rem;
		opacity: 0.8;
	}

	/* How many are in the room's audience, on a pill as a member's, its face the audience's icon. */
	.crowd {
		display: flex;
		margin-top: 6px;
	}

	.crowd[hidden] {
		display: none;
	}

	.crowd .face {
		display: grid;
		flex: none;
		place-items: center;
		width: 32px;
		height: 32px;
		border-radius: 50%;
		background: rgb(255 255 255 / 14%);
	}

	.note {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 12px;
		margin-top: 4px;
	}
</style>
