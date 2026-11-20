<script lang="ts">
	// The writing's close over the locked sheet, as the production client's yellow banner: who called
	// STOP!, which shakes, or that the time is up, either beating once, and under it, in a chip, how
	// the player's last save went: on its way, sent, in the success it is, too late, or that it may
	// not have gone through, with "Try again".
	import { GameButton, Icon, ICONS as KIT_ICONS, Panel, Pop, Shake } from '@partydita/game-kit';
	import { ICONS } from '../icons';
	import type { Play } from '../play';
	import type { Delivery } from '../sheet';

	let {
		round,
		by,
		delivery,
		play,
		onretry,
	}: {
		/** The round, which it beats and shakes once for. */
		round: number;
		/** Who called STOP!, by name, or null as the time ran out. */
		by: string | null;
		delivery: Delivery;
		play: Play;
		onretry: () => void;
	} = $props();

	const said = $derived(
		{
			sending: play.t('closing.sending'),
			sent: play.t('closing.sent'),
			late: play.t('closing.late'),
			unsure: play.t('closing.unsure'),
		}[delivery],
	);
</script>

<Panel highlight yellow>
	<Shake trigger={by === null ? null : round}>
		<Pop trigger={round} to={1.35} duration={500}>
			<p class="called">
				{by === null ? play.t('closing.timeUp') : play.t('closing.bastaBy', { name: by })}
			</p>
		</Pop>
	</Shake>
	<div class="delivery">
		<p class={{ said: true, sent: delivery === 'sent' }} role="status">
			<Icon icon={delivery === 'sent' ? KIT_ICONS.check : ICONS.cloudUpload} size={16} />
			<span>{said}</span>
		</p>
		{#if delivery === 'unsure'}
			<GameButton look="secondary" small narrow onclick={onretry}>
				{play.kit('kit.retry')}
			</GameButton>
		{/if}
	</div>
</Panel>

<style>
	p {
		margin: 0;
	}

	.called {
		font: var(--ui-text-heading);
		text-align: center;
	}

	.delivery {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-2);
		margin-top: var(--ui-space-2);
	}

	/* A chip, grown to a second line where its words need one. */
	.said {
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-1);
		min-height: var(--ui-size-chip);
		padding: var(--ui-space-1) var(--ui-space-3);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-raised);
		color: var(--ui-text);
		font: var(--ui-text-chip);
	}

	.sent {
		background: var(--ui-success);
		color: var(--ui-ink);
	}
</style>
