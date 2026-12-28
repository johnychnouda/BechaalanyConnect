/**
 * What a guest chose and typed on a product page, kept while they sign in.
 *
 * It stays in this tab's sessionStorage, never in the address, because it can hold a phone
 * number. It is read once and then removed, and it is ignored after half an hour.
 */
export interface PurchaseDraft {
    productId: number;
    variationId: number;
    quantity: number;
    /** The typed counter, as it was in its field. */
    coinInput: string;
    recipientUser: string;
    recipientPhoneNumber: string;
    recipientFields: Record<string, string>;
}

const STORAGE_KEY = 'bc.purchase-draft';
const MAX_AGE_MS = 30 * 60 * 1000;

export function savePurchaseDraft(draft: PurchaseDraft): void {
    try {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...draft, at: Date.now() }));
    } catch {
        // Private mode or a full store: the customer types it again, as before.
    }
}

/** The draft for this product, or null. Reading it removes it. */
export function takePurchaseDraft(productId: number): PurchaseDraft | null {
    try {
        const saved = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) || 'null') as
            | (Partial<PurchaseDraft> & { at?: number })
            | null;
        if (!saved || saved.productId !== productId) return null;
        window.sessionStorage.removeItem(STORAGE_KEY);
        if (typeof saved.at !== 'number' || Date.now() - saved.at > MAX_AGE_MS) return null;
        return {
            productId,
            variationId: Number(saved.variationId),
            quantity: Number(saved.quantity) || 0,
            coinInput: String(saved.coinInput ?? ''),
            recipientUser: String(saved.recipientUser ?? ''),
            recipientPhoneNumber: String(saved.recipientPhoneNumber ?? ''),
            recipientFields: saved.recipientFields ?? {},
        };
    } catch {
        return null;
    }
}
