/** `guest`, or `t:<user type id>`. The same answer on the server and in the browser. */
export const audienceKeyFor = (userTypeId: unknown): string => (userTypeId ? `t:${userTypeId}` : 'guest');

/** The user type inside an audience key, or null for a guest. */
export const userTypeOf = (audienceKey: string): number | null =>
    audienceKey.startsWith('t:') ? Number(audienceKey.slice(2)) : null;
