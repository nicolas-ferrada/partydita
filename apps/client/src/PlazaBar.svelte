<script lang="ts">
	// The plaza's own controls at its foot: Invite, which invites friends to the room at once, the
	// platform's own way, as the room's panel's Invite does, and waits, out of reach, while the
	// player's room isn't there, as on its way, and isn't there where the panel offers none, as from
	// the room's audience; Play, which sits the player at the table; and Profile, the player's avatar
	// with their rank's ring, and their level and coins, small, which opens "Your profile". Play waits
	// while the player may not play yet. The first time on the device, a tip over Play says to start
	// there, which screen readers hear with it, and closes for good from its X. In a public room, the
	// way to its game takes the tip's place over Play, the first time too, its press Play's
	// (PlazaJoin): its countdown, "Zapping in 12 s · Join", or with a game running, "Join the game",
	// and from its audience, "Room full · Watch the game". Where neither shows, from a week before
	// it, the community's game night takes their place over Play, in any room (NightBubble): when it
	// starts, or that it's on, and "Join", which leads to the community's Discord server, its close
	// and its use remembered on the device. In a room the player is one of the members of, Emotes
	// opens the gestures and quick phrases, and while they stand within reach of the piñata, "Hit it!"
	// swings at it. The plaza shows through around them.
	// - On a phone, a bar along the foot, Play a big square in its middle rising over it, whether
	//   Invite shows or not, Profile's level and coins in its word's place, Emotes round over the
	//   bar's end, its word for screen readers alone, and "Hit it!" over its other end.
	// - On a computer, a dock at the bottom left with Invite, Profile and Emotes, each its icon and
	//   word in a row, Profile's level and coins after its word, and Play at the bottom right, its
	//   icon and word, with a key's hint while the keyboard or a controller is in use: Enter, or a
	//   controller's A; and "Hit it!" between them, which takes the key's hint from Play, since Enter
	//   and A swing then.
	// The same buttons in either, which the page lists as they show from the left, so that a
	// page turning from one to the other, as zoomed in, keeps them, and the focus that goes back to
	// one as a panel it opened closes. Invite is the same button while it waits and once it invites,
	// so that nothing moves as the player's room comes.
	import { Avatar, Chip, Icon, TipBubble, type I18n, type Layout } from '@partydita/ui';
	import type { CommunityLinks } from './communityLinks';
	import type { NightBubble as Night } from './communityNight';
	import NightBubble from './NightBubble.svelte';
	import PlazaJoin from './PlazaJoin.svelte';
	import Coins from './profile/Coins.svelte';
	import type { PlazaJoin as Join } from './plazaJoin';
	import { coinsOf } from './profile/coins';

	let {
		i18n,
		layout,
		player,
		coins,
		canPlay,
		busy,
		tip,
		join,
		night,
		invite,
		inviteWaits = false,
		profileOpen,
		moments,
		pinata,
		onPlay,
		onProfile,
		onCloseTip,
		playElement = $bindable(),
	}: {
		i18n: I18n;
		/** What the page is laid out for: a phone's bar, or a computer's dock and Play. */
		layout: Layout;
		/** The signed-in player, whose avatar and level Profile shows. */
		player: {
			readonly id: string;
			readonly name: string;
			readonly avatar: string | null;
			readonly level: number;
		};
		/** The player's coins, which Profile shows, once they came: none until then. */
		coins: number | undefined;
		/** Whether the player may play now, which Play waits for. */
		canPlay: boolean;
		/** Whether the room Play asked for is on its way. */
		busy: boolean;
		/** Whether the first-time tip over Play shows. */
		tip: boolean;
		/**
		 * In a public room, the way to its game the chip over Play offers, which takes the tip's place:
		 * its countdown, or its game running, to join or, from its audience, to watch. None otherwise.
		 */
		join?: Join | undefined;
		/**
		 * The community's game night, which takes the place over Play where neither the way to a public
		 * room's game nor the tip shows: the bubble, the community's links it joins by, and its close,
		 * which the device remembers. None while the room's view carries no night, nor once it ended.
		 */
		night?:
			| {
					readonly bubble: Night;
					readonly links: Pick<CommunityLinks, 'invite' | 'open'>;
					readonly onClose: () => void;
			  }
			| undefined;
		/**
		 * Invites friends to the room the player is in, called straight from the press, which a
		 * browser needs to share or copy: none out of a room, nor where the player may not invite,
		 * which leaves Invite out.
		 */
		invite: (() => void) | undefined;
		/**
		 * Whether Invite waits, out of reach, while the player's room isn't there, as on its way, rather
		 * than leave its place.
		 */
		inviteWaits?: boolean;
		/** Whether "Your profile" is open. */
		profileOpen: boolean;
		/**
		 * Emotes, where the player may make gestures and quick phrases: whether their sheet is open, and
		 * what opens it. None where they may not, as out of a room.
		 */
		moments?: { readonly open: boolean; readonly onOpen: () => void } | undefined;
		/** Swings at the piñata, while the player stands within its reach. None otherwise. */
		pinata?: (() => void) | undefined;
		onPlay: () => void;
		onProfile: () => void;
		/** Closes the tip for good. */
		onCloseTip: () => void;
		/** Play's button, as the bar draws it, anew each time the bar comes back. */
		playElement?: HTMLButtonElement | undefined;
	} = $props();

	const id = $props.id();
	let tipElement: HTMLElement | undefined = $state();
	let nightElement: HTMLElement | undefined = $state();

	// A focus in the tip, or the night's bubble, goes to Play as it goes, so that Tab and the d-pad go
	// on from what's over Play rather than from the page's start.
	const thenPlay = (over: HTMLElement | undefined, close: () => void): void => {
		const hadFocus = over?.contains(document.activeElement) ?? false;
		close();
		if (hadFocus) playElement?.focus();
	};
	const closeTip = () => thenPlay(tipElement, onCloseTip);
	const closeNight = () => thenPlay(nightElement, () => night?.onClose());
	const computer = $derived(layout === 'computer');
	// Play between the two on a phone, and after them on a computer, at the screen's other end;
	// Emotes last on a phone, over the bar's end, and in the dock on a computer, before Play; and the
	// piñata's first on a phone, over the bar's other end, and before Play on a computer.
	const order = $derived(
		computer
			? (['invite', 'profile', 'moments', 'pinata', 'play'] as const)
			: (['pinata', 'invite', 'play', 'profile', 'moments'] as const),
	);
	// The tip, while no way to a public room's game takes its place; and the night's bubble, while
	// neither does.
	const tipShows = $derived(tip && join === undefined);
	const nightShows = $derived(night !== undefined && join === undefined && !tipShows);
	// Over a phone's bar, Emotes takes room of its own over it, which the tip, the chip or the night's
	// bubble, where any shows, has.
	const saying = $derived(moments !== undefined);
