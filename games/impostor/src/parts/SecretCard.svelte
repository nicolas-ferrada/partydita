<script lang="ts">
	// The player's own card, on the design system's card: their word big in yellow under "Your
	// word", or the masks in their disc and that they're the impostor, with the category only the
	// impostor needs, each part centered under the one before. Big at the role's reveal, with their
	// hint; beside the clues and the discussion, a smaller reminder. Either is as tall whichever face
	// shows and whichever role it holds. Only ever drawn from their private view, on their own
	// screen. Where the options hide it, it's face down until tapped, its back striped as the secret
	// card's, and a tap turns it back, so that nobody beside them reads it: the whole card is the
	// button, and the new face turns in. The big one, at the role's reveal, flips in as it shows.
	import { Icon } from '@partydita/game-kit';
	import type { HideWordMode } from '@partydita/protocol';
	import { ICONS } from '../icons';
	import type { Play } from '../play';
	import type { Card } from '../screen';

	let {
		card,
		hideWord,
		play,
		big = false,
	}: {
		card: Card;
		hideWord: HideWordMode;
		play: Play;
		/** The role's reveal, rather than a reminder beside a phase. */
		big?: boolean;
	} = $props();

	let shown = $state(false);
	// The face turns in only once the player turned it: what first shows is how it is.
	let turned = $state(false);
	const hides = $derived(hideWord !== 'off');
	const open = $derived(card.kind !== 'none' && (!hides || shown));

	const turn = (): void => {
		shown = !shown;
		turned = true;
	};

	// The two faces a card can have at the role's reveal, with nothing of a player's in them: the word
	// and the category blank, each a line of its own type.
	const BLANK = ' ';
	const NO_CATEGORY = { id: '', name: BLANK, emoji: '' };
	const ROOMS: readonly Card[] = [
		{ kind: 'civilian', word: BLANK, category: NO_CATEGORY },
		{ kind: 'impostor', category: NO_CATEGORY },
	];
</script>

