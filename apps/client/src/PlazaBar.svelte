<script lang="ts">
	// The plaza's own controls at its foot: Friends, which opens the ways into a room, or the room's
	// own panel in one; Play, which sits the player at the table; and Profile, the player's avatar
	// with their rank's ring, which opens "Your profile". Friends and Play wait while the player may
	// not play yet. The first time on the device, a tip over Play says what it does, which screen
	// readers hear with it. The plaza shows through around them.
	// - On a phone, a bar along the foot, Play a big square in its middle rising over it.
	// - On a computer, a dock at the bottom left with Friends and Profile, each its icon and word in
	//   a row, and Play at the bottom right, its icon and word, with a key's hint while the keyboard
	//   or a controller is in use: Enter, or a controller's A.
	import { Avatar, Icon, TipBubble, type I18n, type Layout } from '@partydita/ui';

	let {
		i18n,
		layout,
		player,
		canPlay,
		busy,
		tip,
		friendsOpen,
		profileOpen,
		onFriends,
		onPlay,
		onProfile,
	}: {
		i18n: I18n;
		/** What the page is laid out for: a phone's bar, or a computer's dock and Play. */
		layout: Layout;
		/** The signed-in player, whose avatar Profile shows. */
		player: { readonly id: string; readonly name: string; readonly avatar: string | null };
		/** Whether the player may play now, which Friends and Play wait for. */
		canPlay: boolean;
		/** Whether the room Play asked for is on its way. */
		busy: boolean;
		/** Whether the first-time tip over Play shows. */
		tip: boolean;
		/** Whether Friends is open. */
		friendsOpen: boolean;
		/** Whether "Your profile" is open. */
		profileOpen: boolean;
		onFriends: () => void;
		onPlay: () => void;
		onProfile: () => void;
	} = $props();

	const id = $props.id();
	const computer = $derived(layout === 'computer');
</script>

