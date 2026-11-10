<script lang="ts">
	// The writing's close over the locked sheet, as the production client's yellow banner: who called
	// STOP!, which shakes, or that the time is up, either beating once, and under it how the player's
	// last save went: on its way, sent, too late, or that it may not have gone through, with
	// "Try again"; none where nothing was saved, as on a stream page.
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
		/** How the player's last save went, or null where the screen saves nothing. */
		delivery: Delivery | null;
		play: Play;
		onretry: () => void;
	} = $props();

	const said = $derived(
		delivery === null
			? null
			: {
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
	{#if said !== null}
		<div class="delivery">
			<p role="status">
				<Icon icon={delivery === 'sent' ? KIT_ICONS.checkCircle : ICONS.cloudUpload} size={16} />
				<span>{said}</span>
			</p>
			{#if delivery === 'unsure'}
				<GameButton text narrow onclick={onretry}>{play.kit('kit.retry')}</GameButton>
			{/if}
		</div>
	{/if}
</Panel>

<style>
	p {
		margin: 0;
	}

	.called {
		font-size: 22px;
		font-weight: 900;
		text-align: center;
	}

	.delivery {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0 8px;
	}

	.delivery p {
		display: flex;
		align-items: center;
		gap: 6px;
	}
</style>
