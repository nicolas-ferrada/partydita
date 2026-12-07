// The deck's categories in Portuguese, Brazilian, as the lobby names them for the host to pick,
// whatever language the room's words are in. Until they are translated, each is the English one.
import { en } from './en';

export const pt: Readonly<Record<keyof typeof en, string>> = { ...en };