{#snippet friendsTab()}
	<button
		type="button"
		class="tab"
		aria-haspopup="dialog"
		aria-expanded={friendsOpen}
		disabled={!canPlay}
		onclick={onFriends}
	>
		<span class="face"><Icon name="friends" /></span>
		{i18n.t('bar.friends')}
	</button>
{/snippet}

{#snippet profileTab(size: number)}
	<button
		type="button"
		class="tab"
		aria-haspopup="dialog"
		aria-expanded={profileOpen}
		onclick={onProfile}
	>
		<span class="face">
			<Avatar id={player.id} nickname={player.name} avatar={player.avatar} {size} />
		</span>
		{i18n.t('bar.profile')}
	</button>
{/snippet}

{#snippet tipOverPlay()}
	{#if tip}
		<div class="tip">
			<TipBubble id="{id}-tip" text={i18n.t('bar.playTip')} />
		</div>
	{/if}
{/snippet}

{#snippet playButton()}
	<button
		type="button"
		class="play"
		aria-describedby={tip ? `${id}-tip` : undefined}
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
			<span class="face">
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

{#if computer}
	<!-- The dock and Play along the foot, Play last, as the dock's tabs come first from the left. -->
	<div class="row">
		<div class="dock">
			{@render friendsTab()}
			{@render profileTab(26)}
		</div>
		<div class="corner">
			{@render tipOverPlay()}
			{@render playButton()}
		</div>
	</div>
{:else}
	<div class="foot">
		{@render tipOverPlay()}
		<div class="bar">
			{@render friendsTab()}
			{@render playButton()}
			{@render profileTab(30)}
		</div>
	</div>
{/if}

<style>
	/* A phone's: the tip, over Play, and the bar, along the foot, no wider than a phone's on a wider
	   screen. Only the bar takes presses: around it, they go through to the plaza. */
	.foot {
		display: flex;
		flex-direction: column;
		align-items: center;
		margin: 0 auto;
		width: 100%;
		max-width: var(--ui-size-sheet-width);
		pointer-events: none;
	}

	/* Not on a screen too short for it beside the plaza, as a phone turned sideways or a page zoomed
	   in: it waits for a taller one, as it shows until the player first sits. */
	@media (max-height: 500px) {
		.tip {
			display: none;
		}
	}

	/* Three alike, Play in the middle. It keeps the room Play rises into over it, as the boards draw
	   Play: centered on the bar, 36 px taken off its top, so 26 px over it. */
	.bar {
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

	/* A computer's: the dock at the left and Play at the right, on one line along the foot. Only they
	   take presses: between them, the plaza does. */
	.row {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: var(--ui-space-4);
		pointer-events: none;
	}

	/* Friends and Profile side by side, on the surface tone, lifted. */
	.dock {
		display: flex;
		gap: var(--ui-space-2);
		padding: var(--ui-space-2);
		border-radius: var(--ui-radius-dock);
		background: var(--ui-surface);
		box-shadow: var(--ui-lift-2);
		pointer-events: auto;
	}

	/* Play, with the tip over it, its right edge on Play's, so that it keeps the screen's inset, its
	   arrow pointing at Play: out of the row's height, since the plaza's camera keeps the player clear
	   of the row alone. Taps on the tip go through to the plaza. */
	.corner {
		position: relative;
		pointer-events: auto;
	}

	.corner .tip {
		position: absolute;
		right: 0;
		bottom: calc(100% + var(--ui-space-2));
		width: max-content;
		pointer-events: none;
	}

	/* Friends and Profile: a picture and a word. */
	.tab {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		min-width: 0;
		margin: 0;
		border: 0;
		background: transparent;
		cursor: pointer;
		/* No double-tap zoom, so a tap opens it at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/* On a phone, the picture over the word, quieter than words until a mouse comes over. */
	.bar .tab {
		flex-direction: column;
		justify-content: center;
		gap: var(--ui-space-1);
		height: 100%;
		padding: 0 var(--ui-space-1);
		border-radius: var(--ui-radius-bar);
		color: var(--ui-muted);
		font: var(--ui-text-tab);
	}

	/* On a computer, the picture before the word, the dock's tab's height, in the words' tone, with
	   the icon quieter. The one whose panel is open shows raised, as it does under a mouse. */
	.dock .tab {
		gap: var(--ui-space-2);
		height: var(--ui-size-control);
		padding: 0 var(--ui-space-3) 0 var(--ui-space-4);
		border-radius: var(--ui-radius-dock-tab);
		color: var(--ui-text);
		font: var(--ui-text-button);
	}

	.dock .tab[aria-expanded='true'] {
		background: var(--ui-raised);
	}

	/* As tall as the avatar, so that both words sit on one line. */
	.face {
		display: grid;
		place-items: center;
		height: var(--ui-size-chip);
	}

	.dock .face {
		height: auto;
		color: var(--ui-muted);
	}

	/* Play: the primary. */
	.play {
		box-sizing: border-box;
		margin: 0;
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

	/* On a phone, a square, its icon over its word. */
	.bar .play {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-1);
		justify-self: center;
		width: var(--ui-size-play);
		height: var(--ui-size-play);
		margin-top: calc(-1 * var(--ui-size-play-rise));
	}

	.bar .play :global(svg) {
		width: var(--ui-size-icon-large);
		height: var(--ui-size-icon-large);
	}

	/* On a computer, its icon beside its word, and a key's hint after them while one shows: what
	   shows centered over what it takes with Enter's hint, which never shows. */
	.corner .play {
		display: grid;
		height: var(--ui-size-play);
		padding: 0 var(--ui-space-6);
	}

	.fit,
	.corner .face {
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

	.corner .face {
		height: auto;
		color: inherit;
	}

	.corner .play :global(svg) {
		width: var(--ui-size-icon);
		height: var(--ui-size-icon);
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
		.bar .tab:hover:not(:disabled) {
			color: var(--ui-text);
		}

		.dock .tab:hover:not(:disabled) {
			background: var(--ui-raised);
		}

		.play:hover:not(:disabled) {
			filter: brightness(1.08);
		}
	}

	.tab:active:not(:disabled),
	.play:active:not(:disabled) {
		transform: scale(0.97);
	}

	.tab:disabled,
	.play:disabled {
		box-shadow: none;
		opacity: var(--ui-disabled);
		cursor: default;
	}

	.tab:focus,
	.play:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* Inside the bar, so that the ring shows whole on its tone. */
	.bar .tab:focus {
		outline-offset: calc(-1 * var(--ui-size-ring));
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (ui's Button.svelte says
	   how). */
	:global(html:not([data-gamepad])) .tab:focus:not(:focus-visible),
	:global(html:not([data-gamepad])) .play:focus:not(:focus-visible) {
		outline: none;
	}
</style>
