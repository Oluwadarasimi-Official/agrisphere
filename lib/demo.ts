/**
 * Demo content identifiers — the seed data uses these fixed author/seller
 * UUIDs. Content from these IDs gets a small "DEMO" tag so users can tell
 * prefilled demo posts apart from real user posts.
 */
export const DEMO_AUTHOR_IDS = new Set([
  "11111111-1111-4111-8111-111111111111", // Adaeze Okafor (seed farmer)
  "22222222-2222-4222-8222-222222222222", // Musa Ibrahim (seed trader)
  "33333333-3333-4333-8333-333333333333", // Funke Adeyemi (seed technician)
]);

/** True when the given author/seller id belongs to the prefilled demo set. */
export function isDemoAuthor(id: string | null | undefined): boolean {
  return typeof id === "string" && DEMO_AUTHOR_IDS.has(id);
}

/** Small "DEMO" badge element classes (shared styling). */
export const DEMO_BADGE_CLASS =
  "inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-amber-800";
