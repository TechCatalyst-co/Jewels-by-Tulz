#!/usr/bin/env node
/**
 * SEO / GEO regression check for the storefront.
 *
 *   node scripts/seo-audit.mjs [baseUrl] [--max-sitemap-urls=N] [--json]
 *
 * Crawls the static routes plus a sample of every child sitemap, and fails
 * (exit 1) on critical problems: wrong status codes, missing or duplicate
 * titles/descriptions, missing or off-site canonicals, accidental noindex on
 * indexable pages, missing H1, invalid JSON-LD, missing Open Graph tags,
 * images without alt, and broken robots.txt / sitemap / llms.txt.
 *
 * No dependencies: runs against `npm run dev`, `npm run preview` or production.
 */

const args = process.argv.slice(2);
const base = (args.find((a) => /^https?:\/\//.test(a)) ?? 'http://localhost:3000').replace(/\/$/, '');
const maxPerSitemap = Number(
  args.find((a) => a.startsWith('--max-sitemap-urls='))?.split('=')[1] ?? 25,
);
const asJson = args.includes('--json');

/** Indexable pages that must always exist. */
const INDEXABLE = [
  '/',
  '/about',
  '/faq',
  '/contact',
  '/custom-jewelry',
  '/collections',
  '/collections/all',
  '/policies',
  '/policies/terms-and-privacy',
];
/** Private or utility pages that must be noindex (and must not 5xx). */
const NOINDEX = ['/cart', '/search', '/search?q=ring', '/wishlist', '/collections/all?sort=price-asc'];
/** URLs that must return 404. */
const NOT_FOUND = ['/this-page-does-not-exist', '/products/this-product-does-not-exist'];

const concurrency = Number(args.find((a) => a.startsWith('--concurrency='))?.split('=')[1] ?? 6);

/** Run `fn` over `items`, at most `concurrency` at a time. */
async function pool(items, fn) {
  const queue = [...items];
  await Promise.all(
    Array.from({length: Math.min(concurrency, queue.length)}, async () => {
      while (queue.length) await fn(queue.shift());
    }),
  );
}

const findings = [];
const add = (severity, url, message) => findings.push({severity, url, message});

async function get(path, opts = {}) {
  const url = path.startsWith('http') ? path : `${base}${path}`;
  const res = await fetch(url, {
    redirect: 'manual',
    headers: {'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'},
    ...opts,
  });
  const body = await res.text();
  return {url, status: res.status, headers: res.headers, body};
}

const decode = (s) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

function attr(tag, name) {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
  return m ? decode(m[2] ?? m[3] ?? '') : undefined;
}

function parse(html) {
  const head = html.split(/<\/head>/i)[0] ?? '';
  const metas = [...head.matchAll(/<meta\b[^>]*>/gi)].map((m) => m[0]);
  const metaBy = (key, val) => metas.filter((t) => attr(t, key)?.toLowerCase() === val);
  const links = [...head.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]);
  const body = html.slice(head.length);
  const stripped = body.replace(/<script\b[\s\S]*?<\/script>/gi, '');
  return {
    titles: [...head.matchAll(/<title[^>]*>([\s\S]*?)<\/title>/gi)].map((m) => decode(m[1].trim())),
    descriptions: metaBy('name', 'description').map((t) => attr(t, 'content')),
    robots: metaBy('name', 'robots').map((t) => attr(t, 'content') ?? ''),
    canonicals: links.filter((t) => attr(t, 'rel') === 'canonical').map((t) => attr(t, 'href')),
    og: Object.fromEntries(
      metas
        .filter((t) => attr(t, 'property')?.startsWith('og:'))
        .map((t) => [attr(t, 'property'), attr(t, 'content')]),
    ),
    twitterCard: metaBy('name', 'twitter:card').length > 0,
    h1s: [...stripped.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) =>
      decode(m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()),
    ),
    jsonLd: [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map(
      (m) => m[1],
    ),
    imgs: [...stripped.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]),
    lang: html.match(/<html[^>]*\slang="([^"]+)"/i)?.[1],
    internalLinks: [...stripped.matchAll(/<a\b[^>]*href="(\/[^"#]*)"/gi)].map((m) => decode(m[1])),
  };
}

const pages = new Map(); // path -> parsed page

async function checkPage(path, {expectIndex}) {
  let res;
  try {
    res = await get(path);
  } catch (e) {
    add('CRITICAL', path, `request failed: ${e.message}`);
    return;
  }
  if (res.status >= 300 && res.status < 400) {
    add('HIGH', path, `redirects (${res.status}) to ${res.headers.get('location')}; link to the final URL`);
    return;
  }
  if (res.status !== 200) {
    add('CRITICAL', path, `HTTP ${res.status}`);
    return;
  }
  const p = parse(res.body);
  pages.set(path, p);
  const xRobots = res.headers.get('x-robots-tag') ?? '';
  const noindex = p.robots.some((r) => /noindex/i.test(r)) || /noindex/i.test(xRobots);

  if (!p.lang) add('MEDIUM', path, 'missing <html lang>');
  if (p.titles.length !== 1) add('CRITICAL', path, `expected 1 <title>, found ${p.titles.length}`);
  const title = p.titles[0] ?? '';
  if (expectIndex && (title.length < 15 || title.length > 70))
    add('LOW', path, `title length ${title.length} (aim for 15-65): "${title}"`);
  if (p.descriptions.length !== 1)
    add('HIGH', path, `expected 1 meta description, found ${p.descriptions.length}`);
  if (p.robots.length > 1) add('HIGH', path, `${p.robots.length} conflicting robots meta tags`);

  if (expectIndex) {
    if (noindex) add('CRITICAL', path, `indexable page is noindex (${p.robots.join(', ')} ${xRobots})`);
    if (p.canonicals.length !== 1)
      add('CRITICAL', path, `expected 1 canonical, found ${p.canonicals.length}`);
    else if (!p.canonicals[0].startsWith(base) && !/^https:\/\//.test(p.canonicals[0]))
      add('HIGH', path, `canonical not absolute: ${p.canonicals[0]}`);
    else {
      const canonPath = p.canonicals[0].replace(/^https?:\/\/[^/]+/, '') || '/';
      if (canonPath !== path.split('?')[0])
        add('MEDIUM', path, `canonical points elsewhere: ${canonPath}`);
    }
    if (p.h1s.length !== 1) add('HIGH', path, `expected 1 <h1>, found ${p.h1s.length}`);
    for (const k of ['og:title', 'og:description', 'og:image', 'og:url', 'og:type'])
      if (!p.og[k]) add('MEDIUM', path, `missing ${k}`);
    if (!p.twitterCard) add('LOW', path, 'missing twitter:card');
  } else if (!noindex) {
    add('HIGH', path, 'private/utility page is indexable (missing noindex)');
  }

  for (const raw of p.jsonLd) {
    try {
      const data = JSON.parse(raw);
      for (const node of [data].flat()) {
        if (!node['@context'] || !node['@type'])
          add('HIGH', path, `JSON-LD node without @context/@type: ${raw.slice(0, 80)}`);
        if (node.aggregateRating || node.review)
          add('MEDIUM', path, 'JSON-LD contains ratings/reviews; confirm they are real and visible');
      }
    } catch (e) {
      add('CRITICAL', path, `invalid JSON-LD: ${e.message}`);
    }
  }
  for (const img of p.imgs) {
    if (attr(img, 'alt') === undefined && !/aria-hidden="true"/.test(img))
      add('MEDIUM', path, `<img> without alt: ${attr(img, 'src')?.slice(0, 80)}`);
  }
}

async function checkText(path, contentType, mustInclude = []) {
  const res = await get(path);
  if (res.status !== 200) return add('CRITICAL', path, `HTTP ${res.status}`), null;
  if (!res.headers.get('content-type')?.includes(contentType))
    add('MEDIUM', path, `content-type ${res.headers.get('content-type')}, expected ${contentType}`);
  for (const s of mustInclude) if (!res.body.includes(s)) add('HIGH', path, `missing "${s}"`);
  return res.body;
}

async function main() {
  // robots.txt
  const robots = await checkText('/robots.txt', 'text/plain', ['Sitemap:', 'User-agent: *']);
  if (robots) {
    const star = robots.split(/User-agent:\s*\*/)[1]?.split(/\n\s*\n/)[0] ?? '';
    if (/^Disallow:\s*\/\s*$/m.test(star))
      add('CRITICAL', '/robots.txt', 'User-agent: * is blocked from the whole site (Disallow: /)');
    for (const bot of ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'PerplexityBot', 'Claude-SearchBot']) {
      const group = robots.split(new RegExp(`User-agent:\\s*${bot}\\b`, 'i'))[1]?.split(/\n\s*\n/)[0];
      if (group && /^Disallow:\s*\/\s*$/m.test(group))
        add('HIGH', '/robots.txt', `${bot} is blocked from the whole site`);
    }
  }

  // llms.txt
  await checkText('/llms.txt', 'text/plain', ['# ', '/collections/']);

  // sitemaps
  const index = await checkText('/sitemap.xml', 'xml', ['<sitemapindex']);
  const sitemapUrls = [];
  if (index) {
    const children = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    for (const child of children) {
      const childPath = child.replace(/^https?:\/\/[^/]+/, '');
      const xml = await checkText(childPath, 'xml', ['<urlset']);
      if (!xml) continue;
      const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
      for (const loc of locs) {
        const path = loc.replace(/^https?:\/\/[^/]+/, '') || '/';
        if (!loc.startsWith('http')) add('HIGH', childPath, `relative <loc>: ${loc}`);
        if (/[?#]/.test(path)) add('MEDIUM', childPath, `non-canonical URL in sitemap: ${loc}`);
      }
      sitemapUrls.push(
        ...locs
          .filter((l) => !/\.(jpe?g|png|webp|gif)$/i.test(l))
          .slice(0, maxPerSitemap)
          .map((l) => l.replace(/^https?:\/\/[^/]+/, '') || '/'),
      );
    }
    for (const path of INDEXABLE)
      if (!sitemapUrls.includes(path) && path !== '/policies' && path !== '/collections')
        add('MEDIUM', '/sitemap.xml', `indexable page not in any sitemap: ${path}`);
  }

  const indexable = [...new Set([...INDEXABLE, ...sitemapUrls])];
  await pool(indexable, (path) => checkPage(path, {expectIndex: true}));
  await pool(NOINDEX, (path) => checkPage(path, {expectIndex: false}));
  for (const path of NOT_FOUND) {
    const res = await get(path);
    if (res.status !== 404) add('HIGH', path, `expected 404, got ${res.status}`);
    else if (!/noindex/i.test(parse(res.body).robots.join(' ')))
      add('LOW', path, '404 page has no noindex robots meta');
  }

  // Trailing slash should not create a duplicate 200 page.
  const slash = await get('/about/');
  if (slash.status === 200) add('MEDIUM', '/about/', 'trailing-slash URL returns 200 instead of 301');

  // Duplicate titles / descriptions across indexable pages.
  const dupes = (key) => {
    const seen = new Map();
    for (const [path, p] of pages) {
      if (!indexable.includes(path)) continue;
      const v = p[key][0];
      if (!v) continue;
      seen.set(v, [...(seen.get(v) ?? []), path]);
    }
    for (const [v, paths] of seen)
      if (paths.length > 1) add('HIGH', paths.join(', '), `duplicate ${key.slice(0, -1)}: "${v.slice(0, 70)}"`);
  };
  dupes('titles');
  dupes('descriptions');

  // Internal links that 404 (sampled from crawled pages).
  const links = new Set();
  for (const p of pages.values()) for (const l of p.internalLinks) links.add(l.split('?')[0]);
  const toCheck = [...links].filter((l) => !/^\/(account|cart|cdn|api)/.test(l) && !pages.has(l));
  await pool(toCheck, async (link) => {
    const res = await get(link);
    if (res.status === 404 || res.status >= 500) add('HIGH', link, `internal link returns ${res.status}`);
    else if (res.status >= 300 && res.status < 400)
      add('LOW', link, `internal link redirects to ${res.headers.get('location')}`);
  });

  const order = {CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3};
  findings.sort((a, b) => order[a.severity] - order[b.severity]);
  if (asJson) {
    console.log(JSON.stringify({base, pagesChecked: pages.size, linksChecked: links.size, findings}, null, 2));
  } else {
    console.log(`SEO audit of ${base}: ${pages.size} pages, ${links.size} internal links`);
    for (const f of findings) console.log(`[${f.severity}] ${f.url}: ${f.message}`);
    const counts = Object.keys(order).map((s) => `${s} ${findings.filter((f) => f.severity === s).length}`);
    console.log(counts.join(' · '));
  }
  process.exit(findings.some((f) => f.severity === 'CRITICAL' || f.severity === 'HIGH') ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
