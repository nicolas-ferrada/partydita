<script lang="ts">
	// The notice where the device draws the plaza without its graphics card: that the plaza may run
	// slowly, how to turn hardware acceleration on wherever the player is, and the button that
	// dismisses it. Only the button does, by touch, mouse, Enter, Space or a gamepad's A: Escape and
	// B go back elsewhere, and a notice shown once mustn't go for good on a key meant for something
	// else.
	import type { MessageKey } from '@partydita/core';
	import { Notice, type I18n } from '@partydita/ui';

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
</script>

<!-- data-notice names it for the CSP check, which expects it wherever the plaza draws on the CPU. -->
<Notice
	data-notice="software"
	icon="cube"
	title={i18n.t('softwareNotice.title')}
	line={i18n.t(help)}
	action={{ label: i18n.t('softwareNotice.dismiss'), onPress: onDismiss }}
/>
