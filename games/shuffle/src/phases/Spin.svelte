<script lang="ts">
	// The spin, for now: the game the wheel lands on, by its name. Its ticket draws the wheel.
	import type { GameTranslate } from '@partydita/game-kit';
	import type { en } from '../texts/en';

	let {
		t,
		next,
	}: {
		t: GameTranslate<typeof en>;
		/** The game the wheel lands on, by name. */
		next: string;
	} = $props();
</script>

<div class="spin">
	<p class="up">{t('upNext')}</p>
	<p class="next">{next}</p>
</div>

<style>
	.spin {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		padding: 20px 0;
		text-align: center;
	}

	p {
		margin: 0;
	}

	.up {
		color: rgb(255 255 255 / 75%);
		font-size: 16px;
		font-weight: 700;
	}

	.next {
		font-size: 38px;
		font-weight: 900;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}
</style>
