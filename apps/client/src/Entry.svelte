<script lang="ts">
	// The entry, where a player with no session signs in, over the plaza that loads behind it. Its
	// nickname comes already written, one of the client's suggestions in the language on screen
	// until the player types, and the field says and keeps its limit. Under the terms, "Accept and
	// play" creates a guest with that nickname in the same press: nothing is sent before it. A
	// nickname the server refuses says why under the field, which takes the focus back; any other
	// failure shows under the button, or as the maintenance screen. It opens with the focus on the
	// field, and fits the part of the screen a phone's keyboard leaves, keeping the button in view
	// while the player types.
	import type { Session } from '@partydita/core';
	import { NICKNAME_MAX_LENGTH } from '@partydita/protocol';
	import { Button, FailureNote, type I18n } from '@partydita/ui';
	import { tick } from 'svelte';
	import Consent from './Consent.svelte';
	import { enterAsGuest, type GuestEntry, type Refusal } from './guest';
	import type { Step } from './maintenance';
	import { suggestNickname } from './nicknames';
	import type { OpenPage } from './siteLinks';

	let {
		i18n,
		session,
		openPage,
		top,
		onMaintenance,
		onOutdated,
	}: {
		i18n: I18n;
		/** Keeps the guest's session once the server answers it. */
		session: Pick<Session, 'replaceWith'>;
		/** Opens the terms outside the app, where a plain link can't. */
		openPage: OpenPage | undefined;
		/** How much of its top, in pixels, the screen's bar and notices cover. */
		top: number;
		/** A press met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
		/** The server says this version is out of date, which the new-version notice then says too. */
		onOutdated: () => void;
	} = $props();

	const id = $props.id();
	// Once per showing, so that switching the language swaps it for the same one in the other.
	const suggestion = suggestNickname();
	// Once the player types, the field is theirs: the suggestion never comes back.
	let typed = $state<string>();
	const nickname = $derived(typed ?? i18n.t(suggestion));
	let busy = $state(false);
	let refused = $state<Refusal>();
	let failure = $state.raw<Exclude<GuestEntry, { kind: 'in' | 'maintenance' | 'refused' }>>();
	let field = $state<HTMLInputElement>();
	let accept = $state<HTMLElement>();
	// The part of the screen a phone's keyboard leaves, while the page isn't zoomed in.
	let visible = $state.raw<{ top: number; height: number }>();

	const enter = async (): Promise<void> => {
		if (busy) return;
		busy = true;
		refused = undefined;
		failure = undefined;
		const entered = await enterAsGuest(session, nickname);
		busy = false;
		if (entered.kind === 'maintenance') onMaintenance(enter);
		else if (entered.kind === 'refused') {
			refused = entered.text;
			field?.focus();
			field?.select();
		} else if (entered.kind !== 'in') {
			failure = entered;
			if (entered.kind === 'outdated') onOutdated();
		}
	};

	// A phone's keyboard covers the bottom of the screen without resizing the page. The entry fits
	// what's left, and while the player types, it scrolls the button into it, under the field.
	const fitVisible = () => {
		const viewport = window.visualViewport;
		if (!viewport) return;
		const fit = () => {
			visible =
				viewport.scale > 1 ? undefined : { top: viewport.offsetTop, height: viewport.height };
		};
		const refit = () => {
			fit();
			// Once the entry has its new height.
			void tick().then(() => {
				if (document.activeElement === field) accept?.scrollIntoView({ block: 'nearest' });
			});
		};
		fit();
		viewport.addEventListener('resize', refit);
		viewport.addEventListener('scroll', fit);
		return () => {
			viewport.removeEventListener('resize', refit);
			viewport.removeEventListener('scroll', fit);
		};
	};

	const focusOnShow = (input: HTMLInputElement) => {
		input.focus({ preventScroll: true });
		input.select();
	};

	const onKey = (event: KeyboardEvent) => {
		// Done with the nickname: the focus goes to the button, whose own press accepts.
		if (event.key !== 'Enter' || event.isComposing) return;
		event.preventDefault();
		accept?.querySelector('button')?.focus();
	};
</script>

<section
	class="entry"
	style:top={visible ? `${visible.top}px` : undefined}
	style:height={visible ? `${visible.height}px` : undefined}
	style:padding-top="{top}px"
	style:scroll-padding-top="{top}px"
	aria-labelledby="{id}-title"
	{@attach fitVisible}
