const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-11-28" → "28 Nov 2026". Parsed by hand so the day never shifts with time zones. */
export function formatDate(isoDate?: string): string {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export function initials(name: string): string {
  return name
    .replace(/[\[\]]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

/**
 * Uploaded images are served through Netlify's Image CDN in production: resized to `width` and converted to
 * WebP/AVIF for browsers that support them, so a 4 MB phone photo arrives as ~100 KB. Other images pass through.
 */
export function img(src: string | undefined, width: number): string | undefined {
  if (!src) return src;
  if (!import.meta.env.PROD || !src.startsWith("/uploads/")) return src;
  return `/.netlify/images?url=${encodeURIComponent(src)}&w=${width}&q=75`;
}

export function absoluteUrl(siteUrl: string, path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${siteUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Path of a loader request, without the ".data" suffix React Router adds for client navigations. */
export function requestPath(request: Request): string {
  return new URL(request.url).pathname.replace(/\.data$/, "").replace(/\/$/, "") || "/";
}
