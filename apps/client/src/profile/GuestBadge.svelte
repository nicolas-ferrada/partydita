<script lang="ts">
	// The guest's badge, as the production client draws it beside a guest's name: "Guest", in yellow.
	import { PALETTE, rgbOf } from '@partydita/game-kit/palette';
	import type { I18n } from '@partydita/ui';

	let { i18n }: { i18n: Pick<I18n, 't'> } = $props();
</script>

<span class="badge" style:--yellow={PALETTE.yellow} style:--yellow-rgb={rgbOf(PALETTE.yellow)}>
	{i18n.t('profile.guest')}
</span>

<style>
	.badge {
		display: inline-block;
		padding: 2px 8px;
		border: 1px solid rgb(var(--yellow-rgb) / 60%);
		border-radius: 8px;
		background: rgb(var(--yellow-rgb) / 15%);
		color: var(--yellow);
		font-size: 0.75rem;
		font-weight: 700;
		white-space: nowrap;
	}
</style>
