export const SITE_NAME = 'AI Daily: The Good and the Concerning';
export const SITE_SHORT = 'AI Daily';
export const SITE_DESCRIPTION =
  'A daily digest of AI news in two parts: the good news, and the concerning news. Progress and real benefits, alongside developments that could affect people and the economy.';

export const GOOD_DEK = 'Progress, breakthroughs, achievements, and real benefits.';
export const CONCERNING_DEK =
  'Negative developments, and how they might affect humanity or the economy.';

export function resolveSite(): string {
  const raw =
    process.env.SITE ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : 'http://localhost:4321');
  return raw.replace(/\/$/, '');
}

export function postPath(slug: string): string {
  return `/posts/${slug}`;
}
