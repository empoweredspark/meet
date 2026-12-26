// Which of a website's own pages are worth a button on Josh's deck: the ones in its menu, without the junk.
import { safeSite } from './waiting-core';

export type SitePage = { id: string; title: string; url: string; group: string; why?: string };

const SKIP =
  /\.(pdf|jpe?g|png|webp|gif|svg|zip|mp4|ics|xml)$|\/(cart|checkout|account|login|log-in|signin|sign-in|register|wp-admin|wp-login|feed|privacy|legal|terms|cookie|policies|search|tag|author)(\/|$|-)/i;
const words = (s: string) =>
  s
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&(#\d+|[a-z]+);/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Up to `max` pages from a homepage's HTML: Home first, then links in the order they appear, menu links first. */
export function mainPages(html: string, home: URL, max = 9): SitePage[] {
  const host = home.hostname.replace(/^www\./, '');
  const out = new Map<string, SitePage>();
  const keyOf = (u: URL) => u.pathname.replace(/\/+$/, '') || '/';
  out.set('/', { id: 'their-home', title: 'Home', url: home.origin + '/', group: 'Their site' });
  const nav = (html.match(/<(nav|header)\b[\s\S]*?<\/\1>/gi) ?? []).join('\n');
  for (const part of [nav, html]) {
    for (const m of part.matchAll(
      /<a\b[^>]*?href\s*=\s*["']([^"'#]+)[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi,
    )) {
      if (out.size >= max) break;
      let u: URL | null = null;
      try {
        u = safeSite(new URL(words(m[1]), home).toString().replace(/^http:/, 'https:'));
      } catch {
        u = null;
      }
      if (!u || u.hostname.replace(/^www\./, '') !== host || SKIP.test(u.pathname)) continue;
      const key = keyOf(u);
      if (out.has(key)) continue;
      const label = words(m[2]);
      const slug = words(
        decodeURIComponentSafe(key.split('/').pop() ?? '')
          .replace(/\.(html?|php)$/i, '')
          .replace(/[-_]+/g, ' '),
      );
      const title = label && label.length <= 28 ? label : slug;
      if (!title) continue;
      out.set(key, {
        id: `their-${out.size}`,
        title: title.charAt(0).toUpperCase() + title.slice(1),
        url: u.origin + u.pathname + u.search,
        group: 'Their site',
      });
    }
  }
  return [...out.values()];
}

function decodeURIComponentSafe(s: string) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/** What Josh types in the address box. Null when it isn't a normal public website. */
export function typedSite(raw: string): string | null {
  const t = raw.trim();
  if (!t || /\s/.test(t)) return null;
  return (
    safeSite(
      /^https?:\/\//i.test(t) ? t.replace(/^http:/i, 'https:') : `https://${t}`,
    )?.toString() ?? null
  );
}
