<script lang="ts">
	// A game's lobby laid out as the game's world, around what the game puts in it: one piece on a
	// phone and a computer, in the same markup, laid out by the page's layout in its styles alone.
	// - Its head: "Recommended" for the game the table recommends to start with, with a star; where
	//   the host alone picks, for everyone else, who picked the game; the game's name in large letters
	//   and its card's line, as the app gives them; its picture, its card's scene whole; and its
	//   description, in the game's own words, with "How to play", which opens its rules over it, and
	//   the game's credit under them where it has one.
	// - The game's options, as the game draws them, and why an ask didn't go through.
	// - Its foot, always in sight (StartBar): who's in the room, by their faces and how many, which
	//   opens the list of them over it, where the host takes a bot out; its (+), which invites friends
	//   where the app can, or adds a bot for the host, or with both, opens the choice over it, and
	//   says under the options how an invite went; and "Start" for whoever may start the game, or for
	//   everyone else who they wait for: the host, or in a public room, where anyone seated may start
	//   it, a player. A public room's bots are its own, seated and taken out by the room itself, so
	//   nobody there has a way to either. Where bots wouldn't play the game, or would make it
	//   practice, it says so under how many are in the room. While a public room counts down to start
	//   the game by itself, the foot says when, on the server's clock, and "Start" starts it now; and
	//   for a few seconds, who arrived while it counts, as the app tells it.
	// A public room's lobby, which lasts seconds and always plays the same game at its defaults, is
	// the game's short card alone: its name, its line and its picture, and under them, where its bots
	// would play, that the player plays with them while people arrive, which leaves the foot one row;
	// no "Recommended", description, "How to play" or options. Where the game draws a picture of its
	// own for it, as the Zapping's wheel of its games, that takes the still picture's place, with the
	// game's line on how it plays under it, over the line on bots: on a phone under the name, across
	// the column, as big as what the card leaves over its foot; on a computer in the picture's square.
	// On a phone, the picture sits at the head's end, beside the name, and the rest under them, but
	// where the place shows it over the lobby already, among the games' pictures whoever may pick the
	// game picks from: the name takes the width there. "How to play" is a round "?" there; on a short phone, the name is a
	// step smaller and the pieces closer. On a computer, the picture takes the world's right, and the words
	// and the options its left. Its rules show over it, and Back closes them. It decides nothing: the
	// game hands it the room's lobby, its own words and its options, and every press is the game's to
	// send.
	import { inertWhile, MemberFace, zoomOf } from '@partydita/ui';
	import type { Snippet } from 'svelte';
	import { secondsLeft } from './countdown';
	import Icon from './Icon.svelte';
	import IconButton from './IconButton.svelte';
	import { ICONS } from './icons';
	import type { LobbyContext, LobbySnapshot } from './lobby';
	import LobbyPlayers from './LobbyPlayers.svelte';
	import type { LobbyNote } from './lobbyRequests';
	import { practiceLine } from './practice';
	import RequestNote from './RequestNote.svelte';
	import { returnFocus } from './returnFocus.svelte';
	import { STAR } from './starIcon';
	import RulesDialog from './RulesDialog.svelte';
	import { serverNow } from './serverNow.svelte';
	import StartBar from './StartBar.svelte';
	import Theme from './Theme.svelte';

	let {
		context,
		lobby,
		busy,
		description,
		rules,
		credit,
		note,
		onRetry,
		onAddBot,
		onRemoveBot,
		startDisabled,
		onstart,
		settings,
		reason,
		briefPicture,
		briefLine,
	}: {
		/**
		 * What the lobby's context gives its layout: game-kit's texts, Back, Start's keys, the picture,
		 * whether the place shows it over the lobby already, the name and the line, the invite, and
		 * the server's clock.
		 */
		context: Pick<
			LobbyContext,
			'kit' | 'claimBack' | 'claimStart' | 'picture' | 'strip' | 'heading' | 'invite' | 'clock'
		>;
		/** The room's lobby as it is now. */
		lobby: LobbySnapshot;
		/** An ask to the room is on its way. */
		busy: boolean;
		/** The game in a line, in its own words. */
		description: string;
		/** Its rules in a few numbered lines, in its own words, which "How to play" opens. */
		rules: readonly string[];
		/** A line under its rules for what the game uses that others made, where it has one. */
		credit?: string | undefined;
		/** Why the room refused an ask, or that it got no answer, until the next one. */
		note: LobbyNote | undefined;
		/** Sends again the ask that got no answer. */
		onRetry: () => void;
		/** Asks the room for one more bot. */
		onAddBot: () => void;
		/** Asks the room to take the bot with that id out. */
		onRemoveBot: (id: string) => void;
		/** Start can't be pressed now, as before the room holds the game, or while it starts. */
		startDisabled: boolean;
		onstart: () => void;
		/** The game's options, to set for whoever may start it, or to read for everyone else. */
		settings: Snippet;
		/** Why the room didn't start, under Start. */
		reason?: Snippet | undefined;
		/**
		 * In a public room's short card, the game's own picture in its still picture's place, as the
		 * Zapping's wheel of its games: it fills the box it's given, which takes none of the card's
		 * height of its own.
		 */
		briefPicture?: Snippet | undefined;
		/** In a public room's short card, the game's line on how it plays, under its own picture. */
		briefLine?: string | undefined;
	} = $props();

	/** How many faces the foot shows before it counts the rest. */
	const FACES = 5;

	const id = $props.id();
	const kit = $derived(context.kit);
	const heading = $derived(context.heading);
	const host = $derived(lobby.members.find((member) => member.host));
	// Who picked the game, and who starts it, for everyone who may not: the host, where the host
	// alone may; in a public room, anyone seated may, so nobody is named.
	const picker = $derived(lobby.mayStart || lobby.public ? undefined : host);
	const waiting = $derived.by(() => {
		if (lobby.mayStart) return undefined;
		if (lobby.public) return kit('kit.waitPlayer');
		return host && kit('kit.waitHost', { name: host.name });
	});
	const count = $derived(lobby.members.length);
	const faces = $derived(lobby.members.slice(0, FACES));
	// A public room's lobby is its game's short card alone, which says it where its bots would play,
	// rather than the foot under how many are in the room.
	const brief = $derived(lobby.public === true);
	// The short card shows the game's own picture where the game draws one.
	const staged = $derived(brief && briefPicture !== undefined);
	const practice = $derived(practiceLine(lobby));
	const watch = $derived(
		!brief && lobby.bots?.watch === true && lobby.members.some((member) => member.bot),
	);
	// What the foot says under how many are in the room, where its card doesn't.
	const footPractice = $derived(brief ? undefined : practice);
	// The seconds left until a public room starts the game by itself, on the server's clock, which
	// is read only while it counts down.
	const time = serverNow({ now: () => context.clock?.now() ?? null });
	const next = $derived(
		lobby.startAt === undefined ? undefined : (secondsLeft(lobby.startAt, time.now) ?? undefined),
	);
	// The room's bots are the player's to add and take out where they lead the lobby (`mayStart`) of
	// a room that isn't public: its host. A public room seats its own and takes them out itself.
	const keepsBots = $derived(lobby.mayStart && lobby.public !== true);
	// The list of who's in the room, opened in the foot over the rest.
	let listed = $state(false);

	// What the (+) adds: friends, by an invite, for whoever is in the room where the app can invite,
	// and a bot, for whoever keeps the bots, while the room takes one more. With both, the choice
	// opens in the foot over the rest, as the list does, its first choice taking the focus, and Back
	// closing it; as it closes, the focus goes back to the (+).
	const invites = $derived(context.invite !== undefined && lobby.members.some((each) => each.you));
	const bots = $derived(keepsBots && lobby.bots?.more === true);
	let adding = $state(false);
	// How the last invite went, until the next press of the (+).
	let invited = $state('');
	let presses = 0;
	returnFocus(() => adding);
	$effect(() => {
		if (!adding) return;
		return context.claimBack(() => (adding = false));
	});
	const focusFirst = (node: HTMLElement): void => {
		node.querySelector('button')?.focus();
	};
	const invite = (): void => {
		adding = false;
		invited = '';
		const press = ++presses;
		// Called straight from the press, which a browser needs to share or copy.
		void context.invite?.().then((words) => {
			if (press === presses) invited = words;
		});
	};
	const addBot = (): void => {
		adding = false;
		invited = '';
		presses++;
		onAddBot();
	};

	// The rules over the lobby, by the line that opened them: where they sit from the lobby's top, in
	// its own pixels, where the boxes read off the screen are in the screen's.
	let shown = $state<number | null>(null);
	let place: HTMLElement | undefined;
	const hold = (node: HTMLElement): (() => void) => {
		place = node;
		return () => (place = undefined);
	};
	returnFocus(() => shown !== null);
	const openRules = (event: MouseEvent): void => {
		const from = (event.currentTarget as HTMLElement | null)?.getBoundingClientRect().top ?? 0;
		const top = place?.getBoundingClientRect().top ?? 0;
		shown = Math.max(0, (from - top) / (place ? zoomOf(place) : 1));
	};

	// Start's keys, which do nothing while its rules show over it.
	const claimStart = $derived.by(() => {
		const claim = context.claimStart;
		return (
			claim &&
			((onStart: () => void) =>
				claim(() => {
					if (shown === null) onStart();
				}))
		);
	});
