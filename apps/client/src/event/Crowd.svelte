<script lang="ts">
	// Who is at the event, on the big screen while it waits: everyone standing in the plaza as their
	// character, their name at their feet, the newest in front. The more there are, the smaller they
	// stand, and past what fits, how many more. Each one jumps in as they come.
	import type { EventPerson } from '@partydita/protocol';
	import Figure from './Figure.svelte';
	import { characterOf, crowdSize } from './look';

	let { people }: { people: readonly EventPerson[] } = $props();

	const { across, rows, body, letters } = $derived(crowdSize(people.length));
	// One place of a full plaza says how many more there are.
	const shown = $derived(
		people.slice(-(people.length > across * rows ? across * rows - 1 : across * rows)).reverse(),
	);
</script>

<ul style:--across={across} style:--body={body}>
	{#each shown as { id, name }, i (id)}
		<li>
			<Figure character={characterOf(id)} motion="idle" beat={people.length - i} />
			<!-- A long name takes smaller letters before it's cut. -->
			<span class="name" style:--fit={Math.max(0.68, Math.min(1, letters / name.length))}
				>{name}</span
			>
		</li>
	{/each}
	{#if people.length > shown.length}
		<li class="more"><span>+{people.length - shown.length}</span></li>
	{/if}
</ul>

<style>
	/* The front row at the foot, and the others behind it. */
	ul {
		--place: calc(100% / var(--across));
		display: flex;
		flex-wrap: wrap-reverse;
		justify-content: center;
		align-content: flex-start;
		width: 100%;
	}

	li {
		position: relative;
		box-sizing: border-box;
		width: var(--place);
		padding: 0.2em 0.2em 0;
		text-align: center;
		animation: arrive 0.55s cubic-bezier(0.175, 0.885, 0.32, 1.275);
	}

	li :global(.figure) {
		width: calc(var(--body) * 100%);
		margin: 0 auto;
	}

	.name {
		position: relative;
		display: inline-block;
		box-sizing: border-box;
		max-width: 100%;
		margin-top: -0.2em;
		padding: 0 0.45em;
		overflow: hidden;
		border-radius: 1em;
		background: var(--ui-prop-ink);
		font: 600 calc(var(--fit) * 1em) / calc(1.55 / var(--fit)) var(--event-font);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.more {
		align-self: center;
	}

	.more span {
		display: inline-block;
		padding: 0.25em 0.6em;
		border-radius: 1em;
		background: var(--ui-prop-ink);
		color: var(--ui-primary);
		font: 600 1.6em / 1 var(--event-font);
	}

	@keyframes arrive {
		from {
			transform: translateY(60%) scale(0.3);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		li {
			animation: none;
		}
	}
</style>
