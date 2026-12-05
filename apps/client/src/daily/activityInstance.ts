// The id of the Activity's instance the app runs in, as the Daily Trivia sends it to the server:
// none where the app runs in no Activity, or where the platform never got ready to say which. It
// never rejects, so that the Daily Trivia plays the same without it.
import type { ActivityRoom, Capability } from '@partydita/core';

/** The id of the Activity's instance the app runs in, or none. */
export type ActivityInstance = () => Promise<string | undefined>;

/** The instance's id as the platform's Activity room says it, asked of it each time. */
export function activityInstance(room: Capability<ActivityRoom>): ActivityInstance {
	if (!room.available) return () => Promise.resolve(undefined);
	return () => room.instanceId().catch(() => undefined);
}