</script>

<Theme>
	<div class="place" {@attach hold}>
		<!-- Out of reach under its rules, by hand where the browser has no inert. -->
		<div
			class={['lobby', { strip: context.strip, brief, staged }]}
			aria-busy={busy}
			{@attach inertWhile(shown !== null)}
		>
			<div class="title">
				{#if heading?.recommended && !brief}
					<span class="recommended"><Icon icon={STAR} size={14} />{kit('lobby.recommended')}</span>
				{/if}
				{#if picker}
					<p class="by">{kit('lobby.pickedBy', { name: picker.name })}</p>
				{/if}
				{#if heading}
					<h3 class="name">{heading.name}</h3>
					<p class="line">{heading.line}</p>
				{/if}
			</div>
			{#if brief && briefPicture}
				<div class="stage"><div class="fill">{@render briefPicture()}</div></div>
			{:else if context.picture}
				<div class="picture" {@attach context.picture}></div>
			{/if}
			{#if !brief}
				<div class="about">
					<p class="description">{description}</p>
					<button type="button" class="how" aria-haspopup="dialog" onclick={openRules}>
						<Icon icon={ICONS.help} size={18} />
						<span>{kit('kit.rules')}</span>
					</button>
				</div>
				<div class="options">{@render settings()}</div>
			{:else}
				{#if briefLine}
					<p class="pitch">{briefLine}</p>
				{/if}
				{#if practice}
					<p class="bots"><Icon icon={ICONS.smartToy} size={18} />{kit(practice)}</p>
				{/if}
			{/if}
			{#if note || invited}
				<div class="asked">
					{#if note}
						<RequestNote {kit} {note} {onRetry} />
					{/if}
					{#if invited}
						<p class="invited" role="status">{invited}</p>
					{/if}
				</div>
			{/if}
			<StartBar
				{kit}
				mayStart={lobby.mayStart}
				{waiting}
				disabled={startDisabled}
				{onstart}
				{reason}
				{claimStart}
				{lead}
				above={listed ? list : adding ? adds : undefined}
				{next}
				arrived={lobby.arrived}
			/>
		</div>
		{#if shown !== null}
			<RulesDialog
				{kit}
				{rules}
				{credit}
				top={shown}
				claimBack={context.claimBack}
				onclose={() => (shown = null)}
			/>
		{/if}
	</div>
</Theme>

{#snippet lead()}
	<button
		type="button"
		class={['who', { noted: footPractice !== undefined || watch }]}
		aria-expanded={listed}
		aria-controls="{id}-list"
		onclick={() => {
			listed = !listed;
			adding = false;
		}}
	>
		<span class="faces">
			{#each faces as member (member.id)}
				<MemberFace {member} size={34} label={kit('avatar.label', { name: member.name })} />
			{/each}
			{#if count > FACES}
				<span class="more" aria-hidden="true">+{count - FACES}</span>
			{/if}
		</span>
		<span class="count">
			<span>{count === 1 ? kit('lobby.countOne') : kit('lobby.count', { count })}</span>
			{#if footPractice}
				<span class="aside"><Icon icon={ICONS.smartToy} size={14} />{kit(footPractice)}</span>
			{:else if watch}
				<span class="aside">{kit('lobby.botsWatch')}</span>
			{/if}
		</span>
		<span class={{ turn: true, open: listed }}><Icon icon={ICONS.expand} size={20} /></span>
	</button>
	{#if invites && bots}
		<IconButton
			icon={ICONS.add}
			label={kit('lobby.addPlayers')}
			size={20}
			expanded={adding}
			onclick={() => {
				adding = !adding;
				listed = false;
			}}
		/>
	{:else if invites}
		<IconButton icon={ICONS.add} label={kit('lobby.invite')} size={20} onclick={invite} />
	{:else if bots}
		<IconButton icon={ICONS.add} label={kit('lobby.addBot')} size={20} onclick={addBot} />
	{/if}
{/snippet}

{#snippet adds()}
	<div class="adds" {@attach focusFirst}>
		<button type="button" class="add" onclick={invite}>
			<Icon icon={ICONS.share} size={20} />
			<span>{kit('lobby.invite')}</span>
		</button>
		<button type="button" class="add" onclick={addBot}>
			<Icon icon={ICONS.smartToy} size={20} />
			<span>{kit('lobby.addBot')}</span>
		</button>
	</div>
{/snippet}

{#snippet list()}
	<div id="{id}-list" class="list">
		<LobbyPlayers {kit} members={lobby.members} bots={lobby.bots} {keepsBots} {onRemoveBot} />
	</div>
{/snippet}

<style>
	/* What the rules show over, as far down as the lobby goes. */
	.place {
		position: relative;
		display: flex;
		justify-content: center;
		width: 100%;
	}

	/* On a phone, as wide as the game's column, the name and the picture side by side over the rest,
	   and the foot at the end, over what the lobby leaves under the rest where the place gives it
	   more height than it takes. Its pieces keep apart by their margins, so that a piece that isn't
	   there leaves no gap. The picture's side (--picture), never under a finger's few widths nor
	   over a third of the column. */
	.lobby {
		--picture: clamp(96px, calc(34vw / var(--ui-scale)), 168px);
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		grid-template-rows: auto auto auto auto 1fr auto;
		grid-template-areas:
			'title picture'
			'about about'
			'options options'
			'asked asked'
			'. .'
			'foot foot';
		column-gap: var(--ui-space-4);
		box-sizing: border-box;
		width: 100%;
		max-width: var(--kit-column, 460px);
		text-align: start;
	}

	p {
		margin: 0;
	}

	.title {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: var(--ui-space-1);
		grid-area: title;
		min-width: 0;
	}

	/* "Recommended", on a chip in the primary with ink words, as its star over the strip. */
	.recommended {
		display: inline-flex;
		align-self: flex-start;
		align-items: center;
		gap: var(--ui-space-1);
		padding: 2px var(--ui-space-2);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-primary);
		color: var(--ui-ink);
		font: var(--ui-text-chip);
	}

	/* Who picked the game, small, spaced out, over its name. */
	.by {
		color: var(--ui-muted);
		font: var(--ui-text-chip);
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.name {
		margin: 0;
		font: var(--ui-text-display);
		overflow-wrap: anywhere;
	}

	.line {
		color: var(--ui-primary);
		font: var(--ui-text-subheading);
	}

	/* The game's picture, square. */
	.picture {
		grid-area: picture;
		align-self: start;
		width: var(--picture);
		aspect-ratio: 1 / 1;
	}

	.about {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--ui-space-3);
		grid-area: about;
		margin-top: var(--ui-space-4);
	}

	.description {
		font: var(--ui-text-body);
	}

	.options {
		grid-area: options;
		min-width: 0;
		margin-top: var(--ui-space-4);
	}

	.asked {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		grid-area: asked;
		margin-top: var(--ui-space-4);
	}

	.invited {
		font: var(--ui-text-label);
	}

	.lobby > :global(.bar) {
		grid-area: foot;
	}

	/* A public room's short card: the name and the picture side by side, and under them, across the
	   column, the line on its bots, with nothing else over the foot. */
	.brief {
		grid-template-rows: auto auto auto 1fr auto;
		grid-template-areas:
			'title picture'
			'bots bots'
			'asked asked'
			'. .'
			'foot foot';
	}

	.bots {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		grid-area: bots;
		margin-top: var(--ui-space-4);
		color: var(--ui-muted);
		font: var(--ui-text-label);
	}

	/* With the game's own picture: on a phone, the name across the column, the picture under it
	   taking what the card leaves over its foot, never less than the still picture's side, and
	   under it the game's line on how it plays, then the line on bots, close to it. */
	.staged {
		grid-template-rows: auto 1fr auto auto auto auto;
		grid-template-areas:
			'title title'
			'stage stage'
			'pitch pitch'
			'bots bots'
			'asked asked'
			'foot foot';
	}

	.stage {
		position: relative;
		grid-area: stage;
		min-height: var(--picture);
		margin-top: var(--ui-space-4);
	}

	/* What the game draws fills it, and takes none of the card's height of its own, so that the
	   card's foot stays where it is. */
	.fill {
		position: absolute;
		inset: 0;
	}

	.pitch {
		grid-area: pitch;
		margin-top: var(--ui-space-4);
		font: var(--ui-text-label);
	}

	.pitch + .bots {
		margin-top: var(--ui-space-2);
	}

	/* "How to play", the faces that open who's in the room, and what the (+) adds: in the world's
	   light glass, ringed when the keyboard or a gamepad reaches them. */
	.how,
	.who,
	.add {
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-2);
		margin: 0;
		border: 0;
		color: var(--ui-text);
		font: var(--ui-text-label);
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.how {
		min-height: var(--ui-size-control-small);
		padding: 0 var(--ui-space-4) 0 var(--ui-space-3);
		border-radius: var(--ui-radius-button-small);
		background: var(--ui-glass);
		box-shadow: inset 0 0 0 var(--ui-size-divider) var(--ui-glass-edge);
	}

	.who {
		flex: 1;
		min-width: 0;
		min-height: var(--ui-size-touch);
		padding: 0 var(--ui-space-2) 0 0;
		border-radius: var(--ui-radius-button-small);
		background: transparent;
		text-align: start;
	}

	/* The (+)'s choices, side by side, each half the foot's width, a finger's height. */
	.adds {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--ui-space-2);
	}

	.add {
		justify-content: center;
		min-height: var(--ui-size-touch);
		padding: 0 var(--ui-space-3);
		border-radius: var(--ui-radius-button-small);
		background: var(--ui-glass);
		box-shadow: inset 0 0 0 var(--ui-size-divider) var(--ui-glass-edge);
	}

	@media (hover: hover) {
		.how:hover,
		.who:hover,
		.add:hover {
			background: rgb(var(--ui-text-rgb) / 20%);
		}
	}

	.how:focus,
	.who:focus,
	.add:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .how:focus:not(:focus-visible),
	:global(html:not([data-gamepad])) .who:focus:not(:focus-visible),
	:global(html:not([data-gamepad])) .add:focus:not(:focus-visible) {
		outline: none;
	}

	/* The first faces overlapping, the host's crowned, and how many more after them. */
	.faces {
		display: inline-flex;
		flex: none;
		align-items: center;
	}

	.faces > :global(* + *) {
		margin-left: calc(-1 * var(--ui-space-2));
	}

	.more {
		display: inline-grid;
		place-items: center;
		min-width: 34px;
		height: 34px;
		margin-left: var(--ui-space-1);
		border-radius: 17px;
		background: var(--ui-raised);
		font: var(--ui-text-chip);
	}

	.count {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.aside {
		display: flex;
		align-items: center;
		gap: var(--ui-space-1);
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* On a phone, where it shares the row with "Start": the faces over how many, as many whole ones
	   as its width leaves room for (the rest wrap out of sight, under them), and never a smaller
	   target. With a note under how many, as with bots, it needs the row's width, and takes the row
	   over "Start" as it lays out anywhere else. */
	:global(html:not([data-layout='computer'])) .who:not(.noted) {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		grid-template-areas:
			'faces turn'
			'count turn';
		align-content: center;
		align-items: center;
		gap: 0 var(--ui-space-2);
	}

	:global(html:not([data-layout='computer'])) .who:not(.noted) > .faces {
		display: flex;
		flex-wrap: wrap;
		grid-area: faces;
		row-gap: var(--ui-space-4);
		width: 0;
		min-width: 100%;
		box-sizing: border-box;
		height: calc(34px + var(--ui-space-2));
		margin-top: calc(-1 * var(--ui-space-2));
		padding: var(--ui-space-2) var(--ui-space-2) 0 0;
		overflow: hidden;
	}

	:global(html:not([data-layout='computer'])) .who:not(.noted) > .count {
		grid-area: count;
	}

	:global(html:not([data-layout='computer'])) .who:not(.noted) > .turn {
		grid-area: turn;
	}

	.turn {
		display: inline-flex;
		flex: none;
		color: var(--ui-muted);
		transition: transform 0.2s;
	}

	.turn.open {
		transform: rotate(180deg);
	}

	@media (prefers-reduced-motion: reduce) {
		.turn {
			transition: none;
		}
	}

	/* Who's in the room, over the foot's row, scrolling within it past half the screen. */
	.list {
		max-height: calc(45vh / var(--ui-scale));
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 0 var(--ui-space-2);
	}

	/* On a phone, "How to play" is a round "?", named in its words for screen readers: at the end of
	   the name's row, which it shares with nothing else, where the place shows the picture over the
	   lobby already, in its glass; elsewhere, over the picture's foot, in the foot's deep color, which
	   reads on any picture. The description takes its own row. */
	:global(html:not([data-layout='computer'])) .strip {
		grid-template-areas:
			'title how'
			'about about'
			'options options'
			'asked asked'
			'. .'
			'foot foot';
	}

	:global(html:not([data-layout='computer'])) .strip .picture {
		display: none;
	}

	:global(html:not([data-layout='computer'])) .about {
		display: contents;
	}

	:global(html:not([data-layout='computer'])) .description {
		grid-area: about;
		margin-top: var(--ui-space-4);
	}

	:global(html:not([data-layout='computer'])) .how {
		position: relative;
		grid-area: picture;
		align-self: start;
		justify-self: end;
		justify-content: center;
		width: var(--ui-size-round);
		height: var(--ui-size-round);
		min-height: 0;
		margin: calc(var(--picture) - var(--ui-size-round) - var(--ui-space-1)) var(--ui-space-1) 0 0;
		padding: 0;
		border-radius: 50%;
		background: var(--ui-foot);
	}

	:global(html:not([data-layout='computer'])) .strip .how {
		grid-area: how;
		align-self: center;
		margin: 0;
		background: var(--ui-glass);
	}

	:global(html:not([data-layout='computer'])) .how > span {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	/* On a short phone, the name a step smaller, and the pieces closer. */
	:global(html:not([data-layout='computer'])[data-short~='700']) .name {
		font: var(--ui-text-display-short);
	}

	:global(html:not([data-layout='computer'])[data-short~='700']) .description,
	:global(html:not([data-layout='computer'])[data-short~='700']) .options,
	:global(html:not([data-layout='computer'])[data-short~='700']) .bots,
	:global(html:not([data-layout='computer'])[data-short~='700']) .stage,
	:global(html:not([data-layout='computer'])[data-short~='700']) .pitch,
	:global(html:not([data-layout='computer'])[data-short~='700']) .asked {
		margin-top: var(--ui-space-3);
	}

	:global(html:not([data-layout='computer'])[data-short~='700']) .pitch + .bots {
		margin-top: var(--ui-space-2);
	}

	/* On a computer, the picture takes the world's right, beside the head and the options, and the
	   words and the options its left, from the top. */
	:global(html[data-layout='computer']) .lobby {
		grid-template-columns: minmax(0, 1fr) min(38%, 380px);
		grid-template-areas:
			'title picture'
			'about picture'
			'options picture'
			'asked picture'
			'. picture'
			'foot foot';
		column-gap: var(--ui-space-7);
	}

	:global(html[data-layout='computer']) .brief {
		grid-template-areas:
			'title picture'
			'bots picture'
			'asked picture'
			'. picture'
			'foot foot';
	}

	/* The game's own picture in the still picture's square, and its line on how it plays with the
	   rest of the words. */
	:global(html[data-layout='computer']) .staged {
		grid-template-rows: auto auto auto auto 1fr auto;
		grid-template-areas:
			'title stage'
			'pitch stage'
			'bots stage'
			'asked stage'
			'. stage'
			'foot foot';
	}

	:global(html[data-layout='computer']) .stage {
		align-self: start;
		min-height: 0;
		margin-top: 0;
		aspect-ratio: 1 / 1;
	}

	/* It stays in sight as long options scroll the words past it. */
	:global(html[data-layout='computer']) .picture {
		position: sticky;
		top: var(--ui-space-6);
		width: 100%;
	}

	:global(html[data-layout='computer']) .about {
		margin-top: var(--ui-space-5);
	}

	:global(html[data-layout='computer']) .description {
		max-width: 52ch;
	}
</style>
