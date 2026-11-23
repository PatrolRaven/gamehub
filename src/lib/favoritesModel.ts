export function missingFavorites(guest: readonly string[], account: readonly string[]) {
  const existing = new Set(account);
  return [...new Set(guest)].filter((slug) => !existing.has(slug));
}

export function parseFavoriteChange(input: unknown) {
  if (!input || typeof input !== "object") return null;
  const { slugs, favorite } = input as Record<string, unknown>;
  if (typeof favorite !== "boolean" || !Array.isArray(slugs) || slugs.length < 1 ||
    slugs.length > 100 || (!favorite && slugs.length !== 1)) return null;
  const unique = new Set<string>();
  for (const slug of slugs) {
    if (typeof slug !== "string" || !/^[a-z0-9][a-z0-9-]{0,199}$/.test(slug)) return null;
    unique.add(slug);
  }
  return { slugs: [...unique], favorite };
}
