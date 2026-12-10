<script lang="ts">
	// The demo's game, played as an action game plays, on its stage: a dot that grows while the one
	// button is held and shrinks back once it's let go, moved a step at a time, 60 to a second, and
	// drawn on every frame between its last step and the next; a click as the button is pressed, at
	// once; the dot in a color of its own for what the last press was, a tap, a hold or a swipe; and a
	// shake for a swipe. In the slot, three dots where a game's hearts would go. The last input, with
	// its times, shows on its root for a headless browser to read (`data-*`).
	import type { GameSound, ServerClock } from '@partydita/game-kit';
	import ActionStage from '@partydita/game-kit/ActionStage';
	import type { ButtonInput, Gesture } from '@partydita/game-kit/oneButton';
	import { localSoundsOf } from '@partydita/game-kit/sound';
	import { startStepLoop } from '@partydita/game-kit/stepLoop';
	import Theme from '@partydita/game-kit/Theme';
	import { untrack } from 'svelte';
	import { dotAfter } from './dot';

	let {
		sound,
		clock,
		label,
	}: {
		sound: GameSound;
		clock: ServerClock;
		/** The stage's name for screen readers. */
		label: string;
	} = $props();

	// The dot at its least, as a share of the square.
	const LEAST = 0.2;

	// The page's sound, which the demo is given once, as a game is.
	const sounds = localSoundsOf(
		untrack(() => sound),
		['tap'],
	);

	// The play, which only the steps move: whether the button is held, and the dot's growth after the
	// last step and the one before it, which a frame draws between.
	let held = false;
	let growth = 0;
	let before = 0;

	let pressed = $state(false);
	let last = $state<Gesture | null>(null);
	let swipes = $state<number | null>(null);
	let presses = $state(0);
	let input = $state.raw<ButtonInput | null>(null);

	const take = (next: ButtonInput): void => {
		input = next;
		if (next.kind === 'press') {
			held = true;
			pressed = true;
			presses += 1;
			sounds.play('tap');
		} else if (next.kind === 'release') {
			held = false;
			pressed = false;
			last = next.gesture;
		} else {
			swipes = (swipes ?? 0) + 1;
		}
	};

	// The loop runs while the dot shows, which it draws by its transform alone.
	const play = (dot: HTMLElement): (() => void) => {
		const loop = startStepLoop({
			step: () => {
				before = growth;
				growth = dotAfter(growth, held);
			},
			draw: (alpha) => {
				const at = before + (growth - before) * alpha;
				dot.style.transform = `scale(${LEAST + (1 - LEAST) * at})`;
			},
		});
		return () => loop.stop();
	};
</script>

<Theme>
	<div
		class="world"
		data-input={input === null ? undefined : input.kind}
		data-gesture={last ?? undefined}
		data-time={input?.time}
		data-server-time={input?.serverTime ?? undefined}
		data-held={input?.kind === 'release' ? input.held : undefined}
		data-presses={presses}
	>
		<ActionStage {label} {clock} onInput={take} shake={swipes}>
			<div class="board">
				<div class={['dot', pressed ? 'pressed' : last]} {@attach play}></div>
			</div>
			{#snippet side(at)}
				<div class={['lives', at]} aria-hidden="true">
					<span class="life"></span>
					<span class="life"></span>
					<span class="life"></span>
				</div>
			{/snippet}
		</ActionStage>
	</div>
</Theme>

<style>
	.world {
		height: 100%;
		background: linear-gradient(var(--kit-top), var(--kit-bottom));
	}

	.board {
		position: absolute;
		inset: 0;
		border-radius: var(--ui-radius-card);
		background: rgb(var(--kit-ink-rgb) / 35%);
	}

	.dot {
		position: absolute;
		inset: 0;
		border-radius: 50%;
		background: var(--kit-pink);
		transform: scale(0.2);
	}

	.pressed {
		background: var(--kit-coral);
	}

	.tap {
		background: var(--kit-yellow);
	}

	.hold {
		background: var(--kit-mint);
	}

	.swipe {
		background: var(--kit-sky);
	}

	.lives {
		display: flex;
		gap: var(--ui-space-2);
	}

	.beside {
		flex-direction: column;
	}

	.life {
		width: var(--ui-space-4);
		height: var(--ui-space-4);
		border-radius: 50%;
		background: var(--kit-red);
	}
</style>
