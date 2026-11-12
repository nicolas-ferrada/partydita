<script lang="ts">
	// The audience's top, as the production client draws it on a game's end: in a panel, the
	// audience's face and "Audience top", then each of its best three by the room's points, with its
	// place, its name and its points, "1. Ana … 120". The room sends it, best first: nothing's ranked
	// here.
	import { AUDIENCE_SEAT, type AudienceLeader } from '@partydita/protocol';
	import Face from './Face.svelte';
	import Panel from './Panel.svelte';
	import type { KitTranslate } from './texts';

	let {
		kit,
		top,
	}: {
		kit: KitTranslate;
		/** The audience's best, as the room sends them. */
		top: readonly AudienceLeader[];
	} = $props();

	const id = $props.id();
</script>

<Panel>
	<p class="title">
		<Face seat={undefined} id={AUDIENCE_SEAT} size={22} />
		<span id="{id}-title">{kit('kit.audienceTop')}</span>
	</p>
	<ol class="leaders" aria-labelledby="{id}-title">
		{#each top as leader, i (leader.id)}
			<li>
				<span class="place">{i + 1}.</span>
				<span class="name">{leader.name}</span>
				<span class="points">{leader.points}</span>
			</li>
		{/each}
	</ol>
</Panel>

<style>
	.title {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		margin: 0;
		font: var(--ui-text-subheading);
	}

	.leaders {
		margin: var(--ui-space-2) 0 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		align-items: center;
		padding: 2px 0;
	}

	.place {
		flex: none;
		width: 22px;
		font-weight: 700;
	}

	.name {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.points {
		flex: none;
		margin-left: var(--ui-space-2);
		font-weight: 700;
	}
</style>
