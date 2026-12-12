<script lang="ts" module>
	// The 2D plaza, where the 3D one doesn't show, on the sky: the brand's logo; its table as a card,
	// drawn with who sits at it round it, named, and "Sit at the game table", which sits the player
	// at it as a tap on the 3D table does; a note on why it's flat, with the way back to 3D as a link
	// where there is one; and, in a room, who's there and where each one is, so that nobody the 3D
	// plaza would draw is missing here, with the game running and who only watches it, the mark of
	// Partydita's team by the name of those on it, as over them in 3D, the host's crown on their face
	// where 3D crowns their name, with "Host" in words under it, and the phrase each one says,
	// by their name, for as long as it shows over them in 3D. All of it between the row at the top
	// and the bar at the foot, which it leaves clear, the Daily Trivia's card with it: the table's
	// drawing shrinks so that the logo, the table and the note fit between them, as far as it can,
	// and what's under them scrolls.

	/**
	 * Why the plaza is flat: the device can't draw the 3D one, the player turned it off, or it was
	 * too slow and hid itself.
	 */
	export type Flat = 'unavailable' | 'off' | 'tooSlow';
</script>

<script lang="ts">
	import type { MessageKey } from '@partydita/core';
	import { namesList } from '@partydita/game-kit/names';
	import type { TableId } from '@partydita/plaza';
	import { Button, Icon, MemberFace, TeamChip, zoomOf, type I18n } from '@partydita/ui';
	import type { Attachment } from 'svelte/attachments';
	import Logo from './logo/Logo.svelte';
	import { PHRASE_WORDS, type Said } from './plazaMoments';
	import type { Roster, RosterEntry } from './roster';
	import { roundTable, seatedAt, seatSpots } from './tableSeats';
	import { TABLES } from './tables';

	let {
		i18n,
		bar,
		foot,
		why,
		members,
		said = new Map(),
		game,
		onSit,
		onShow,
	}: {
		i18n: I18n;
		/** How much of its top, in pixels, the screen's chip, gear and notices cover: it's left as sky. */
		bar: number;
		/** How much of its foot, in pixels, the screen's bar and the card over it cover, left clear too. */
		foot: number;
		why: Flat;
		/** Who's in the room, in its order, and where each one is: none in no room. */
		members: Roster;
		/** The phrase each one says now, by their id. */
		said?: Said;
		/** The game running in the room, by its name in the language on screen, if any. */
		game?: string | undefined;
		onSit: (table: TableId) => void;
		/** Brings the 3D plaza back, where it can come back. */
		onShow?: (() => void) | undefined;
	} = $props();

	const NOTES = {
		unavailable: 'plaza.unavailable',
		off: 'plaza.off',
		tooSlow: 'plaza.tooSlow',
	} as const satisfies Record<Flat, MessageKey>;

	const id = $props.id();

	// The table's drawing: its side in CSS pixels, at most and at least, and, in shares of it, how far
	// each seat is from its middle and how big a seat is. Within those, as wide as the card, and as
	// tall as what the row at the top and the foot leave the logo, the table and the note.
	const SIDE = 250;
	const LEAST = 120;
	const RADIUS = 0.42;
	const SEAT = 0.16;
	const FACE = Math.round(SIDE * SEAT);

	// The drawing's side as it's laid out, and what the logo, the table and the note take besides the
	// drawings, from the browser's resize observer, never measured as they mount: the faces round the
	// table shrink with the drawing, which leaves room for the rest. In their own pixels, where the
	// boxes read off the screen are in the screen's.
	let side = $state(SIDE);
	let rest = $state(0);
	const measure: Attachment<HTMLElement> = (first) => {
		const observer = new ResizeObserver(() => {
			const drawings = [...first.querySelectorAll<HTMLElement>('[data-drawing]')];
			const zoom = zoomOf(first);
			const sides = drawings.map((drawing) => drawing.getBoundingClientRect().width / zoom);
			const drawn = sides.reduce((sum, each) => sum + each, 0);
			const besides = Math.round(first.getBoundingClientRect().height / zoom - drawn);
			// Only on a whole pixel's change, so that a fraction never moves it back and forth.
			if (Math.abs(besides - rest) >= 1) rest = besides;
			const now = sides[0];
			if (now !== undefined && now > 0 && Math.abs(now - side) >= 1) side = now;
		});
		observer.observe(first);
		return () => observer.disconnect();
	};
	const face = $derived(Math.min(FACE, Math.round(side * SEAT)));

	const nameOf = (member: RosterEntry) =>
		member.you ? i18n.t('plaza.you', { name: member.name }) : member.name;

	// Their face wears the host's crown only where their name over them in 3D does.
	const crowned = (member: RosterEntry) => ({ ...member, host: member.crown });

	const whoSits = (table: TableId) => {
		const seated = seatedAt(members, table);
		return seated.length === 0
			? i18n.t('plaza.nobody')
			: namesList(seated.map(nameOf), i18n.t('plaza.and'));
	};
