// What the plaza plays its sounds through: the page's own, at the player's volume, which the client
// gives it. The plaza only names its files and when.

export interface PlazaSound {
	/** Fetches the files at `urls` ahead, so that their first play needn't wait for them. */
	load(urls: readonly string[]): void;
	/**
	 * Plays the file at `url` once, now, at the player's volume times `gain`, from 0 to 1, or not at
	 * all where the page can't.
	 */
	play(url: string, gain?: number): void;
}
