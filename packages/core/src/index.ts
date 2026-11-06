// The app's logic below the UI, with no DOM: session, connection, i18n, the Platform interface.
export { clamp } from './clamp';
export {
	DEFAULT_LOCALE,
	LOCALES,
	matchLocale,
	pickLocale,
	type Locale,
	type LocaleSources,
} from './i18n/locale';
export type { MessageKey, Messages } from './i18n/messages';
export { localeName, translator, type Translate, type TranslateArgs } from './i18n/translate';
