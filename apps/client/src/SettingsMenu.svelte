<script lang="ts">
	// The settings, from the gear in the screen's bar: a sheet with a row for each setting, each
	// saying what it's set to, the language, the sound, the graphics and, where the browser can draw
	// it, the interface's size, which each open their choices in the sheet's place; for a signed-in
	// player, streamer mode, whose switch turns it and whose words open its own settings there; the
	// community's Discord server, Discord's symbol before it, in a new tab or through the platform;
	// and at its foot, the terms' links and the build's version and commit, as small print. A
	// setting's step has a round Back in Close's place, as Escape and B have there,
	// back to the row it came from, which takes the focus again; its choices are a radio group, which
	// a finger, a mouse, the keyboard (Tab, the arrows, Space) and a gamepad's d-pad and A pick from,
	// the picked one taking the focus as the step shows, and streamer mode's step takes it on the
	// mode's switch. A language picked stays unpicked until its texts come, and says so under the
	// choices if they can't, with "Try again", or that a new version is ready, with the platform's
	// relaunch, where a newer build took them away; and in a public room in another language than the
	// one picked, the way to a public room in it (PublicWayLine.svelte). A tap outside closes the whole
	// sheet, and the focus goes back to what had it.
	import { localeName, localeTag, type Platform } from '@partydita/core';
	import { ChoiceRows, LanguageFailure, Row, Rows, Sheet, type I18n } from '@partydita/ui';
	import { tick } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { followLink, type CommunityLinks } from './communityLinks';
	import type { ListedGame } from './gameHost/registry';
	import { GRAPHICS, GRAPHICS_LINES, GRAPHICS_NAMES } from './graphics';
	import type { GraphicsSetting } from './graphicsSetting.svelte';
	import { SIZES } from './interfaceSize';
	import type { InterfaceSizeSetting } from './interfaceSizeSetting.svelte';
	import LegalLinks from './LegalLinks.svelte';
	import DiscordSymbol from './marks/DiscordSymbol.svelte';
	import type { PublicWays } from './publicWays';
	import PublicWayLine from './PublicWayLine.svelte';
	import type { SecretGames } from './secretGames';
	import type { OpenPage } from './siteLinks';
	import { VOLUME_NAMES, VOLUMES } from './sound/volume';
	import type { VolumeSetting } from './sound/volumeSetting.svelte';
	import type { StreamerMode } from './streamerMode';
	import StreamerSettings from './StreamerSettings.svelte';

	let {
		i18n,
		relaunch,
		graphics,
		size,
		volume,
		build,
		streamer,
		community,
		openPage,
		ways,
		claimBack,
		onClose,
	}: {
		i18n: I18n;
		/** The platform's way to leave this version for the newer one, where a language's texts are gone. */
		relaunch: Platform['relaunch'];
		graphics: GraphicsSetting;
		/** How big the player makes the interface, where the browser can draw it. */
		size?: InterfaceSizeSetting | undefined;
		/** The player's volume for every sound, off included. */
		volume: VolumeSetting;
		/** What the build says it is: the app's version and the commit it was made from. */
		build: { readonly version: string; readonly commit: string };
		/**
		 * Streamer mode, for a signed-in player: the device's mode, what turns it as its switch asks or
		 * asks first, the games whose secrets go into the secret card, and the games with secrets for
		 * it, in this order. None for anyone else.
		 */
		streamer?:
			| {
					readonly mode: Pick<StreamerMode, 'subscribe'>;
					readonly turn: (on: boolean) => void;
					readonly secrets: SecretGames;
					readonly games: readonly ListedGame[];
			  }
			| undefined;
		/** The community's Discord server: its invite, and how the platform opens it, if it must. */
		community: Pick<CommunityLinks, 'invite' | 'open'>;
		/** Opens the terms' pages outside the app, where a plain link can't. */
		openPage: OpenPage | undefined;
		/** The ways out of a public room, as the settings' way to one in the language picked. */
		ways: Pick<PublicWays, 'subscribe' | 'state' | 'go'>;
		/** Lets a setting's step take Back while it shows, which goes back to the settings. */
		claimBack: (onBack: () => void) => () => void;
		onClose: () => void;
	} = $props();

	type Step = 'language' | 'sound' | 'graphics' | 'size' | 'streamer';

	const id = $props.id();
	/** The setting whose choices show in the sheet's place, or none while the settings do. */
	let step = $state<Step>();

	const streamerState = $derived(streamer && fromStore(streamer.mode));
	const streaming = $derived(streamerState?.current ?? false);
	// A size as a share of the interface's own, in the language on screen: "125%", "125 %".
	const percent = $derived(new Intl.NumberFormat(i18n.locale, { style: 'percent' }));

	const TITLES = {
		language: 'language.label',
		sound: 'sound.title',
		graphics: 'graphics.title',
		size: 'size.title',
		streamer: 'streamer.title',
	} as const;

	/** The id of the row that opens `which`, which takes the focus again as its step goes. */
	const rowOf = (which: Step) => `${id}-${which}`;

	const back = () => {
		const was = step;
		step = undefined;
		// Once the settings show again, on the row the step came from.
		if (was) void tick().then(() => document.getElementById(rowOf(was))?.focus());
	};

	// A step takes the focus as it shows, on its choice picked, or streamer mode's settings on its
	// switch, and Back from Escape and B while it shows, which goes back to the settings.
	const stepShows = (shown: HTMLElement) => {
		shown.querySelector<HTMLElement>('input:checked')?.focus();
		return claimBack(back);
	};