>
	<div class="card" aria-busy={busy}>
		<!-- The plaza's sign, dimmed behind: the page's own heading already names it to screen readers. -->
		<p class="sign" aria-hidden="true">{i18n.t('app.name')}</p>
		<h2 id="{id}-title">{i18n.t('entry.title')}</h2>
		<Consent {i18n} id="{id}-accepting" {openPage} />
		<div class="nickname">
			<label for="{id}-nickname">{i18n.t('entry.nickname')}</label>
			<input
				bind:this={field}
				id="{id}-nickname"
				type="text"
				value={nickname}
				maxlength={NICKNAME_MAX_LENGTH}
				autocomplete="nickname"
				autocapitalize="words"
				spellcheck="false"
				enterkeyhint="done"
				aria-invalid={refused !== undefined}
				aria-describedby={refused ? `${id}-limit ${id}-refused` : `${id}-limit`}
				oninput={(event) => {
					typed = event.currentTarget.value;
					refused = undefined;
				}}
				onkeydown={onKey}
				{@attach focusOnShow}
			/>
			<p id="{id}-limit" class="limit">
				{i18n.t('entry.nicknameLimit', { max: NICKNAME_MAX_LENGTH })}
			</p>
			{#if refused}
				<p id="{id}-refused" class="refused">{i18n.t(refused)}</p>
			{/if}
		</div>
		<div class="accept" bind:this={accept}>
			<Button big describedby="{id}-accepting" onclick={() => void enter()}>
				{i18n.t(busy ? 'entry.entering' : 'entry.accept')}
			</Button>
		</div>
		{#if failure?.kind === 'note'}
			<FailureNote {i18n} note={failure} onRetry={() => void enter()} />
		{:else if failure?.kind === 'outdated'}
			<p class="outdated" role="alert">{i18n.t('entry.outdated')}</p>
		{/if}
	</div>
</section>

<style>
	/* Over the plaza, 3D or 2D, in its ink, which lets it show through; under the screen's bar and
	   its notices. The card sits in the middle where it fits, and scrolls from the top where it
	   doesn't. */
	.entry {
		position: fixed;
		z-index: 1;
		top: 0;
		right: 0;
		left: 0;
		box-sizing: border-box;
		display: flex;
		height: 100%;
		overflow-y: auto;
		padding-right: 16px;
		padding-bottom: 16px;
		padding-left: 16px;
		background: rgb(29 20 64 / 80%);
		color: #fff;
	}

	.card {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 16px;
		width: min(420px, 100%);
		margin: auto;
		padding: 20px 16px;
		border-radius: 24px;
		background: rgb(29 20 64);
		box-shadow: 0 8px 24px rgb(0 0 0 / 40%);
	}

	/* The logo's colors, from pink to yellow, as on the 2D plaza's sign. */
	.sign {
		background: linear-gradient(100deg, #fa2384, #fc685e 35%, #fda347 65%, #fdea5f);
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
		font-size: 2.5rem;
		font-weight: 800;
		line-height: 1.1;
		letter-spacing: -0.02em;
	}

	h2 {
		margin: 0;
		font-size: 1.5rem;
		line-height: 1.2;
	}

	p {
		margin: 0;
	}

	.nickname {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	label {
		font-weight: 600;
	}

	/* At least 16px of text, or Safari zooms the page in on the field's focus. */
	input {
		box-sizing: border-box;
		width: 100%;
		min-height: 48px;
		padding: 0 14px;
		border: 2px solid rgb(255 255 255 / 60%);
		border-radius: 12px;
		background: rgb(255 255 255 / 10%);
		color: inherit;
		font: inherit;
		font-size: 1.125rem;
	}

	input[aria-invalid='true'] {
		border-color: #ff9b9b;
	}

	input:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	.limit {
		font-size: 0.875rem;
		opacity: 0.8;
	}

	/* Scrolled into view with some room under it, over a phone's keyboard. */
	.accept {
		scroll-margin-bottom: 12px;
	}

	.refused,
	.outdated {
		color: #ffc2c2;
		font-weight: 600;
	}

	.outdated {
		text-align: center;
	}
</style>
