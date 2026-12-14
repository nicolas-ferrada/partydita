<script lang="ts">
	// In the settings, under the language picker, while the player is in a public room in another
	// language than the one picked, which a public room never changes, out of streamer mode: the
	// room's language, the globe before it and its own name at the line's end, as a setting's value,
	// and under it the way to a public room in the language picked, as wide as the sheet, busy while
	// its room is looked for. It goes at once, in any phase, and where none came, says why under it,
	// its press going again.
	import { localeGoTo, localeName, localeTag } from '@partydita/core';
	import { Button, Icon, type I18n } from '@partydita/ui';
	import { fromStore } from 'svelte/store';
	import { settingsWay, type PublicWays } from './publicWays';

	let {
		i18n,
		ways,
	}: {
		i18n: I18n;
		/** The ways out of a public room, and a press on one. */
		ways: Pick<PublicWays, 'subscribe' | 'state' | 'go'>;
	} = $props();

	const waysState = $derived(fromStore(ways));
	const way = $derived(settingsWay(waysState.current, i18n.locale));
</script>

{#if way}
	{@const to = way.to}
	<div class="public">
		<p class="here">
			<Icon name="globe" />
			<span class="label">{i18n.t('room.languageHere')}</span>
			<span class="room" lang={localeTag(way.room)}>{localeName(way.room)}</span>
		</p>
		<Button wide busy={way.finding} onclick={() => void ways.go('settings', to)}>
			{localeGoTo(to)}
		</Button>
		{#if way.failure}
			<p class="failure" role="alert">{i18n.t(way.failure)}</p>
		{/if}
	</div>
{/if}

<style>
	.public {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
	}

	/* Its name at the line's end, where it fits, and under the label where it doesn't. */
	.here {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-1) var(--ui-space-3);
		margin: 0;
		font: var(--ui-text-body);
	}

	.here > :global(svg) {
		flex: none;
		color: var(--ui-muted);
	}

	.label {
		flex: 1;
	}

	.room {
		color: var(--ui-muted);
	}

	.failure {
		margin: 0;
		font: var(--ui-text-small);
	}
</style>
