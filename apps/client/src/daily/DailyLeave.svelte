<script lang="ts">
	// Asking before leaving the Daily Trivia mid-question: a small dialog over its screen, "You can
	// continue later; that question counts as wrong.", with "Leave" and "Stay". It opens with the
	// focus on "Stay", so that a press meant for something else never leaves, and gives the focus back
	// to what had it. "Stay", a tap outside, Escape and B close it, and only it.
	import { Button, type I18n } from '@partydita/ui';
	import { tick } from 'svelte';

	let {
		i18n,
		claimBack,
		onStay,
		onLeave,
	}: {
		i18n: Pick<I18n, 't'>;
		/** Takes Back (Escape, B) from the screen while it shows, until the function it returns. */
		claimBack: (onBack: () => void) => () => void;
		/** Closes the dialog, the question still on screen. */
		onStay: () => void;
		/** Closes the screen. */
		onLeave: () => void;
	} = $props();

	const id = $props.id();

	const open = (dialog: HTMLElement) => {
		const before = document.activeElement;
		dialog.querySelector<HTMLElement>('.stay button')?.focus();
		const release = claimBack(() => onStay());
		return () => {
			release();
			// Once the screen behind is no longer inert, which it is while this shows.
			void tick().then(() => {
				if (before instanceof HTMLElement && before.isConnected) before.focus();
			});
		};
	};
</script>

<div class="layer">
	<!-- Outside the dialog, a tap closes it. The keyboard and a gamepad close it with Escape and B, so
	     this takes no focus. -->
	<button
		type="button"
		class="outside"
		tabindex="-1"
		aria-label={i18n.t('daily.stay')}
		onclick={onStay}
	></button>
	<div
		class="dialog"
		role="alertdialog"
		aria-modal="true"
		aria-labelledby="{id}-ask"
		{@attach open}
	>
		<p id="{id}-ask">{i18n.t('daily.leaveAsk')}</p>
		<div class="buttons">
			<Button describedby="{id}-ask" onclick={onLeave}>{i18n.t('daily.leave')}</Button>
			<span class="stay">
				<Button quiet onclick={onStay}>{i18n.t('daily.stay')}</Button>
			</span>
		</div>
	</div>
</div>

<style>
	/* Over the Daily Trivia's screen, which comes before it at the same level, and under the
	   maintenance screen. The dialog sits in the middle of the screen. */
	.layer {
		position: fixed;
		z-index: 6;
		inset: 0;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: calc(16px + env(safe-area-inset-top)) calc(16px + env(safe-area-inset-right))
			calc(16px + env(safe-area-inset-bottom)) calc(16px + env(safe-area-inset-left));
	}

	.outside {
		position: absolute;
		inset: 0;
		padding: 0;
		border: 0;
		background: rgb(0 0 0 / 40%);
		cursor: default;
		-webkit-tap-highlight-color: transparent;
	}

	.dialog {
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 16px;
		width: 100%;
		max-width: 360px;
		max-height: 100%;
		overflow-y: auto;
		padding: 16px;
		border-radius: 16px;
		background: rgb(48 36 98);
		color: #fff;
		box-shadow: 0 8px 24px rgb(0 0 0 / 50%);
	}

	p {
		margin: 0;
		font-weight: 600;
	}

	/* On one line where they fit, and one under the other where they don't. */
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
</style>
