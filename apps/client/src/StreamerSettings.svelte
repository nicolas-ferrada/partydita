<script lang="ts">
	// Streamer mode's settings, in its own sheet and in the settings' step for it: one switch,
	// "Streamer mode", which a finger, a mouse, the keyboard (Space, Enter) and a gamepad's A turn on
	// and off, a press on its words too, through whoever may ask first, and one line of help under it.
	// While it's off, a picture of where the secret card goes on the screen; while it's on, under
	// "Secret card", the card as it shows face down, and a switch for each game with secrets, by its
	// name and its tile's color, on while that game's secrets go into the card, turned the same ways.
	// Both pictures are only a look, which screen readers skip. The device keeps them all. It takes
	// the focus on the mode's switch as it shows, before the sheet it's in would take it on itself.
	import { PALETTE } from '@partydita/game-kit/palette';
	import { Icon, Row, Rows, type I18n } from '@partydita/ui';
	import { fromStore } from 'svelte/store';
	import type { ListedGame } from './gameHost/registry';
	import type { SecretGames } from './secretGames';
	import type { StreamerMode } from './streamerMode';

	let {
		i18n,
		mode,
		onTurn,
		secrets,
		games,
	}: {
		i18n: I18n;
		/** The device's streamer mode, which the switch shows. */
		mode: Pick<StreamerMode, 'subscribe'>;
		/** Turns it as the switch asks, or asks first. */
		onTurn: (on: boolean) => void;
		/** The games whose secrets go into the secret card, which their switches show and turn. */
		secrets: SecretGames;
		/** The games with secrets for the card, each with a switch, in this order. */
		games: readonly ListedGame[];
	} = $props();

	const id = $props.id();
	const modeState = $derived(fromStore(mode));
	const on = $derived(modeState.current);
	const secretsState = $derived(fromStore(secrets));
	const shown = $derived(secretsState.current);

	const focusSwitch = (settings: HTMLElement) => {
		settings.querySelector<HTMLElement>('[role="switch"]')?.focus();
	};
</script>

<div class="streamer" {@attach focusSwitch}>
	<Rows>
		<Row
			icon="camera"
			title={i18n.t('streamer.title')}
			{on}
			onchange={onTurn}
			describedby="{id}-line"
		/>
	</Rows>
	<p id="{id}-line" class="line">{i18n.t('streamer.hint')}</p>
	{#if !on}
		<!-- Where the card goes: a screen's lines, and the card at its corner. -->
		<div class="screen" aria-hidden="true">
			<span class="text"></span>
			<span class="text"></span>
			<span class="text"></span>
			<span class="corner">
				<Icon name="camera" small />
				<span>{i18n.t('streamer.secretCard')}</span>
			</span>
		</div>
	{:else if games.length > 0}
		<div class="card">
			<h3 id="{id}-card">{i18n.t('streamer.secretCard')}</h3>
			<!-- The card face down, as a game shows it. -->
			<div class="back" aria-hidden="true">
				<span class="disc"><Icon name="lock" /></span>
				<span class="words">
					<span class="said">{i18n.t('kit.secretDown')}</span>
					<span class="see">{i18n.t('kit.secretSee')}</span>
				</span>
				<span class="disc"><Icon name="move" /></span>
			</div>
			<p id="{id}-games" class="small">{i18n.t('streamer.secretGames')}</p>
			<div role="group" aria-labelledby="{id}-card" aria-describedby="{id}-games">
				<Rows>
					{#each games as game (game.id)}
						{@const hides = !shown.has(game.id)}
						{#snippet dot()}
							<span class="dot" style:background={PALETTE[game.entry.card.color]}></span>
						{/snippet}
						<Row
							title={game.entry.name[i18n.locale]}
							mark={dot}
							on={hides}
							onchange={(next) => secrets.set(game.id, next)}
						/>
					{/each}
				</Rows>
			</div>
		</div>
	{/if}
</div>

<style>
	.streamer,
	.card {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-4);
	}

	p,
	h3 {
		margin: 0;
	}

	.line {
		font: var(--ui-text-body);
	}

	.small {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	h3 {
		font: var(--ui-text-subheading);
	}

	/* A screen, its lines of text, and the card at its bottom corner, lifted off it. */
	.screen {
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		height: 150px;
		padding: var(--ui-space-4);
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
	}

	.text {
		width: 150px;
		max-width: 50%;
		height: var(--ui-space-3);
		border-radius: calc(var(--ui-space-3) / 2);
		background: var(--ui-raised);
	}

	.text:nth-child(2) {
		width: 110px;
	}

	.text:nth-child(3) {
		width: 130px;
	}

	/* The card's back, as the game draws it: the theme's two surfaces in stripes. */
	.corner,
	.back {
		background: repeating-linear-gradient(
			135deg,
			var(--ui-surface) 0 14px,
			var(--ui-raised) 14px 28px
		);
	}

	.corner {
		position: absolute;
		right: var(--ui-space-4);
		bottom: var(--ui-space-4);
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-2);
		width: 128px;
		height: 92px;
		padding: var(--ui-space-2);
		border-radius: var(--ui-radius-button-small);
		box-shadow: var(--ui-lift-1);
		font: var(--ui-text-key);
		text-align: center;
	}

	.back {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		padding: var(--ui-space-3) var(--ui-space-3) var(--ui-space-3) var(--ui-space-4);
		border-radius: var(--ui-radius-group);
	}

	.disc {
		display: grid;
		flex: none;
		place-items: center;
		width: var(--ui-size-round);
		height: var(--ui-size-round);
		border-radius: 50%;
		background: var(--ui-sheet);
		color: var(--ui-muted);
	}

	.words {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.said {
		font: var(--ui-text-subheading);
	}

	.see {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* A game's mark: its tile's color. */
	.dot {
		flex: none;
		width: var(--ui-space-3);
		height: var(--ui-space-3);
		border-radius: 50%;
	}
</style>
