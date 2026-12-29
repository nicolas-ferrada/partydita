<script lang="ts">
	// A guest's way in: the event's name, a name of their own, and the terms that joining accepts.
	// Nothing else: no account, and nothing to install.
	import { ApiError, type ApiClient, type Locale } from '@partydita/core';
	import { CONSENT_MINIMUM_AGE, joinEvent, NICKNAME_MAX_LENGTH } from '@partydita/protocol';
	import { Button, Field } from '@partydita/ui';
	import { LEGAL_PAGE, type LegalPage } from '../legalPages';
	import type { PlainKey, EventTranslate } from './texts';

	let {
		t,
		locale,
		title,
		code,
		api,
		onJoined,
	}: {
		t: EventTranslate;
		locale: Locale;
		title: string;
		code: string;
		api: ApiClient;
		/** They're in, with the token that says so. */
		onJoined: (token: string) => void;
	} = $props();

	let name = $state('');
	let busy = $state(false);
	let failed = $state<PlainKey | null>(null);

	// The line in its parts, around its two links, which each language puts where it reads best.
	const consent = $derived(
		t('consent', {
			action: t('join'),
			age: CONSENT_MINIMUM_AGE,
			terms: '{terms}',
			privacy: '{privacy}',
		}).split(/\{(terms|privacy)\}/),
	);

	function whyNot(error: unknown): PlainKey {
		if (!(error instanceof ApiError)) return 'offline';
		switch (error.code) {
			case 'bad_nickname':
				return 'badName';
			case 'blocked_word':
				return 'blockedName';
			case 'consent_required':
				return 'oldPage';
			case 'event_not_found':
				return 'gone';
			default:
				return 'offline';
		}
	}

	async function join(): Promise<void> {
		if (busy) return;
		if (!/[\p{L}\p{N}]/u.test(name)) {
			failed = 'badName';
			return;
		}
		busy = true;
		failed = null;
		try {
			const { token } = await api.send(joinEvent(code, name.trim()));
			onJoined(token);
		} catch (error) {
			failed = whyNot(error);
		} finally {
			busy = false;
		}
	}
</script>

<main>
	<h1>{title}</h1>
	<form
		onsubmit={(event) => {
			event.preventDefault();
			void join();
		}}
	>
		<Field
			label={t('name')}
			hint={t('nameHint')}
			error={failed === null ? undefined : t(failed)}
			bind:value={name}
			maxlength={NICKNAME_MAX_LENGTH}
			autocomplete="given-name"
			autocapitalize="words"
			enterkeyhint="go"
			spellcheck={false}
		/>
		{#if failed === 'oldPage'}
			<Button wide onclick={() => window.location.reload()}>{t('reload')}</Button>
		{:else}
			<Button wide {busy} onclick={() => void join()}>{busy ? t('joining') : t('join')}</Button>
		{/if}
	</form>
	<p class="consent">
		{#each consent as part, i (i)}{#if part === 'terms' || part === 'privacy'}{@render legal(
					part,
				)}{:else}{part}{/if}{/each}
	</p>
</main>

{#snippet legal(page: LegalPage)}<a
		href="{LEGAL_PAGE[page].path}?lang={locale}"
		target="_blank"
		rel="noopener">{t(page)}<span class="unseen"> {t('newTab')}</span></a
	>{/snippet}

<style>
	main {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: var(--ui-space-6);
		max-width: 480px;
		min-height: calc(100vh / var(--ui-scale));
		margin: 0 auto;
		padding: var(--ui-space-6);
	}

	h1 {
		font: var(--ui-text-display);
		font-size: 34px;
		line-height: 1.1;
		overflow-wrap: anywhere;
		text-align: center;
		text-wrap: balance;
	}

	form {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-5);
		padding: var(--ui-space-5);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
	}

	.consent {
		color: var(--ui-muted);
		font: var(--ui-text-small);
		text-align: center;
	}

	a {
		border-radius: 4px;
		color: var(--ui-link);
		font-weight: 700;
		text-underline-offset: var(--ui-size-underline);
	}

	a:focus-visible,
	:global(html[data-gamepad]) a:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	.unseen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
