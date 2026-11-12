<script lang="ts">
	// The guest's badge beside a guest's name: "Guest", on the tip's pink with ink words, within the
	// name's line.
	import type { I18n } from '@partydita/ui';

	let { i18n }: { i18n: Pick<I18n, 't'> } = $props();
</script>

<span class="badge">{i18n.t('profile.guest')}</span>

<style>
	/* A chip within a line of words, no taller than the line it sits in. */
	.badge {
		display: inline-block;
		padding: 1px var(--ui-space-2);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-tip);
		color: var(--ui-ink);
		font: var(--ui-text-chip);
		line-height: 1.4;
		white-space: nowrap;
	}
</style>
