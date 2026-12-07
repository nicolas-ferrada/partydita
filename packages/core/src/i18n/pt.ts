// The Portuguese texts (Brazilian), with the same keys and parameters as the English ones. Until the
// interface is translated, a text not written here is the English one: a test counts those, and
// fails if production offers Portuguese while any is left (tools/i18n).

// With their extensions: the accessibility check, which Node runs as written, loads this file for
// the names it presses, and Node resolves no import that doesn't name its file.
import { en } from './en.ts';
import type { Messages } from './messages.ts';

export const pt: Messages = {
	...en,

	// Google's sign-in button, in the words Google's own button says in Brazilian Portuguese, which its
	// branding guidelines ask for, in Google Sans (apps/client/src/fonts).
	'entry.continueWith': 'Continuar com o {provider}',
	'account.signInWith': 'Fazer login com o {provider}',
};
