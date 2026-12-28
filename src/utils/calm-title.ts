const SMALL_WORDS = new Set(["AND", "OR", "OF", "FOR", "THE"]);

/**
 * "MOVIE STREAMING" as "Movie Streaming", for headings and the menu. Short words are left alone,
 * since most are abbreviations (AI, VPN), and so is a title that is not all capitals.
 * A category or menu item may have no title in one language: that gives an empty heading, not an error.
 */
export function calmTitle(title: string | null | undefined): string {
  if (!title) return "";
  if (title !== title.toUpperCase()) return title;
  return title.replace(/[A-Z]+/g, (word, at: number) => {
    if (at > 0 && SMALL_WORDS.has(word)) return word.toLowerCase();
    return word.length <= 3 ? word : word[0] + word.slice(1).toLowerCase();
  });
}
