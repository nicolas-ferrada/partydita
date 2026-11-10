// The providers' own marks, for their buttons and the linked accounts' rows: each one the
// provider's published file, never redrawn, recolored or stretched, which the build ships with the
// app, so that no page ever fetches one from the provider's servers.
//
// google-g.png: the "G" for Google's sign-in button, from Google's branding guidelines
// (https://developers.google.com/identity/branding-guidelines), whose download,
// https://developers.google.com/static/identity/images/signin-assets.zip (2026-04-15), holds the
// light theme's icon button at four times its 40 px: "Android + Web/PNG @4x/Light/Theme=Light,
// Show text=No, Shape=Square, Platform=Android+Web@4x.png". This file is its 80 × 80 square at
// (40, 40), the G on its white, every pixel as Google's; the button shows it at 22 px. The PNG
// rather than the download's SVG, which draws its gradient with HTML and CSS inside a
// <foreignObject>, so a browser has to lay out a page inside the picture: the PNG is the same G as
// pixels, which every browser draws alike.
//
// google-round.png: Google's round icon button, the G on white in its grey ring, for Google's row
// of the linked accounts: the same download's "Android + Web/PNG @2x/Light/Theme=Light, Show
// text=No, Shape=Pill, Platform=Android+Web@2x.png", whole and unchanged.
//
// Google allows these files on a sign-in button that follows those guidelines; any other use of
// its brand needs its consent (its Guidelines for Third Party Use of Google Brand Features).
//
// discord-symbol-white.svg: Discord's white symbol, from https://discord.com/branding (its "Symbol"
// download in white, Discord_Symbol_White/Discord-Symbol-White.svg), unchanged: 1.32 times as wide
// as it's tall. Discord's marks are Discord Inc.'s, used as that page's brand guidelines permit: in
// color, black or white, never edited, and only where the Discord brand is clearly visible, as on
// a button that names Discord.
import type { Provider, WebSignInProvider } from '@partydita/protocol';
import discordSymbol from './discord-symbol-white.svg';
import googleG from './google-g.png';
import googleRound from './google-round.png';

/** Each provider's mark on its sign-in button. */
export const BUTTON_MARKS: Readonly<Record<WebSignInProvider, string>> = {
	discord: discordSymbol,
	google: googleG,
};

/** Each provider's mark beside its name, in the linked accounts' rows: none for Steam yet. */
export const ROW_MARKS: Readonly<Partial<Record<Provider, string>>> = {
	discord: discordSymbol,
	google: googleRound,
};