</script>

{#snippet discord()}
	<DiscordSymbol />
{/snippet}

<Sheet
	title={i18n.t(step ? TITLES[step] : 'settings.title')}
	close={i18n.t('settings.close')}
	back={step && i18n.t('settings.back')}
	onBack={back}
	busy={i18n.coming !== undefined}
	{onClose}
>
	{#if step === 'language'}
		<div class="step" {@attach stepShows}>
			<ChoiceRows
				choices={i18n.offered}
				current={i18n.locale}
				name={localeName}
				lang={localeTag}
				label={i18n.t('language.label')}
				onchange={(locale) => i18n.setLocale(locale)}
			/>
			<LanguageFailure {i18n} {relaunch} />
			<PublicWayLine {i18n} {ways} />
			<p class="small">{i18n.t('settings.languageHint')}</p>
		</div>
	{:else if step === 'sound'}
		<div class="step" {@attach stepShows}>
			<ChoiceRows
				choices={VOLUMES}
				current={volume.current}
				name={(level) => i18n.t(VOLUME_NAMES[level])}
				label={i18n.t('sound.title')}
				onchange={(level) => volume.set(level)}
			/>
		</div>
	{:else if step === 'graphics'}
		<div class="step" {@attach stepShows}>
			<ChoiceRows
				choices={GRAPHICS}
				current={graphics.current}
				name={(choice) => i18n.t(GRAPHICS_NAMES[choice])}
				detail={(choice) => i18n.t(GRAPHICS_LINES[choice])}
				label={i18n.t('graphics.title')}
				onchange={(choice) => graphics.set(choice)}
			/>
		</div>
	{:else if step === 'size' && size}
		<div class="step" {@attach stepShows}>
			<ChoiceRows
				choices={SIZES}
				current={size.current}
				name={(choice) => percent.format(choice)}
				label={i18n.t('size.title')}
				onchange={(choice) => size.set(choice)}
			/>
			<p class="small">{i18n.t('size.hint')}</p>
		</div>
	{:else if step === 'streamer' && streamer}
		<div class="step" {@attach stepShows}>
			<StreamerSettings
				{i18n}
				mode={streamer.mode}
				onTurn={streamer.turn}
				secrets={streamer.secrets}
				games={streamer.games}
			/>
		</div>
	{:else}
		<div class="step">
			<Rows>
				<Row
					id={rowOf('language')}
					icon="globe"
					title={i18n.t('language.label')}
					value={localeName(i18n.locale)}
					opens
					onclick={() => (step = 'language')}
				/>
				<Row
					id={rowOf('sound')}
					icon="speaker"
					title={i18n.t('sound.title')}
					value={i18n.t(VOLUME_NAMES[volume.current])}
					opens
					onclick={() => (step = 'sound')}
				/>
				<Row
					id={rowOf('graphics')}
					icon="cube"
					title={i18n.t('graphics.title')}
					value={i18n.t(GRAPHICS_NAMES[graphics.current])}
					opens
					onclick={() => (step = 'graphics')}
				/>
				{#if size}
					<Row
						id={rowOf('size')}
						icon="textSize"
						title={i18n.t('size.title')}
						value={percent.format(size.current)}
						opens
						onclick={() => (step = 'size')}
					/>
				{/if}
				{#if streamer}
					<Row
						id={rowOf('streamer')}
						icon="camera"
						title={i18n.t('streamer.title')}
						opens
						on={streaming}
						onchange={streamer.turn}
						onclick={() => (step = 'streamer')}
					/>
				{/if}
			</Rows>
			<Rows>
				<Row
					mark={discord}
					title={i18n.t('community.join')}
					opens
					href={community.invite}
					onclick={(event) => followLink(event, community.invite, community.open)}
				/>
			</Rows>
			<div class="foot">
				<LegalLinks {i18n} {openPage} centered />
				<!-- Small print, for whoever reports a bug, not for play. -->
				<p class="small">
					{i18n.t('settings.version', { version: build.version, commit: build.commit })}
				</p>
			</div>
		</div>
	{/if}
</Sheet>

<style>
	.step {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-4);
	}

	.foot {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--ui-space-1);
		text-align: center;
	}

	.small {
		margin: 0;
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}
</style>