</script>

<!-- Invite, which opens nothing of the app's, out of reach while it waits for the room. -->
{#snippet inviteTab()}
	<button type="button" class="tab invite" disabled={invite === undefined} onclick={invite}>
		<span class="face"><Icon name="share" /></span>
		{i18n.t('room.invite')}
	</button>
{/snippet}

{#snippet profileTab()}
	<!-- Named by what it shows: its word, then the level and the coins in words, "Profile Level 7
	     245 coins". -->
	<button
		type="button"
		class="tab profile"
		aria-haspopup="dialog"
		aria-expanded={profileOpen}
		onclick={onProfile}
	>
		<span class="face">
			<Avatar
				id={player.id}
				nickname={player.name}
				avatar={player.avatar}
				size={computer ? 26 : 30}
			/>
		</span>
		<span class="word">{i18n.t('bar.profile')}</span>
		<span class="numbers">
			<Chip
				text={i18n.t('member.level', { level: player.level })}
				label={i18n.t('member.levelLabel', { level: player.level })}
				inline
			/>
			<span class="purse">
				{#if coins !== undefined}
					<Coins text={coins.toLocaleString(i18n.locale)} label={coinsOf(i18n, coins)} size={14} />
				{/if}
			</span>
		</span>
	</button>
{/snippet}

{#snippet momentsTab(moments: { readonly open: boolean; readonly onOpen: () => void })}
	<button
		type="button"
		class="tab moments"
		aria-haspopup="dialog"
		aria-expanded={moments.open}
		onclick={moments.onOpen}
	>
		<span class="face"><Icon name="smile" /></span>
		<span class="word">{i18n.t('moments.short')}</span>
	</button>
{/snippet}

{#snippet pinataButton(onSwing: () => void)}
	<button type="button" class="pinata" onclick={onSwing}>
		{#if computer}
			<span class="fit" aria-hidden="true">
				{i18n.t('pinata.hit')}<kbd>{i18n.t('bar.keyEnter')}</kbd>
			</span>
			<span class="shows">
				{i18n.t('pinata.hit')}
				<span class="keys" aria-hidden="true">
					<kbd class="enter">{i18n.t('bar.keyEnter')}</kbd>
					<kbd class="pad">{i18n.t('bar.keyPad')}</kbd>
				</span>
			</span>
		{:else}
			{i18n.t('pinata.hit')}
		{/if}
	</button>
{/snippet}

{#snippet playButton()}
	<button
		type="button"
		class="play"
		bind:this={playElement}
		aria-describedby={tipShows ? `${id}-tip` : undefined}
		aria-busy={busy}
		disabled={!canPlay}
		onclick={onPlay}
	>
		{#if computer}
			<!-- As wide as with its widest hint, whichever shows: a pointer going down takes the hint away,
			     and a button that shrank under it would lose the click. Seen by nobody. -->
			<span class="fit" aria-hidden="true">
				<span class="icon"></span>{i18n.t('bar.play')}<kbd>{i18n.t('bar.keyEnter')}</kbd>
			</span>
			<span class="shows">
				<Icon name="play" filled />
				{i18n.t('bar.play')}
				<!-- For the eyes: a press on Play, or Enter or A with nothing focused, press it alike. -->
				<span class="keys" aria-hidden="true">
					<kbd class="enter">{i18n.t('bar.keyEnter')}</kbd>
					<kbd class="pad">{i18n.t('bar.keyPad')}</kbd>
				</span>
			</span>
		{:else}
			<Icon name="play" filled />
			{i18n.t('bar.play')}
		{/if}
	</button>
{/snippet}

<div
	class={{
		controls: true,
		computer,
		saying,
		roomy: saying && !tipShows && !nightShows && join === undefined,
		swinging: pinata !== undefined,
	}}
>
	<!-- Over Play: the way to a public room's game, or else the first-time tip, or else the community's
	     game night. -->
	<div class="over">
		<PlazaJoin {i18n} {join} onJoin={onPlay} />
		{#if tipShows}
			<div class="tip" bind:this={tipElement}>
				<TipBubble
					id="{id}-tip"
					text={i18n.t('bar.playTip')}
					close={i18n.t('bar.playTipClose')}
					onClose={closeTip}
				/>
			</div>
		{:else if night && nightShows}
			<div class="night" bind:this={nightElement}>
				<NightBubble
					{i18n}
					bubble={night.bubble}
					invite={night.links.invite}
					open={night.links.open}
					onDone={closeNight}
				/>
			</div>
		{/if}
	</div>
	<div class="bar">
		{#each order as control (control)}
			{#if control === 'invite'}
				{#if invite || inviteWaits}
					{@render inviteTab()}
				{/if}
			{:else if control === 'play'}
				{@render playButton()}
			{:else if control === 'profile'}
				{@render profileTab()}
			{:else if control === 'pinata'}
				{#if pinata}
					{@render pinataButton(pinata)}
				{/if}
			{:else if moments}
				{@render momentsTab(moments)}
			{/if}
		{/each}
	</div>
</div>

<style>
	/* A phone's: the tip, or the way to a public room's game, over Play, and the bar, along the foot,
	   no wider than a phone's on a wider screen. Only the bar takes presses: around it, they go through
	   to the plaza. */
	.controls {
		display: flex;
		flex-direction: column;
		align-items: center;
		margin: 0 auto;
		width: 100%;
		max-width: var(--ui-size-sheet-width);
		pointer-events: none;
	}

	/* Over Play, the controls' width, what it holds in its middle: nothing at all while neither
	   shows. */
	.over {
		display: flex;
		flex-direction: column;
		align-items: center;
		align-self: stretch;
	}

	/* The night's bubble in the middle of the controls' width, which it may take a part of. */
	.night {
		display: flex;
		flex-direction: column;
		align-items: center;
		align-self: stretch;
	}

	/* Neither on a screen too short for it beside the plaza, as a phone turned sideways or a page
	   zoomed in: each waits for a taller one, as the tip shows until the player first sits, and the
	   night's bubble until it ends. The page's root says how short it lays out, as a media query
	   can't where the interface draws bigger. */
	:global(html[data-short~='500']) .tip,
	:global(html[data-short~='500']) .night {
		display: none;
	}

	/* Three alike, Play in the middle. It keeps the room Play rises into over it, as the boards draw
	   Play: centered on the bar, 36 px taken off its top, so 26 px over it. */
	.bar {
		position: relative;
		box-sizing: border-box;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		align-items: center;
		align-self: stretch;
		height: var(--ui-size-bar);
		margin-top: calc((var(--ui-size-play) + var(--ui-size-play-rise) - var(--ui-size-bar)) / 2);
		border-radius: var(--ui-radius-bar);
		background: var(--ui-surface);
		box-shadow: var(--ui-lift-2);
		pointer-events: auto;
	}

	/* Each in its third, so that Play stays in the middle where Invite isn't there. */
	.invite {
		grid-column: 1;
	}

	.play {
		grid-column: 2;
	}

	.profile {
		grid-column: 3;
	}

	/* Invite and Profile: a picture and a word. */
	.tab {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-1);
		min-width: 0;
		height: 100%;
		margin: 0;
		padding: 0 var(--ui-space-1);
		border: 0;
		border-radius: var(--ui-radius-bar);
		background: transparent;
		color: var(--ui-muted);
		font: var(--ui-text-tab);
		cursor: pointer;
		/* No double-tap zoom, so a tap opens it at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/* As tall as the avatar, so that both words sit on one line. */
	.face {
		display: grid;
		place-items: center;
		height: var(--ui-size-chip);
	}

	/* Profile's numbers after its word, small: the player's level on its chip and their coins by a
	   coin, which hold a place as wide as a coin and four digits, a thousands' mark included, from
	   the first frame, so that nothing moves as they come. A step apart, so that they fit a third of
	   the narrowest phone's bar. */
	.numbers {
		display: flex;
		align-items: center;
		gap: var(--ui-space-1);
		font: var(--ui-text-chip);
	}

	.purse {
		min-width: 7ch;
		font-variant-numeric: tabular-nums;
	}

	/* Play: the primary's square, its icon over its word. */
	.play {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-1);
		justify-self: center;
		width: var(--ui-size-play);
		height: var(--ui-size-play);
		margin: calc(-1 * var(--ui-size-play-rise)) 0 0;
		padding: 0;
		border: 0;
		border-radius: var(--ui-radius-play);
		background: var(--ui-primary);
		box-shadow: var(--ui-lift-2);
		color: var(--ui-ink);
		font: var(--ui-text-play);
		cursor: pointer;
		/* No double-tap zoom, so a tap plays at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.play :global(svg) {
		width: var(--ui-size-icon-large);
		height: var(--ui-size-icon-large);
	}

	/* A phone's Emotes: round over the bar's end, a step over it, lifted as what floats over the plaza
	   is, its word for screen readers alone. The controls keep room for it over the bar, which the
	   tip, where it shows, has already. */
	.controls:not(.computer) .moments {
		position: absolute;
		right: 0;
		bottom: calc(100% + var(--ui-space-2));
		width: var(--ui-size-round);
		height: var(--ui-size-round);
		padding: 0;
		border-radius: var(--ui-radius-float);
		background: var(--ui-surface);
		box-shadow: var(--ui-lift-1);
	}

	/* Emotes' word, and Profile's, whose level and coins take its place: a phone's bar is as tall as
	   a picture over one line. */
	.controls:not(.computer) .word {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	/* "Hit it!", while the player stands within the piñata's reach, as what floats over the plaza: on a
	   phone, over the bar's left end, a step over it, as Emotes is over its right, where the controls
	   keep room for both; on a computer, in the middle of the line along the foot, between the dock
	   and Play, as tall as the dock. Out of the controls' flow, so that it moves neither them nor the
	   plaza's camera as it comes and goes. */
	.pinata {
		position: absolute;
		left: 0;
		bottom: calc(100% + var(--ui-space-2));
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		width: max-content;
		height: var(--ui-size-round);
		margin: 0;
		padding: 0 var(--ui-space-4);
		border: 0;
		border-radius: var(--ui-radius-float);
		background: var(--ui-surface);
		box-shadow: var(--ui-lift-1);
		color: var(--ui-text);
		font: var(--ui-text-button);
		white-space: nowrap;
		cursor: pointer;
		pointer-events: auto;
		/* No double-tap zoom, so that each tap swings at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.computer .pinata {
		display: grid;
		right: 0;
		bottom: 0;
		margin: 0 auto;
		height: calc(var(--ui-size-control) + 2 * var(--ui-space-2));
		padding: 0 var(--ui-space-5);
		border-radius: var(--ui-radius-dock);
		box-shadow: var(--ui-lift-2);
	}

	/* Its key's hint, on the surface's tone. */
	.pinata kbd {
		background: var(--ui-key);
		box-shadow: inset 0 calc(-1 * var(--ui-size-edge)) 0 var(--ui-key);
		color: var(--ui-text);
	}

	/* Enter and A swing at the piñata while it's offered, so Play's hint gives way to its. */
	.swinging .play .keys {
		display: none;
	}

	.roomy:not(.computer) {
		padding-top: calc(
			var(--ui-size-round) + var(--ui-space-2) -
				(var(--ui-size-play) + var(--ui-size-play-rise) - var(--ui-size-bar)) / 2
		);
	}

	/* A computer's: the dock at the left and Play at the right, on one line along the foot, the tip
	   or the way to a public room's game over Play, its right edge on Play's, so that it keeps the
	   screen's inset, the tip's arrow pointing at Play, and out of the line's height, since the
	   plaza's camera keeps the player clear of the line alone. Only the dock and Play take presses: between them, the plaza
	   does. */
	.computer {
		position: relative;
		display: block;
		max-width: none;
	}

	.computer .over {
		position: absolute;
		right: 0;
		bottom: calc(100% + var(--ui-space-2));
		width: max-content;
	}

	/* A cell for each of the dock's three, Invite's, Profile's and Emotes', which takes no width where
	   it's empty, and the rest for Play. */
	.computer .bar {
		grid-template-columns: auto auto auto 1fr;
		align-items: end;
		height: auto;
		margin-top: 0;
		border-radius: 0;
		background: none;
		box-shadow: none;
		pointer-events: none;
	}

	/* The dock: the surface tone, lifted, behind the dock's cells, a step of spacing around what's in
	   them. */
	.computer .bar::before {
		content: '';
		grid-row: 1;
		grid-column: 1 / 4;
		align-self: end;
		height: calc(var(--ui-size-control) + 2 * var(--ui-space-2));
		border-radius: var(--ui-radius-dock);
		background: var(--ui-surface);
		box-shadow: var(--ui-lift-2);
		pointer-events: auto;
	}

	/* Invite, Profile and Emotes in the dock: the picture before the word, a control's
	   height, in the words' tone with the icon quieter, a step apart and from the dock's ends. The
	   one whose panel is open shows raised, as it does under a mouse. */
	.computer .tab {
		grid-row: 1;
		flex-direction: row;
		gap: var(--ui-space-2);
		height: var(--ui-size-control);
		margin: 0 var(--ui-space-2) var(--ui-space-2) 0;
		padding: 0 var(--ui-space-3) 0 var(--ui-space-4);
		border-radius: var(--ui-radius-dock-tab);
		color: var(--ui-text);
		font: var(--ui-text-button);
		pointer-events: auto;
	}

	/* The first in the dock, which the page lists first: Invite, or Profile where it isn't there. */
	.computer .tab:first-child {
		margin-left: var(--ui-space-2);
	}

	.computer .profile {
		grid-column: 2;
	}

	.computer .moments {
		grid-column: 3;
	}

	.computer .tab[aria-expanded='true'] {
		background: var(--ui-raised);
	}

	.computer .face {
		height: auto;
		color: var(--ui-muted);
	}

	/* Play at the line's end: its icon beside its word, and a key's hint after them while one shows,
	   what shows centered over what it takes with Enter's hint, which never shows. */
	.computer .play {
		display: grid;
		grid-row: 1;
		grid-column: -2;
		justify-self: end;
		width: auto;
		margin: 0;
		padding: 0 var(--ui-space-6);
		pointer-events: auto;
	}

	.computer .play :global(svg) {
		width: var(--ui-size-icon);
		height: var(--ui-size-icon);
	}

	.fit,
	.shows {
		display: flex;
		grid-area: 1 / 1;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-3);
	}

	.fit {
		visibility: hidden;
	}

	.fit .icon {
		width: var(--ui-size-icon);
	}

	/* A key's hint, Enter's while the keyboard is in use and a controller's A while one is, the
	   controller's first: nothing while neither is, as after a tap or a click. */
	.keys,
	.pad {
		display: none;
	}

	:global(html[data-keys]) .keys,
	:global(html[data-gamepad]) .keys {
		display: flex;
	}

	:global(html[data-gamepad]) .pad {
		display: inline-flex;
	}

	:global(html[data-gamepad]) .enter {
		display: none;
	}

	kbd {
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: var(--ui-size-key);
		height: var(--ui-size-key);
		padding: 0 var(--ui-space-2);
		border-radius: var(--ui-radius-key);
		background: var(--ui-key-on-primary);
		box-shadow: inset 0 calc(-1 * var(--ui-size-edge)) 0 var(--ui-key-on-primary);
		color: var(--ui-ink);
		font: var(--ui-text-key);
	}

	@media (hover: hover) {
		.tab:hover:not(:disabled) {
			color: var(--ui-text);
		}

		.computer .tab:hover:not(:disabled) {
			background: var(--ui-raised);
		}

		.play:hover:not(:disabled) {
			filter: brightness(1.08);
		}

		.pinata:hover {
			background: var(--ui-raised);
		}
	}

	.tab:active:not(:disabled),
	.play:active:not(:disabled),
	.pinata:active {
		transform: scale(0.97);
	}

	.tab:disabled,
	.play:disabled {
		box-shadow: none;
		opacity: var(--ui-disabled);
		cursor: default;
	}

	.tab:focus,
	.play:focus,
	.pinata:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* Inside a phone's bar, so that the ring shows whole on its tone. */
	.tab:focus {
		outline-offset: calc(-1 * var(--ui-size-ring));
	}

	.computer .tab:focus,
	.controls:not(.computer) .moments:focus {
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (ui's Button.svelte says
	   how). */
	:global(html:not([data-gamepad])) .tab:focus:not(:focus-visible),
	:global(html:not([data-gamepad])) .play:focus:not(:focus-visible),
	:global(html:not([data-gamepad])) .pinata:focus:not(:focus-visible) {
		outline: none;
	}
</style>
