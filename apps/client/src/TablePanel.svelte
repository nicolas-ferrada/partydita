<script lang="ts">
	// A table's panel, where its game will go: the table's name, a note that the game will appear
	// there, the way back to the plaza and, while the plaza draws, the switch that hides it, with a
	// note when the plaza hid itself for being too slow.
	import { Button, type I18n } from '@partydita/ui';

	let {
		name,
		i18n,
		canHide,
		plazaHidden,
		tooSlow = false,
		onBack,
		onTogglePlaza,
	}: {
		name: string;
		i18n: I18n;
		/** Whether there is a plaza to hide or show. */
		canHide: boolean;
		plazaHidden: boolean;
		/** Whether the plaza hid itself, too slow on this device, and hasn't been shown since. */
		tooSlow?: boolean;
		onBack: () => void;
		onTogglePlaza: () => void;
	} = $props();

	const id = $props.id();
</script>

<section class="panel" aria-labelledby="{id}-name">
	<h2 id="{id}-name">{name}</h2>
	<p>{i18n.t('table.placeholder')}</p>
	{#if canHide && plazaHidden && tooSlow}
		<p role="status">{i18n.t('plaza.tooSlow')}</p>
	{/if}
	<div class="actions">
		<Button onclick={onBack}>{i18n.t('table.back')}</Button>
		{#if canHide}
			<Button quiet onclick={onTogglePlaza}>
				{i18n.t(plazaHidden ? 'table.showPlaza' : 'table.hidePlaza')}
			</Button>
		{/if}
	</div>
</section>

<style>
	/* From the top down, so that it follows the strip's edge as the strip moves. */
	.panel {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16px;
		padding: 24px 16px;
		text-align: center;
	}

	h2 {
		margin: 0;
		font-size: 1.75rem;
	}

	p {
		margin: 0;
		opacity: 0.8;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 12px;
	}
</style>