</script>

<section
	class="plaza"
	style:padding-top="{bar}px"
	style:--top="{bar}px"
	style:--foot="{foot}px"
	style:--side="{SIDE}px"
	style:--least="{LEAST}px"
	style:--rest="{rest}px"
>
	<div class="column">
		<div class="first" {@attach measure}>
			<div class="brand"><Logo {i18n} /></div>
			{#each TABLES as table (table)}
				{@const round = roundTable(members, table)}
				{@const spots = seatSpots(round.length, RADIUS)}
				<div class="table">
					<div class="drawing" data-drawing aria-hidden="true">
						<span class="top"></span>
						{#each round as member, i (member.id)}
							<span
								class={{ seat: true, you: member.you }}
								style:left="{(spots[i]?.x ?? 0.5) * 100}%"
								style:top="{(spots[i]?.y ?? 0.5) * 100}%"
							>
								<MemberFace member={crowned(member)} size={face} label={member.name} />
							</span>
						{/each}
					</div>
					<h2>{i18n.t('table.name')}</h2>
					{#if game}
						<p class="line" id="{id}-{table}-game">{i18n.t('plaza.gameOn', { game })}</p>
					{/if}
					<p class="line" id="{id}-{table}-who">{whoSits(table)}</p>
					<div class="sit">
						<Button
							variant="secondary"
							describedby={game ? `${id}-${table}-game ${id}-${table}-who` : `${id}-${table}-who`}
							onclick={() => onSit(table)}
						>
							{i18n.t('table.sit')}
						</Button>
					</div>
				</div>
			{/each}
			<div class="note">
				<Icon name="cube" />
				<div class="words">
					<p>{i18n.t(NOTES[why])}</p>
					{#if onShow}
						<Button variant="link" small onclick={onShow}>{i18n.t('plaza.show')}</Button>
					{/if}
				</div>
			</div>
		</div>
		{#if members.length > 0}
			<h2 class="room" id="{id}-members">{i18n.t('plaza.inRoom')}</h2>
			<ul class="members" aria-labelledby="{id}-members">
				{#each members as member (member.id)}
					{@const phrase = said.get(member.id)}
					<li>
						<MemberFace member={crowned(member)} size={FACE} label={member.name} />
						<span class="who">
							<span class="name-line">
								<span class="member">{nameOf(member)}</span>
								{#if member.team}
									<TeamChip text={i18n.t('team.chip')} label={i18n.t('team.label')} />
								{/if}
							</span>
							<span class="where">
								{#if member.crown}
									<span>{i18n.t('member.host')}</span>
								{/if}
								<span>{i18n.t(member.table ? 'plaza.atTable' : 'plaza.about')}</span>
								{#if member.watching}
									<span>{i18n.t('plaza.watching')}</span>
								{/if}
								{#if member.away}
									<span>{i18n.t('plaza.away')}</span>
								{/if}
							</span>
						</span>
						{#if phrase}
							<span class="said">{i18n.t(PHRASE_WORDS[phrase])}</span>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</section>

<style>
	/* On the sky, from the row at the top down to the bar at the foot, within the safe area's sides.
	   What it leaves between them, for the logo, the table and the note: the screen's height, where
	   Safari before 15.4 has no dvh, and what shows of it, which leaves out a phone's browser bars,
	   where it has. */
	.plaza {
		--clear-foot: max(var(--foot), env(safe-area-inset-bottom));
		--room: calc(
			100vh / var(--ui-scale) - var(--top) - var(--clear-foot) - var(--ui-space-4) -
				var(--ui-space-2)
		);
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		min-height: 100%;
		padding-right: calc(var(--ui-space-4) + env(safe-area-inset-right));
		padding-bottom: calc(var(--ui-space-4) + var(--clear-foot));
		padding-left: calc(var(--ui-space-4) + env(safe-area-inset-left));
		background: var(--ui-sky);
		color: var(--ui-text);
	}

	@supports (height: 100dvh) {
		.plaza {
			--room: calc(
				100dvh / var(--ui-scale) - var(--top) - var(--clear-foot) - var(--ui-space-4) -
					var(--ui-space-2)
			);
		}
	}

	/* One piece under the other, from the top, as wide as a game's column at most, in the middle. */
	.column,
	.first {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
	}

	.column {
		width: 100%;
		max-width: 560px;
		margin: 0 auto;
		padding-top: var(--ui-space-2);
	}

	.brand {
		display: flex;
		justify-content: center;
		padding-bottom: var(--ui-space-1);
	}

	p,
	h2 {
		margin: 0;
	}

	/* The table, a card: its drawing, its name, who sits at it, and the way to sit there. */
	.table {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--ui-space-1);
		padding: var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
		text-align: center;
	}

	/* A round table in the 3D plaza's wood and cream, outlined in its ink, as it outlines
	   everything, with who sits at it round it. */
	.drawing {
		position: relative;
		width: min(var(--side), 100%, max(var(--least), var(--room) - var(--rest)));
		aspect-ratio: 1;
		margin-bottom: var(--ui-space-2);
	}

	.top {
		position: absolute;
		inset: 22%;
		border-radius: 50%;
		background: var(--ui-prop-wood);
		box-shadow: 0 0 0 var(--ui-size-edge) var(--ui-prop-ink);
	}

	.top::after {
		content: '';
		position: absolute;
		inset: 10%;
		border-radius: 50%;
		background: var(--ui-prop-cream);
	}

	.seat {
		position: absolute;
		display: grid;
		border-radius: 50%;
		transform: translate(-50%, -50%);
	}

	/* The player's own seat, ringed in yellow. */
	.seat.you {
		box-shadow: 0 0 0 var(--ui-size-ring) var(--ui-primary);
	}

	.table h2 {
		font: var(--ui-text-subheading);
	}

	.line {
		color: var(--ui-muted);
		font: var(--ui-text-small);
		overflow-wrap: anywhere;
	}

	.sit {
		margin-top: var(--ui-space-2);
	}

	/* Why it's flat, and the way back to 3D under it. */
	.note {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		padding: var(--ui-space-3) var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
		color: var(--ui-muted);
	}

	.words {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: flex-start;
		min-width: 0;
		color: var(--ui-text);
		font: var(--ui-text-subheading);
	}

	.room {
		margin-top: var(--ui-space-3);
		font: var(--ui-text-heading);
	}

	/* A group of rows, one each: their face, their name, cut short where it doesn't fit, and under it
	   where they are, whether they only watch and whether they're away. Someone away shows with their
	   face dimmed, as in the 3D plaza and the room's panel, and says so in words. */
	.members {
		display: flex;
		flex-direction: column;
		margin: 0;
		padding: 0;
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
		list-style: none;
	}

	.members li {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		min-height: var(--ui-size-row);
		padding: var(--ui-space-2) var(--ui-space-4);
	}

	.members li + li {
		border-top: var(--ui-size-divider) solid var(--ui-raised);
	}

	.who {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	/* The name, cut short where it must, and the team's mark after it, never cut. */
	.name-line {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		min-width: 0;
	}

	.member {
		overflow: hidden;
		font: var(--ui-text-subheading);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* What they say, at the row's end, as a bubble: white, in the ink, as over them in 3D. */
	.said {
		max-width: 50%;
		padding: var(--ui-space-1) var(--ui-space-3);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-card-face);
		color: var(--ui-ink);
		font: var(--ui-text-label);
		overflow-wrap: anywhere;
	}

	.where {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--ui-space-2);
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}
</style>
