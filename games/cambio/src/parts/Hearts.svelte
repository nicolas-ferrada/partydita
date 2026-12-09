<script lang="ts">
	// The strip of hearts in the stage's slot: each player's face over their hearts, the player first,
	// faded and crossed out once out; or with 2, the pair's faces beside their shared hearts. A heart
	// just lost shows broken for a moment, and only once: nothing blinks. It lines up along the
	// square, in a row under it or a column beside it.
	import { Face, type GameSeat } from '@partydita/game-kit';
	import { untrack } from 'svelte';
	import { heartsBy, heartsLost, type HeartStrip } from '../hearts';
	import { HEART, HEART_BROKEN } from '../icons';

	let {
		strip,
		at,
		seatOf,
		label,
	}: {
		strip: HeartStrip;
		/** Where the slot is: under the square, or beside it. */
		at: 'below' | 'beside';
		seatOf: (id: string) => GameSeat | undefined;
		/** What one's place in it says to a screen reader, by id: the pair's under 'pair'. */
		label: (id: string) => string;
	} = $props();

	/** How long a heart just lost shows broken, in milliseconds. */
	const BROKEN_MS = 700;

	// The hearts each one lost last, by id, while they show broken, each for its own moment.
	let broken = $state<Readonly<Record<string, number>>>({});
	let before = untrack(() => heartsBy(strip));
	// Its timers, cleared as it goes: none of them is drawn.
	const timers: number[] = [];
	$effect(() => () => {
		for (const timer of timers) window.clearTimeout(timer);
	});
	$effect(() => {
		const now = heartsBy(strip);
		const lost = heartsLost(before, now);
		before = now;
		if (Object.keys(lost).length === 0) return;
		untrack(() => {
			broken = { ...broken, ...lost };
		});
		const timer = window.setTimeout(() => {
			broken = Object.fromEntries(Object.entries(broken).filter(([id]) => !(id in lost)));
		}, BROKEN_MS);
		timers.push(timer);
	});
</script>

{#snippet hearts(id: string, count: number, size: number)}
	<span class="hearts" aria-hidden="true">
		{#each { length: strip.max }, k (k)}
			{@const lost = k >= count && k < count + (broken[id] ?? 0)}
			<svg
				class={['heart', k < count && 'full', lost && 'lost']}
				viewBox="0 0 24 24"
				width={size}
				height={size}
			>
				<path d={lost ? HEART_BROKEN : HEART} />
			</svg>
		{/each}
	</span>
{/snippet}

<ul class={['strip', at, strip.mode]}>
	{#if strip.mode === 'duo'}
		<li class="pair" aria-label={label('pair')}>
			<span class="faces">
				{#each strip.players as id (id)}
					<Face seat={seatOf(id)} {id} size={24} />
				{/each}
			</span>
			{@render hearts('pair', strip.hearts, 16)}
		</li>
	{:else}
		{#each strip.rows as row (row.id)}
			<li class={['chip', row.out && 'out', row.you && 'you']} aria-label={label(row.id)}>
				<span class="face">
					<Face seat={seatOf(row.id)} id={row.id} size={24} />
					{#if row.out}
						<svg class="cross" viewBox="0 0 24 24" aria-hidden="true">
							<path d="M5,5 L19,19 M19,5 L5,19" />
						</svg>
					{/if}
				</span>
				{@render hearts(row.id, row.hearts, 7)}
			</li>
		{/each}
	{/if}
</ul>

<style>
	.strip {
		display: flex;
		flex-wrap: wrap;
		align-content: center;
		justify-content: center;
		gap: var(--ui-space-1) var(--ui-space-2);
		width: 100%;
		height: 100%;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.beside {
		flex-direction: column;
	}

	.chip,
	.pair {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
	}

	.pair {
		flex-direction: row;
		gap: var(--ui-space-2);
	}

	.beside .pair {
		flex-direction: column;
	}

	.beside.duo .hearts {
		flex-direction: column;
	}

	.face {
		position: relative;
		display: inline-flex;
	}

	.faces {
		display: flex;
		gap: 2px;
	}

	.beside .faces {
		flex-direction: column;
	}

	.out {
		opacity: 0.45;
	}

	.cross {
		position: absolute;
		inset: 0;
		fill: none;
		stroke: var(--kit-red);
		stroke-width: 3;
		stroke-linecap: round;
	}

	.hearts {
		display: flex;
		gap: 1px;
	}

	.heart {
		display: block;
		fill: rgb(var(--kit-ink-rgb) / 35%);
	}

	.full {
		fill: var(--kit-coral);
	}

	.lost {
		fill: var(--kit-red);
	}

	@media (prefers-reduced-motion: no-preference) {
		.lost {
			animation: drop 0.7s ease-out;
		}
	}

	@keyframes drop {
		from {
			transform: scale(1.6);
		}

		to {
			transform: scale(1);
		}
	}
</style>
