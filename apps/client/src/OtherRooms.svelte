<script lang="ts">
	// In a public room's panel, for anyone in it, seated or in its audience: "Other rooms", and under
	// it a group of rows, one a way each, as a setting's rows. First a public room in each other
	// language the build offers, out of streamer mode, each named in its own language, as the lobby's
	// chip names them, the globe before it, and at its end how many play in public rooms in it now,
	// the people's icon and the number, which screen readers hear in full, in the language on screen;
	// none while that isn't known. Then, where home is the player's own room, that room, a lock
	// before it. In a private room, out of streamer mode, "Public rooms" in its place, over the same
	// rows for a public room in each language the build offers, the one on screen first. A press
	// looks for its room, the row busy meanwhile, and goes at once, or from a private room someone
	// else is in, or any inside an Activity, after the question; why none came shows under the row
	// pressed, whose press goes again. The counts are asked as the ways by language show, and again
	// every so often while they stay.
	import { localeGoTo, localeTag } from '@partydita/core';
	import { Chip, Icon, type I18n } from '@partydita/ui';
	import type { Snippet } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { playingNow, type PeopleWatch } from './publicPeople';
	import { panelWays, type Destination, type PublicWays, type ShownWay } from './publicWays';
	import type { Home } from './rooms';

	let {
		i18n,
		ways,
		people,
		home,
	}: {
		i18n: I18n;
		/** The ways out of a public room, or from a private room to one, and a press on one. */
		ways: Pick<PublicWays, 'subscribe' | 'state' | 'go'>;
		/** How many play in public rooms in each language, asked while the ways by language show. */
		people: PeopleWatch;
		/** Where the player goes home: only their own room is a way from here. */
		home: Home;
	} = $props();

	const id = $props.id();
	const waysState = $derived(fromStore(ways));
	const counts = $derived(fromStore(people));
	const shown = $derived(
		panelWays(waysState.current, i18n.offered, home, counts.current, i18n.locale),
	);
	// In a public room, or a private room that has ways, out of streamer mode, whatever the counts
	// say, which they're asked for.
	const counting = $derived(
		(waysState.current.room !== undefined || waysState.current.privateRoom === true) &&
			!waysState.current.streaming,
	);
	$effect(() => (counting ? people.watch() : undefined));
	// What the rows are: a public room's other rooms, or from a private room, public rooms.
	const heading = $derived(
		waysState.current.room === undefined ? 'room.publicRooms' : 'room.otherRooms',
	);
	const number = $derived(new Intl.NumberFormat(i18n.locale));
	const go = (to: Destination) => void ways.go('panel', to);
</script>

{#if shown && (shown.languages.length > 0 || shown.mine)}
	<section class="other" aria-labelledby="{id}-title">
		<h3 id="{id}-title">{i18n.t(heading)}</h3>
		<ul class="ways">
			{#each shown.languages as way (way.to)}
				<li>
					{#snippet count()}
						{#if way.people !== undefined}
							<Chip
								icon="friends"
								text={number.format(way.people)}
								label={playingNow(i18n.t, way.people)}
							/>
						{/if}
					{/snippet}
					{@render row(way, 'globe', localeGoTo(way.to), localeTag(way.to), count)}
				</li>
			{/each}
			{#if shown.mine}
				<li>{@render row(shown.mine, 'lock', i18n.t('room.mine'))}</li>
			{/if}
		</ul>
	</section>
{/if}

<!-- A way's row: its icon, its name, in its language, and what it shows at its end; why none came
     under it. -->
{#snippet row(way: ShownWay, icon: 'globe' | 'lock', name: string, lang?: string, end?: Snippet)}
	<button
		type="button"
		class="way"
		aria-busy={way.finding || undefined}
		onclick={() => {
			if (!way.finding) go(way.to);
		}}
	>
		<span class="icon"><Icon name={icon} /></span>
		<span class="name" {lang}>{name}</span>
		{@render end?.()}
	</button>
	{#if way.failure}
		<p class="failure" role="alert">{i18n.t(way.failure)}</p>
	{/if}
{/snippet}

<style>
	.other {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
	}

	h3 {
		margin: 0;
		font: var(--ui-text-subheading);
	}

	/* A group of rows, as who's in the room: each way on a row with a thin line under it. */
	.ways {
		margin: 0;
		padding: 0;
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
		list-style: none;
	}

	.ways li:not(:last-child) {
		border-bottom: var(--ui-size-divider) solid var(--ui-raised);
	}

	/* Its name wraps where the row is narrow, as on a phone in Portuguese, and the count stays whole
	   at its end. */
	.way {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		width: 100%;
		min-height: var(--ui-size-row);
		margin: 0;
		padding: var(--ui-space-2) var(--ui-space-4);
		border: 0;
		border-radius: 0;
		background: transparent;
		color: var(--ui-text);
		font: var(--ui-text-option);
		text-align: start;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.way[aria-busy='true'] {
		cursor: progress;
	}

	/* The group's corners, so that a ring or a mouse's shade on its first or last row follows them. */
	.ways li:first-child .way {
		border-top-left-radius: var(--ui-radius-group);
		border-top-right-radius: var(--ui-radius-group);
	}

	.ways li:last-child .way {
		border-bottom-left-radius: var(--ui-radius-group);
		border-bottom-right-radius: var(--ui-radius-group);
	}

	@media (hover: hover) {
		.way:hover {
			background: rgb(var(--ui-sheet-rgb) / 50%);
		}
	}

	.way:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (Button.svelte says how). */
	:global(html:not([data-gamepad])) .way:focus:not(:focus-visible) {
		outline: none;
	}

	.icon {
		display: flex;
		flex: none;
		color: var(--ui-muted);
	}

	.name {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.failure {
		margin: 0;
		padding: 0 var(--ui-space-4) var(--ui-space-3);
		font: var(--ui-text-small);
	}
</style>
