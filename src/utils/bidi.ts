/**
 * Keeps a name in one piece inside a plain string that mixes Arabic and Latin text (a page
 * title, a PDF line). Without it "11 GB" is drawn "GB 11" on an Arabic line. In markup use
 * <bdi> instead.
 */
export const isolate = (text: string): string => `\u2068${text}\u2069`;