{#snippet face(of: Card)}
	{#if of.kind === 'civilian'}
		<span class="label">{play.t('card.word')}</span>
		<span class="word">{of.word}</span>
		{#if big}
			<span class="hint">{play.t('card.civilianHint')}</span>
		{/if}
	{:else if of.kind === 'impostor'}
		<span class="you">
			<span class="masks"><Icon icon={ICONS.masks} size={big ? 34 : 22} /></span>
			<span class="impostor">{play.t('card.impostor')}</span>
		</span>
		{#if big}
			<span class="hint">{play.t('card.impostorHint')}</span>
		{/if}
		<span class="label">{play.t('card.category', { name: of.category.name })}</span>
	{/if}
{/snippet}

{#snippet sides()}
	<span class="sides">
		{#if big}
			<!-- Both roles' faces, empty of the player's and unseen, the same on every player's screen:
			     the big card is as tall as the taller, face down and face up, before the round's card
			     comes as after, so nothing under it moves as it turns, and its height says no role. -->
			{#each ROOMS as room (room.kind)}
				<span class="room" aria-hidden="true">
					{@render face(room)}
					{#if hides}
						<span class="hide">&nbsp;</span>
					{/if}
				</span>
			{/each}
		{:else}
			<!-- The word's face, empty and unseen, so that nothing under the reminder moves as it
			     turns or as the round's card comes, and its back is the same height for either role. -->
			<span class="room" aria-hidden="true">
				<span class="label">&nbsp;</span>
				<span class="word">&nbsp;</span>
				{#if hides}
					<span class="hide">&nbsp;</span>
				{/if}
			</span>
		{/if}
		{#key open}
			<span class={{ side: true, turned }}>
				{#if open}
					{@render face(card)}
					{#if hides}
						<span class="hide">
							<Icon icon={ICONS.eyeOff} size={16} />
							{play.t('card.tapToHide')}
						</span>
					{/if}
				{:else}
					<span class="see">
						<Icon icon={ICONS.eye} size={big ? 32 : 22} />
						{play.t('card.tapToSee')}
					</span>
				{/if}
			</span>
		{/key}
	</span>
{/snippet}

<div class={{ flip: big }}>
	{#if hides}
		<button
			type="button"
			class={{ card: true, big, down: !open }}
			aria-pressed={open}
			disabled={card.kind === 'none'}
			onclick={turn}
		>
			{@render sides()}
		</button>
	{:else}
		<div class={{ card: true, big, down: !open }}>
			{@render sides()}
		</div>
	{/if}
</div>

<style>
	/* The big card turns in as the round starts, a little past and back. */
	.flip {
		animation: flip 520ms cubic-bezier(0.175, 0.885, 0.32, 1.275);
	}

	@keyframes flip {
		from {
			transform: perspective(1000px) rotateY(70deg);
		}
	}

	/* As wide as its column, up to the production client's, and centered in a wider one. */
	.card {
		box-sizing: border-box;
		display: block;
		width: 100%;
		max-width: var(--kit-piece);
		min-height: var(--ui-size-control);
		margin: 0 auto;
		padding: var(--ui-space-3) var(--ui-space-4);
		border: 0;
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
		color: var(--ui-text);
		font: var(--ui-text-body);
		text-align: center;
	}

	.big {
		padding: var(--ui-space-6) var(--ui-space-5);
	}

	/* Its back, face down: the secret card's stripes, in the theme's two surfaces. */
	.down {
		background: repeating-linear-gradient(
			135deg,
			var(--ui-surface) 0 14px,
			var(--ui-raised) 14px 28px
		);
	}

	button.card {
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	button.card:disabled {
		cursor: default;
	}

	button.card:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) button.card:focus:not(:focus-visible) {
		outline: none;
	}

	/* Its face and its kept place share one cell, so that it's as tall as the taller.
	   Within the card rather than the card itself, a button where it turns, which older browsers
	   don't lay out as a grid. */
	.sides {
		display: grid;
	}

	/* One face at a time: the new one turns in from the side, never edge-on, so it's tappable from
	   the first frame. Each part under the one before, centered: the word, or that they're the
	   impostor, is the card's main line. */
	.side,
	.room {
		grid-area: 1 / 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-1);
		min-width: 0;
	}

	.room {
		visibility: hidden;
	}

	.big .side,
	.big .room {
		gap: var(--ui-space-2);
	}

	.side.turned {
		animation: turn 320ms linear;
	}

	@keyframes turn {
		from {
			transform: perspective(1000px) rotateY(70deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.flip,
		.side.turned {
			animation: none;
		}
	}

	.label {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* The board's own size for the word, bigger than the type scale's title. */
	.word {
		min-width: 0;
		color: var(--kit-yellow);
		font-size: 22px;
		font-weight: 700;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}

	.big .word {
		font-size: 44px;
		line-height: 1.1;
	}

	.you {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		min-width: 0;
	}

	.big .you {
		flex-direction: column;
		gap: var(--ui-space-3);
	}

	/* At the reveal, the masks in a disc of the game's pink, in ink. */
	.masks {
		display: inline-flex;
		flex: none;
	}

	.big .masks {
		align-items: center;
		justify-content: center;
		width: 64px;
		height: 64px;
		border-radius: 50%;
		background: var(--kit-pink);
		color: var(--kit-ink);
	}

	.impostor {
		font: var(--ui-text-subheading);
	}

	.big .impostor {
		font: var(--ui-text-title);
	}

	.hint {
		font: var(--ui-text-body);
	}

	.see {
		display: inline-flex;
		flex: 1;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-2);
		font: var(--ui-text-label);
	}

	.big .see {
		flex-direction: column;
	}

	.hide {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-1);
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* On a phone turned sideways, whose height is short, the reminder in one line. */
	:global(html[data-sideways]) .card:not(.big) {
		padding-block: var(--ui-space-2);
	}

	:global(html[data-sideways]) .card:not(.big) :is(.side, .room) {
		flex-flow: row wrap;
		gap: var(--ui-space-1) var(--ui-space-3);
	}
</style>
