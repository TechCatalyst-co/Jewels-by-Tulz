import type {MetaDescriptor} from 'react-router';

/**
 * Central SEO + LLM (generative engine) helpers.
 *
 * React Router only renders the `meta` of the deepest matching route, so every
 * route should build its full tag set through `seoMeta()` to get consistent
 * title, description, canonical, Open Graph, Twitter and JSON-LD output.
 */

export const SITE = {
  name: 'Jewels by Tulz',
  tagline: 'Fine Jewelry for Every Day',
  description:
    'Jewels by Tulz is a third-generation jeweler offering fine jewelry, natural and lab-grown diamonds, gemstones, custom designs, and Jewels by Tulz Too gold-layered pieces with personal, one-on-one service.',
  email: 'lorapg@yahoo.com',
  /** Link-preview image: the homepage hero, cropped to 1200x630 (1.91:1) as a JPG for messaging apps. */
  defaultImage: '/og-image.jpg',
  defaultImageAlt: 'A warm welcome inside the Jewels by Tulz showroom',
  defaultImageWidth: 1200,
  defaultImageHeight: 630,
  locale: 'en_US',
  /** Official social profiles, linked from the footer. */
  sameAs: [
    'https://www.instagram.com/jewelsbytulz/',
    'https://www.tiktok.com/@jewels.by.tulz',
  ],
} as const;

/** Titles longer than this skip the " | Jewels by Tulz" suffix so the product name isn't truncated in results. */
const MAX_TITLE_FOR_SUFFIX = 50;

/**
 * The canonical origin for URLs in canonical tags, Open Graph, JSON-LD,
 * robots.txt and sitemaps. Set PUBLIC_SITE_URL (e.g. https://www.example.com)
 * in production so every host serving the site (custom domain, *.netlify.app,
 * deploy previews) points search engines at the one production domain.
 */
export function siteOrigin(request: Request, env?: {PUBLIC_SITE_URL?: string}) {
  const configured = env?.PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
  if (configured && /^https?:\/\//.test(configured)) return configured;
  return new URL(request.url).origin.replace(/^http:\/\/(?!localhost|127\.)/, 'https://');
}

/**
 * Whether this host may be indexed. Netlify deploy previews and branch deploys
 * (`<prefix>--<site>.netlify.app`) never are; when PUBLIC_SITE_URL is set, only
 * its host is.
 */
export function isIndexableHost(request: Request, env?: {PUBLIC_SITE_URL?: string}) {
  const host = new URL(request.url).hostname;
  if (/--[a-z0-9-]+\.netlify\.app$/i.test(host)) return false;
  const configured = env?.PUBLIC_SITE_URL?.trim();
  if (!configured) return true;
  try {
    return new URL(configured).hostname === host;
  } catch {
    return true;
  }
}

type MatchLike = {id?: string; data?: unknown; loaderData?: unknown} | undefined;

/** Read the absolute site origin that the root loader exposes. */
export function getOrigin(matches: readonly MatchLike[] | undefined): string {
  const root = matches?.find((m) => m?.id === 'root');
  const data = (root?.loaderData ?? root?.data) as {siteUrl?: string} | undefined;
  return data?.siteUrl ?? '';
}

export function absoluteUrl(origin: string, pathOrUrl?: string | null) {
  if (!pathOrUrl) return undefined;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${origin}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

/** Strip HTML and collapse whitespace, then trim to a search-friendly length. */
export function cleanDescription(text?: string | null, max = 160) {
  if (!text) return undefined;
  const plain = text
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')) || cut}…`;
}

export function withSiteName(title: string) {
  if (title.includes(SITE.name) || title.length > MAX_TITLE_FOR_SUFFIX) return title;
  return `${title} | ${SITE.name}`;
}

type JsonLd = Record<string, unknown>;

export function seoMeta({
  matches,
  title,
  description,
  path,
  image,
  imageAlt,
  type = 'website',
  noindex = false,
  jsonLd = [],
  extra = [],
}: {
  matches: readonly MatchLike[] | undefined;
  title: string;
  description?: string | null;
  /** Path for the canonical URL (no query string). */
  path?: string;
  image?: string | null;
  imageAlt?: string | null;
  type?: 'website' | 'product' | 'article';
  noindex?: boolean;
  jsonLd?: JsonLd[];
  extra?: MetaDescriptor[];
}): MetaDescriptor[] {
  const origin = getOrigin(matches);
  const fullTitle = withSiteName(title);
  const desc = cleanDescription(description || SITE.description) ?? SITE.description;
  const canonical = path !== undefined ? absoluteUrl(origin, path) : undefined;
  const usingDefault = !image;
  const img = absoluteUrl(origin, image || SITE.defaultImage);
  const alt = imageAlt || (usingDefault ? SITE.defaultImageAlt : undefined);

  const tags: MetaDescriptor[] = [
    {title: fullTitle},
    {name: 'description', content: desc},
    {
      name: 'robots',
      content: noindex
        ? 'noindex, follow'
        : 'index, follow, max-image-preview:large, max-snippet:-1',
    },
    {property: 'og:site_name', content: SITE.name},
    {property: 'og:locale', content: SITE.locale},
    {property: 'og:type', content: type},
    {property: 'og:title', content: fullTitle},
    {property: 'og:description', content: desc},
    {name: 'twitter:card', content: 'summary_large_image'},
    {name: 'twitter:title', content: fullTitle},
    {name: 'twitter:description', content: desc},
  ];

  if (canonical && !noindex) {
    tags.push({tagName: 'link', rel: 'canonical', href: canonical});
    tags.push({property: 'og:url', content: canonical});
  }
  if (img) {
    tags.push({property: 'og:image', content: img});
    tags.push({name: 'twitter:image', content: img});
    if (usingDefault) {
      tags.push({property: 'og:image:type', content: 'image/jpeg'});
      tags.push({property: 'og:image:width', content: String(SITE.defaultImageWidth)});
      tags.push({property: 'og:image:height', content: String(SITE.defaultImageHeight)});
    }
    if (alt) {
      tags.push({property: 'og:image:alt', content: alt});
      tags.push({name: 'twitter:image:alt', content: alt});
    }
  }
  for (const data of jsonLd) {
    tags.push({'script:ld+json': data});
  }
  return [...tags, ...extra];
}

/** Organization + WebSite schema, rendered on the homepage. */
export function siteJsonLd(origin: string, logo?: string): JsonLd[] {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'JewelryStore',
      '@id': `${origin}/#organization`,
      name: SITE.name,
      url: `${origin}/`,
      description: SITE.description,
      email: SITE.email,
      sameAs: SITE.sameAs,
      ...(logo ? {logo: absoluteUrl(origin, logo), image: absoluteUrl(origin, logo)} : {}),
      brand: [
        {'@type': 'Brand', name: SITE.name},
        {'@type': 'Brand', name: 'Jewels by Tulz Too'},
      ],
      knowsAbout: [
        'Fine jewelry',
        'Natural diamonds',
        'Lab-grown diamonds',
        'Gemstones',
        'Custom jewelry design',
        'Gold-layered jewelry',
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': `${origin}/#website`,
      name: SITE.name,
      url: `${origin}/`,
      publisher: {'@id': `${origin}/#organization`},
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${origin}/search?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
  ];
}

export function breadcrumbJsonLd(
  origin: string,
  items: Array<{name: string; path: string}>,
): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{name: 'Home', path: '/'}, ...items].map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(origin, item.path),
    })),
  };
}
