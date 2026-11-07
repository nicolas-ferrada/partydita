<script lang="ts">
	// The notice where the device draws the plaza without its graphics card: that the plaza may run
	// slowly, how to turn hardware acceleration on wherever the player is, and the button that
	// dismisses it. Only the button does, by touch, mouse, Enter, Space or a gamepad's A: Escape and
	// B go back elsewhere, and a notice shown once mustn't go for good on a key meant for something
	// else.
	import type { MessageKey } from '@partydita/core';
	import { Button, type I18n } from '@partydita/ui';

	let {
		i18n,
		help,
		onDismiss,
	}: {
		i18n: I18n;
		/** The platform's help on turning hardware acceleration on. */
		help: MessageKey;
		onDismiss: () => void;
	} = $props();

	const id = $props.id();
</script>

<!-- data-notice names it for the CSP check, which expects it wherever the plaza draws on the CPU. -->
<section class="notice" aria-labelledby="{id}-title" data-notice="software">
	<h2 id="{id}-title">{i18n.t('softwareNotice.title')}</h2>
	<p>{i18n.t(help)}</p>
	<div class="dismiss">
		<Button onclick={onDismiss}>{i18n.t('softwareNotice.dismiss')}</Button>
	</div>
</section>

<style>
	/* In the plaza's ink, with its warm horizon's edge, whatever it shows over. */
	.notice {
		box-sizing: border-box;
		max-width: 560px;
		margin: 8px auto 0;
		padding: 12px 16px;
		border: 2px solid #ffb27a;
		border-radius: 12px;
		background: rgb(29 20 64 / 90%);
		color: #fff;
		filter: drop-shadow(0 2px 6px rgb(0 0 0 / 35%));
	}

	h2 {
		margin: 0 0 4px;
		font-size: 1rem;
	}

	p {
		margin: 0 0 12px;
		font-size: 0.9375rem;
	}

	.dismiss {
		display: flex;
		justify-content: flex-end;
	}
</style>
