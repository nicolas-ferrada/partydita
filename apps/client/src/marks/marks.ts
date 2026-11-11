// The providers' own marks, for their buttons and the linked accounts' rows, and Discord's beside
// the community's links, which lead to its Discord server: each one the
// provider's published file, never redrawn, recolored or stretched, which the build ships with the
// app, so that no page ever fetches one from the provider's servers.
//
// google-g.webp: the "G" for Google's sign-in button and its row, from Google's branding guidelines
// (https://developers.google.com/identity/branding-guidelines), whose download,
// https://developers.google.com/static/identity/images/signin-assets.zip (2026-04-15), holds the
// light theme's icon button at four times its 40 px: "Android + Web/PNG @4x/Light/Theme=Light,
// Show text=No, Shape=Square, Platform=Android+Web@4x.png". This file is its 80 × 80 square at
// (40, 40), the G on its white, cropped and not resampled, then stored as lossless WebP (libwebp
// 1.6.0, lossless, exact): decoded, each of its 6,400 pixels has the same red, green, blue and
// alpha as that square of Google's PNG, checked one by one, in 3.8 KB where the PNG took 5.0. The
// button shows it at 22 px. Google's PNG rather than the download's SVG, which draws its gradient
// with HTML and CSS inside a <foreignObject>, so a browser has to lay out a page inside the
// picture: the PNG is the same G as pixels, which every browser draws alike.
//
// Google allows it on a sign-in button that follows those guidelines; any other use of its brand
// needs its consent (its Guidelines for Third Party Use of Google Brand Features).
//
// discord-symbol-white.svg: Discord's white symbol, from https://discord.com/branding (its "Symbol"
// download in white, Discord_Symbol_White/Discord-Symbol-White.svg), unchanged: 1.32 times as wide
// as it's tall. Discord's marks are Discord Inc.'s, used as that page's brand guidelines permit: in
// color, black or white, never edited, and only where the Discord brand is clearly visible, as on
// a button that names Discord.
import type { Provider, WebSignInProvider } from '@partydita/protocol';
import discordSymbol from './discord-symbol-white.svg';
// A file of its own, never a data: URL in the code: only a screen that shows it fetches it, which
// inside Discord's Activity, where no sign-in button shows, is only a linked Google account's row.
import googleG from './google-g.webp?no-inline';

/** Discord's symbol beside a way into Discord: the community's links, which lead there. */
export const DISCORD_SYMBOL: string = discordSymbol;

/** Each provider's mark on its sign-in button. */
export const BUTTON_MARKS: Readonly<Record<WebSignInProvider, string>> = {
	discord: discordSymbol,
	google: googleG,
};

/** A provider's mark beside its name, in the linked accounts' rows. */
export interface RowMark {
	readonly src: string;
	/**
	 * Drawn as Google's icon-only button: the mark centered at half the circle's width, on a white
	 * circle in a 1 px #747775 ring, as the guidelines' download draws it at 40 px, its G 20 px.
	 */
	readonly round: boolean;
}

/** Each provider's mark in the linked accounts' rows: none for Steam yet. */
export const ROW_MARKS: Readonly<Partial<Record<Provider, RowMark>>> = {
	discord: { src: discordSymbol, round: false },
	google: { src: googleG, round: true },
};
