<script lang="ts">
	// The room the player is in, in Friends' sheet, under its head, which says the room's code and
	// holds "Leave" (Friends.svelte). Where the platform can invite, "Invite", the panel's main
	// action, and the room's QR code beside it; between them on a computer, where the platform
	// invites by the room's link, "Copy link", which copies it alone. In a public room, "Invite"
	// alone, which invites to the player's own room and takes them there (publicInvite.ts), waiting
	// out of reach while that room comes: the room's own link would bring friends among strangers.
	// Where Friends opened for the player to invite, "Invite" takes the focus as it first shows.
	// Right under it, "Join with a
	// code", the field for another room's code (CodeField.svelte), which moves the player there, or
	// asks first (roomMove.ts), and says under it why a code took them nowhere; it takes the focus
	// where Friends opened for a code. While a game runs, which one,
	// telling a player who only watches it that the game lets them in; back in the lobby, which game
	// was last and who won,
	// as its podium named them; and for everyone, the audience too, the night's standing, once anyone
	// scored, and the night's final as it comes. "In the room": each member in the room's order, on a
	// row with their
	// avatar and their rank's ring, their name, the host's crown, whether they stream, the mark of
	// Partydita's team where the room says they're on it, and under it,
	// in words, whether they're the player, host the room or are a bot, and how they are: away, only
	// watching the game running, or at the game table or about the plaza, as the plaza has them;
	// their level at the row's end. As the room's view and who's online say, on every change.
	// Another person's row opens their card, and the player's own their profile. In the lobby, the
	// host's row for a bot ends in a round button that takes it out, which says why when the room
	// doesn't. Beside "In the room", how many are in its audience, while anyone is, and always for
	// the host, whose count opens the audience's list. To a member, one card at a time: an invitation
	// to the community, after the night's awards, under the last game, or while the room waits for
	// players, under who's in it, each in one room per page until the device closes it; or, while it
	// waits, in that place, the Daily Trivia's card, whose button opens its screen. Then the ways to
	// other rooms: in a public room, and in a private room, to public rooms (OtherRooms.svelte). At its foot, the
	// ways to the community as links: joining it, and after a game, adding Partydita to the player's
	// own Discord server. Until the room lets the player in, it says they're getting in, over the room's
	// shape (RoomShape.svelte) while it has nothing of the room to show yet, and at the
	// door of a room where someone streams, it asks first, with "Join" and "Go back", which leaves at
	// once. A room that put them in its audience shows who's in it with nothing to open, and over
	// them, the audience's card; while a game runs, "Watch the game". A stay that's over, and won't
	// open the room again by itself, shows the room as it last was, under the pause over the whole
	// screen, which says why (roomPause.ts). An invite, or a copy of the link alone, says
	// when it copied, and shows the code to tell when it couldn't. A nickname or avatar the room
	// didn't take says so, with "Try again" where that can work. A screen reader reads each of them
	// as it changes.
	import type {
		InviteOutcome,
		Platform,
		RoomConnection,
		VersionCheck,
		WaitLook,
	} from '@partydita/core';
	import { createLobbyRequests } from '@partydita/game-kit/lobbyRequests';
	import { removeBot, ROOM_CODE_LENGTH, type RoomRef } from '@partydita/protocol';
	import {
		Avatar,
		Button,
		Chip,
		fadeIn,
		Icon,
		IconButton,
		LiveChip,
		TeamChip,
		Wait,
		type I18n,
	} from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import AudiencePlace from './AudiencePlace.svelte';
	import CodeField from './CodeField.svelte';
	import CommunityCard from './CommunityCard.svelte';
	import type { CommunityCards } from './communityCards';
	import CommunityLink from './CommunityLink.svelte';
	import type { CommunityLinks } from './communityLinks';
	import DailyCard from './daily/DailyCard.svelte';
	import type { DailyStatusStore } from './daily/dailyStatus';
	import { mayLead } from './gameHost/mayLead';
	import type { GameRegistry } from './gameHost/registry';
	import { inviteWords, linkWords, offersInvite } from './invites';
	import { choicesFor } from './memberMenu';
	import { lastResultOf, sayOutcome } from './lastResult';
	import NightLine from './NightLine.svelte';
	import OtherRooms from './OtherRooms.svelte';
	import type { PublicInvite } from './publicInvite';
	import type { PeopleWatch } from './publicPeople';
	import type { PublicWays } from './publicWays';
	import { nightStandingOf } from './nightStanding';
	import type { LastRoom } from './lastRoom';
	import LiveDoor from './LiveDoor.svelte';
	import { isMember, membersOf, statusOf, type Member } from './roomMembers';
	import { roomCard } from './roomCard';
	import type { RoomProfile } from './roomProfile';
	import type { RoomMove } from './roomMove';
	import RoomShape from './RoomShape.svelte';
	import type { Roster } from './roster';
	import type { Home } from './rooms';
	import { runningGame, sayGame } from './runningGame';

	let {
		i18n,
		room,
		connection,
		games,
		invite,
		copyLink,
		publicInvite,
		inviteFirst = false,
		codeFirst = false,
		profile,
		lastRoom,
		community,
		daily,
		roster,
		move,
		elsewhere,
		onMember,
		onProfile,
		onAudience,
		onQr,
		onLeaveNow,
		onDaily,
		onWatch,
		version,
		relaunch,
	}: {
		i18n: I18n;
		room: RoomRef;
		/** The stay in the room, which says how it goes and who's there. */
		connection: RoomConnection;
		/** The games this app has, which name the game running, or the last one. */
		games: GameRegistry;
		/**
		 * Invites friends to the room by its code, the platform's own way, where it has one. Called
		 * straight from the press, which a browser needs to share or copy.
		 */
		invite: ((code: string) => Promise<InviteOutcome>) | undefined;
		/**
		 * Copies the room's link alone, by its code, where the platform invites by that link, and
		 * settles with whether it did. Called straight from the press, as the invite is.
		 */
		copyLink: ((code: string) => Promise<boolean>) | undefined;
		/**
		 * How "Invite" goes from the room: from a public room, to the player's own, whose press takes
		 * them there, rather than `invite` to this room.
		 */
		publicInvite: Pick<PublicInvite, 'subscribe' | 'state' | 'go'>;
		/** Whether Friends opened for the player to invite: "Invite" takes the focus as it shows. */
		inviteFirst?: boolean;
		/** Whether Friends opened for a friend's room's code, whose field takes the focus. */
		codeFirst?: boolean;
		/** Whether the room took the player's own nickname and avatar, saved meanwhile. */
		profile: RoomProfile;
		/** The room as the stay last had it, for once it's over. */
		lastRoom: LastRoom;
		/** The ways to the community: its links, and its cards, which the device closes for good. */
		community: { readonly cards: CommunityCards; readonly links: CommunityLinks };
		/** Today's Daily Trivia, as the server last said it, which its card shows. */
		daily: Pick<DailyStatusStore, 'subscribe' | 'state'>;
		/**
		 * Who's in the room and at which table each sits, as the plaza has them: empty where it has
		 * nobody, as in the room's audience, which the room passes no walks.
		 */
		roster: Roster;
		/** A code typed for another room, which moves the player there, and where that stands. */
		move: Pick<RoomMove, 'subscribe' | 'state' | 'join'>;
		/**
		 * The ways to other rooms, from a public room or from a private room to public rooms, how many
		 * play in public rooms in each language, and where the player goes home.
		 */
		elsewhere: {
			readonly ways: Pick<PublicWays, 'subscribe' | 'state' | 'go'>;
			readonly people: PeopleWatch;
			readonly home: Home;
		};
		/** Opens the card of the member with that id. */
		onMember: (id: string) => void;
		/** Opens the player's own profile, from their own row. */
		onProfile: () => void;
		/** Opens the host's list of the room's audience, from its count. */
		onAudience: () => void;
		/** Opens the room's link as a QR code, beside "Invite". */
		onQr: () => void;
		/** Leaves the room at once: from its door, the player has no place there to give up. */
		onLeaveNow: () => void;
		/** Opens the Daily Trivia's screen, from its card. */
		onDaily: () => void;
		/**
		 * Takes the player in the room's audience to the game running, which they watch with no seat:
		 * left out while there's none of this app's to watch, or they're one of the room's members.
		 */
		onWatch?: (() => void) | undefined;
		/** Asked where the audience's card's code didn't come, whether a newer build took it away. */
		version: VersionCheck;
		/** The platform's way to leave this version for the newer one. */
		relaunch: Platform['relaunch'];
	} = $props();

	const id = $props.id();
	const stay = $derived(fromStore(connection));
	const note = $derived(fromStore(profile));
	const connecting = $derived(stay.current.phase === 'connecting');
	// At the door of a room where someone streams: who streams, for the player to say yes first.
	const door = $derived(stay.current.phase === 'door' ? stay.current.streamers : undefined);
	// Once the stay is over, and while it opens again, the room as it last was, so that the panel
	// doesn't empty under what it says.
	const snapshot = $derived('room' in stay.current ? stay.current.room : lastRoom.of(connection));
	// The room put the player in its audience, as when it's full: they're not one of its members, and
	// see who is with nothing to open. While the stay has the room, its card.
	const audience = $derived(snapshot !== undefined && !isMember(snapshot));
	const inAudience = $derived(
		'room' in stay.current && stay.current.room.audience !== undefined
			? stay.current.room
			: undefined,
	);
	const members = $derived(snapshot ? membersOf(snapshot) : []);
	// Whether each member the plaza has sits at a table: one it doesn't have, it says nothing of.
	const seated = $derived(new Map(roster.map((entry) => [entry.id, entry.table !== null])));
	const game = $derived(runningGame(snapshot, games));
	const last = $derived(audience ? undefined : lastResultOf(snapshot, games));
	const lastText = $derived(last ? sayOutcome(i18n, last.outcome) : '');
	const night = $derived(nightStandingOf(snapshot));
	const host = $derived(members.find((member) => member.host));
	// Whoever leads the room takes bots out in the lobby, where the room tells its bots, while the
	// stay is on: the host. A public room, which has no host, takes its own out.
	const dropsBots = $derived(
		snapshot !== undefined &&
			snapshot.view.public !== true &&
			mayLead(snapshot) &&
			stay.current.phase === 'in' &&
			snapshot.view.bots !== undefined,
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
	// Whether the player may invite friends, as the bar's Invite goes by too.
	const invites = $derived(offersInvite(stay.current.phase, snapshot));
	// From a public room, "Invite" goes to the player's own room, alone: this room's link, copied or
	// in its QR code, would bring friends among strangers.
	const inviteWay = $derived(fromStore(publicInvite));
	const toMine = $derived(inviteWay.current.kind !== 'here');
	// Where Friends opened for the player to invite, "Invite" takes the focus as it first shows.
	const focusInvite = (line: HTMLElement) => {
		if (untrack(() => inviteFirst)) line.querySelector('button')?.focus();
	};
	// How the last invite, or copy of the room's link, went, until the next press of either: the
	// platform's dialog and the share sheet say it themselves. An earlier press that settles
	// meanwhile says nothing.
	let invited = $state<
		| { readonly by: 'invite'; readonly outcome: InviteOutcome }
		| { readonly by: 'link'; readonly copied: boolean }
	>();
	const invitedText = $derived(
		invited?.by === 'link'
			? linkWords(i18n, invited.copied, room.code)
			: inviteWords(i18n, invited?.outcome, room.code),
	);
	let presses = 0;
	// Nothing awaited before either, so that the browser still counts the press.
	const inviteWith = (send: (code: string) => Promise<InviteOutcome>) => {
		const press = ++presses;
		invited = undefined;
		void send(room.code).then((outcome) => {
			if (press === presses) invited = { by: 'invite', outcome };
		});
	};
	const copyWith = (copy: (code: string) => Promise<boolean>) => {
		const press = ++presses;
		invited = undefined;
		void copy(room.code).then((copied) => {
			if (press === presses) invited = { by: 'link', copied };
		});
	};

	// The one card whose moment came, while the stay has the room: the Daily Trivia's, or an
	// invitation to the community, which shows in the first room it showed in since the page loaded,
	// until the device closes it.
	const cards = $derived(fromStore(community.cards));
	const today = $derived(fromStore(daily));
	const showing = $derived(
		'room' in stay.current
			? roomCard(stay.current.room, room.roomId, games, cards.current, today.current)
			: undefined,
	);
	const card = $derived(showing === 'daily' ? undefined : showing);
	$effect(() => {
		const shown = card;
		const roomId = room.roomId;
		untrack(() => {
			if (shown) community.cards.shown(shown, roomId);
		});
	});
	// The panel, where the focus goes as a card goes from under it, rather than to nowhere.
	let panel = $state<HTMLElement>();
	const doneWith = (done: NonNullable<typeof card>) => {
		community.cards.close(done);
		panel?.focus();
	};

	// The code typed for another room: whether its room is on its way, or the question asks, which
	// a press waits for, and why the last one took the player nowhere.
	const moving = $derived(fromStore(move));
	const codeError = $derived.by(() => {
		const now = moving.current;
		if (now.kind !== 'failed') return undefined;
		return now.failure === 'room.badCode'
			? i18n.t(now.failure, { length: ROOM_CODE_LENGTH })
			: i18n.t(now.failure);
	});

	// Getting in with nothing of the room to show yet, as on a first way in: the room's shape, the
	// same one that showed while the panel's code came, so it shows at once, and stays a least time;
	// then the panel fades in where it stood.
	const arriving = $derived(connecting && snapshot === undefined);
	let held = $state(untrack(() => arriving));
	const reveal = (look: WaitLook): void => {
		const was = held;
		held = look !== 'over';
		if (was && !held && panel) fadeIn(panel);
	};
</script>

<div bind:this={panel} class="panel" tabindex="-1">
	<!-- Each status there before what it says, so that a screen reader reads it as it shows. -->
	<p class={{ status: true, said: connecting && !held }} role="status">
		{connecting ? i18n.t('room.connecting') : ''}
	</p>
	<Wait waiting={arriving} shown onLook={reveal}>
		{#snippet shape()}
			<RoomShape />
		{/snippet}
	</Wait>
	{#if !held}
		<!-- At the door, it alone, as the boards draw it: the player isn't in the room yet. -->
		{#if door}
			<LiveDoor {i18n} streamers={door} onJoin={() => connection.join()} onBack={onLeaveNow} />
		{/if}
		{#if invite && invites}
			<div class="invite" {@attach focusInvite}>
				<Button
					wide
					icon="share"
					disabled={inviteWay.current.kind === 'coming'}
					onclick={() => (toMine ? publicInvite.go() : inviteWith(invite))}
				>
					{i18n.t('room.invite')}
				</Button>
				{#if !toMine}
					{#if copyLink}
						<div class="copy">
							<Button variant="secondary" icon="copy" onclick={() => copyWith(copyLink)}>
								{i18n.t('room.copyLink')}
							</Button>
						</div>
					{/if}
					<IconButton icon="qr" label={i18n.t('room.qr')} haspopup="dialog" onclick={onQr} />
				{/if}
			</div>
		{/if}
		<p class={{ status: true, said: invitedText !== '' }} role="status">{invitedText}</p>
		{#if !door}
			<CodeField
				{i18n}
				label={i18n.t('room.joinWithCode')}
				joining={moving.current.kind === 'finding'}
				waiting={moving.current.kind === 'asking'}
				error={codeError}
				first={codeFirst}
				onJoin={move.join}
			/>
		{/if}
		<div class={{ status: true, said: game !== undefined || last !== undefined }} role="status">
			{#if game || last}
				<div class="game">
					<span class="disc"><Icon name={game ? 'play' : 'trophy'} /></span>
					<p>
						{#if game}
							<span class="what">{i18n.t('room.gameOn', { game: sayGame(i18n, game.name) })}</span>
							{#if game.watching}
								<span class="how">{i18n.t('room.youWatch')}</span>
							{/if}
						{:else if last}
							<span class="what">{i18n.t('room.lastGame', { game: sayGame(i18n, last.game) })}</span
							>
							{#if lastText}
								<span class="how">{lastText}</span>
							{/if}
						{/if}
					</p>
				</div>
			{/if}
		</div>
		{#if night}
			<NightLine {i18n} standing={night} />
		{/if}
		{#if card === 'night'}
			{@render invitation(card)}
		{/if}
		{#if onWatch}
			<Button wide icon="eye" onclick={onWatch}>{i18n.t('audienceGame.watch')}</Button>
		{/if}
		{#if inAudience}
			<AudiencePlace {i18n} {connection} room={inAudience} {version} {relaunch} />
		{/if}
		{#if !door}
			<section class="people" aria-labelledby="{id}-people">
				<div class="heading">
					<h3 id="{id}-people">{i18n.t('room.members')}</h3>
					{#if crowd && crowdShown}
						{@const count = i18n.t('roomAudience.count', { count: crowd.count })}
						{#if hosting}
							<Button variant="secondary" small icon="eye" haspopup="dialog" onclick={onAudience}>
								{count}
							</Button>
						{:else}
							<Chip icon="eye" text={count} />
						{/if}
					{/if}
				</div>
				<ul class="members" aria-labelledby="{id}-people">
					{#each members as member (member.id)}
						<li>
							{#if !audience && (member.you || choicesFor(members, member).length > 0)}
								<button
									type="button"
									class="member"
									aria-haspopup="dialog"
									onclick={() => (member.you ? onProfile() : onMember(member.id))}
								>
									{@render who(member)}
									<span class="chevron"><Icon name="chevron" small /></span>
								</button>
							{:else}
								<div class={{ member: true, removable: member.bot && dropsBots }}>
									{@render who(member)}
									{#if member.bot && dropsBots}
										<IconButton
											icon="close"
											label={i18n.t('member.removeBot', { name: member.name })}
											onclick={() => botRequests.send('bots', () => removeBot(member.id))}
										/>
									{/if}
								</div>
							{/if}
						</li>
					{/each}
				</ul>
			</section>
		{/if}
		{#if card === 'waiting'}
			{@render invitation(card)}
		{/if}
		{#if showing === 'daily'}
			<DailyCard {i18n} status={daily} onPlay={onDaily} />
		{/if}
		{#if botNote}
			<div class="note" role="alert">
				<p>{i18n.t(botNote.kind === 'refused' ? botNote.text : 'lobby.noAnswer')}</p>
				{#if botNote.kind === 'unanswered'}
					<Button variant="secondary" small onclick={botRequests.retry}>
						{i18n.t('failure.retry')}
					</Button>
				{/if}
			</div>
		{/if}
		{#if note.current}
			<div class="note" role="alert">
				<p>{i18n.t(note.current.text)}</p>
				{#if 'retry' in note.current}
					<Button variant="secondary" small onclick={note.current.retry}>
						{i18n.t('failure.retry')}
					</Button>
				{/if}
			</div>
		{/if}
		{#if !door}
			<OtherRooms {i18n} ways={elsewhere.ways} people={elsewhere.people} home={elsewhere.home} />
			<div class="links">
				<!-- Discord's symbol, its mark when its holder gives none: it leads into Discord. -->
				<CommunityLink
					href={community.links.invite}
					open={community.links.open}
					label={i18n.t('community.join')}
				/>
				{#if last && community.links.install}
					<CommunityLink
						href={community.links.install}
						open={community.links.open}
						label={i18n.t('community.addToServer')}
					>
						{#snippet mark()}
							<Icon name="plus" small />
						{/snippet}
					</CommunityLink>
				{/if}
			</div>
		{/if}
	{/if}
</div>

<!-- A member's avatar, with their rank's ring, their name, the host's crown, whether they stream and
     whether they're on Partydita's team, what they are and how they are in words under it, and their
     level at the end. -->
{#snippet who(member: Member)}
	{@const says = statusOf(member, seated.get(member.id))}
	<span class={{ face: true, away: member.away }}>
		<Avatar id={member.id} nickname={member.name} avatar={member.avatar} size={40} />
	</span>
	<span class="words">
		<span class="line">
			<span class="name">{member.name}</span>
			{#if member.host}
				<span class="crown"><Icon name="crown" small /></span>
			{/if}
			{#if member.live}
				<LiveChip
					text={i18n.t('live.chip')}
					label={i18n.t('live.memberLabel', { name: member.name })}
				/>
			{/if}
			{#if member.team}
				<TeamChip text={i18n.t('team.chip')} label={i18n.t('team.label')} />
			{/if}
		</span>
		{#if says.length > 0}
			<span class="says">{says.map((key) => i18n.t(key)).join(' · ')}</span>
		{/if}
	</span>
	{#if member.level !== null}
		<Chip
			text={i18n.t('member.level', { level: member.level })}
			label={i18n.t('member.levelLabel', { level: member.level })}
		/>
	{/if}
{/snippet}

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
	/* One part under the other, a step apart. */
	.panel {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-4);
	}

	/* It takes the focus only as a card goes from under the focus, so that Tab goes on from it. */
	.panel:focus {
		outline: none;
	}

	/* A status with nothing to say stays for screen readers, out of the way, so that it takes no room
	   and no gap. */
	.status:not(.said) {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	p {
		margin: 0;
	}

	.status {
		font: var(--ui-text-body);
	}

	/* "Invite" taking the line, then on a computer "Copy link", and the QR code's round button at its
	   end. */
	.invite {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
	}

	/* "Copy link", on a computer alone: a phone keeps the line as it was, where Invite's share sheet,
	   or its copy where there's none, carries the link already. */
	.copy {
		display: none;
	}

	:global([data-layout='computer']) .copy {
		display: flex;
		flex: none;
	}

	/* The game running or the last one, in a disc, beside what it is and how it went. */
	.game {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
	}

	.disc {
		display: grid;
		flex: none;
		place-items: center;
		width: var(--ui-size-round);
		height: var(--ui-size-round);
		border-radius: 50%;
		background: var(--ui-raised);
		color: var(--ui-text);
	}

	.what,
	.how {
		display: block;
	}

	.what {
		font: var(--ui-text-subheading);
	}

	.how {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.note {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-2) var(--ui-space-3);
		font: var(--ui-text-body);
	}

	.people {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
	}

	/* "In the room", and the audience's count at its end. */
	.heading {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--ui-space-2);
		min-height: var(--ui-size-control-small);
	}

	h3 {
		margin: 0;
		font: var(--ui-text-subheading);
	}

	/* Who's in the room, a group of rows: each person on a row with a thin line under it. */
	.members {
		margin: 0;
		padding: 0;
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
		list-style: none;
	}

	.members li:not(:last-child) {
		border-bottom: var(--ui-size-divider) solid var(--ui-raised);
	}

	.member {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		width: 100%;
		min-height: var(--ui-size-row);
		margin: 0;
		padding: var(--ui-space-2) var(--ui-space-4);
		border: 0;
		border-radius: 0;
		background: transparent;
		color: var(--ui-text);
		font: var(--ui-text-option);
		text-align: start;
	}

	/* The group's corners, so that a ring or a mouse's shade on its first or last row follows them. */
	.members li:first-child .member {
		border-top-left-radius: var(--ui-radius-group);
		border-top-right-radius: var(--ui-radius-group);
	}

	.members li:last-child .member {
		border-bottom-left-radius: var(--ui-radius-group);
		border-bottom-right-radius: var(--ui-radius-group);
	}

	/* A bot the host may take out: the round button that does at the row's end. */
	.member.removable {
		padding-right: var(--ui-space-2);
	}

	button.member {
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		button.member:hover {
			background: rgb(var(--ui-sheet-rgb) / 50%);
		}
	}

	button.member:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (Button.svelte says how). */
	:global(html:not([data-gamepad])) button.member:focus:not(:focus-visible) {
		outline: none;
	}

	.face {
		display: flex;
		flex: none;
	}

	/* Away: their avatar faded, while the words under the name say so. */
	.face.away {
		filter: grayscale(1);
		opacity: 0.5;
	}

	/* Their name, cut short where the row ends, the crown and the live chip always in view after it,
	   and what they are and how they are under it. */
	.words {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.line {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		min-width: 0;
	}

	.name,
	.says {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.name {
		font: var(--ui-text-subheading);
	}

	.crown {
		display: flex;
		flex: none;
		color: var(--ui-primary);
	}

	.says {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.chevron {
		display: flex;
		flex: none;
		color: var(--ui-muted);
	}

	/* The ways to the community, one under the other, at the foot. */
	.links {
		display: flex;
		flex-direction: column;
	}
</style>
