/**
 * One key per purchase the customer confirms, sent with the checkout request.
 *
 * The server returns the first order for a key it has already seen. Without it, a reply
 * that never arrived (a timeout, a dropped connection) left the customer on the product
 * page with an error, and pressing Buy again paid for a second order.
 *
 * Each key is tied to who is buying exactly what (see `purchaseIdentity`), and kept in
 * sessionStorage so a page reload after a lost reply still sends the same one. There is one per purchase, so buying
 * something else in between does not lose it. A key is cleared once the server has answered
 * about its purchase, either way: the next purchase is a new one. A 401 or a 429 is not such
 * an answer (the server never looked at the key), so the key is kept.
 */

const STORAGE_KEY = 'bc.order-keys';
const MAX_AGE_MS = 15 * 60 * 1000;

type Stored = { fingerprint: string; key: string; at: number };

// A copy for this page load: sessionStorage can refuse to write (private mode, a full
// store), and a retry must still send the same key.
let inMemory: Stored[] = [];

function newKey(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }

    // Older browsers: 32 random hex characters, still inside what the API accepts.
    const bytes = new Uint8Array(16);
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
        crypto.getRandomValues(bytes);
    } else {
        for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Spaces around typed text are not part of the purchase: the server trims them too. */
function trimmed(_name: string, value: unknown): unknown {
    return typeof value === 'string' ? value.trim() : value;
}

function fingerprintOf(payload: unknown): string {
    return JSON.stringify(payload, trimmed);
}

function isStored(value: unknown): value is Stored {
    const v = value as Stored | null;
    return !!v && typeof v.key === 'string' && typeof v.fingerprint === 'string' && typeof v.at === 'number';
}

/** Every key still in use. The copy in memory wins: a store that refuses writes is out of date. */
function read(): Stored[] {
    let saved: Stored[] = [];
    try {
        const parsed: unknown = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) || '[]');
        saved = Array.isArray(parsed) ? parsed.filter(isStored) : [];
    } catch {
        // No store, or not our data: the copy in memory is all there is.
    }

    return [...inMemory, ...saved.filter((s) => !inMemory.some((m) => m.fingerprint === s.fingerprint))].filter(
        (s) => Date.now() - s.at < MAX_AGE_MS
    );
}

/** The key for this exact purchase: the one already in flight for it, or a new one. */
export function orderKeyFor(payload: unknown): string {
    if (typeof window === 'undefined') {
        return newKey();
    }

    const fingerprint = fingerprintOf(payload);
    const keys = read();
    // Every try counts from now: a key that ran out between two tries bought a second order.
    const known = keys.find((s) => s.fingerprint === fingerprint);
    const current: Stored = { fingerprint, key: known?.key ?? newKey(), at: Date.now() };
    inMemory = [...keys.filter((s) => s !== known), current];
    try {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(inMemory));
    } catch {
        // Private mode or a full store: the copy above still covers a retry on this page load.
    }
    return current.key;
}

/** Call once the server has answered the checkout for this purchase, with an order or a refusal. */
export function clearOrderKey(payload: unknown): void {
    if (typeof window === 'undefined') return;

    const fingerprint = fingerprintOf(payload);
    inMemory = read().filter((s) => s.fingerprint !== fingerprint);
    try {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(inMemory));
    } catch {
        // Cannot be rewritten, so drop it all: an answered key must not be sent again.
        try {
            window.sessionStorage.removeItem(STORAGE_KEY);
        } catch {
            // Nothing to clear.
        }
    }
}
