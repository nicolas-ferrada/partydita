// The test build's readout's Portuguese texts, Brazilian: exactly the English keys. Until they are
// translated, each is the English one.
import { en } from './en';

export const pt: Readonly<Record<keyof typeof en, string>> = { ...en };
