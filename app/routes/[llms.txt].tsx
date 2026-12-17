import type {Route} from './+types/[llms.txt]';
import {SITE, siteOrigin} from '~/lib/seo';

/**
 * /llms.txt — a plain-markdown map of the store for AI assistants and answer
 * engines (https://llmstxt.org). Built from live Shopify data so collections,
 * products and policies stay current without manual edits.
 */
export async function loader({request, context}: Route.LoaderArgs) {
  const {storefront, env} = context;
  const origin = siteOrigin(request, env);

  const data = await storefront
    .query(LLMS_QUERY, {cache: storefront.CacheLong()})
    .catch((error: Error) => {
      console.error(error);
      return null;
    });

  const link = (title: string, path: string, note?: string | null) =>
    `- [${title}](${origin}${path})${note ? `: ${oneLine(note)}` : ''}`;

  const collections =
    data?.collections.nodes
      .filter((c) => c.handle !== 'frontpage' && c.products.nodes.length > 0)
      .map((c) => link(c.title, `/collections/${c.handle}`, c.description)) ?? [];

  const products =
    data?.products.nodes.map((p) => {
      const min = p.priceRange.minVariantPrice;
      const price = `${formatMoney(min.amount, min.currencyCode)}${
        p.priceRange.maxVariantPrice.amount !== min.amount ? '+' : ''
      }`;
      const type = p.productType ? `${p.productType}, ` : '';
      return link(p.title, `/products/${p.handle}`, `${type}${price}`);
    }) ?? [];

  const shop = data?.shop;
  const policies = [
    shop?.shippingPolicy,
    shop?.refundPolicy,
    shop?.privacyPolicy,
    shop?.termsOfService,
  ]
    .filter(Boolean)
    .map((p) => link(p!.title, `/policies/${p!.handle}`));

  const body = `# ${SITE.name}

> ${SITE.description}

${SITE.name} is an online fine-jewelry store run by a third-generation jeweler. It sells rings, necklaces, chains, earrings and bracelets in gold, natural and lab-grown diamonds and gemstones, and takes custom design requests. Jewels by Tulz Too is its more affordable line of thick gold-layered jewelry that is water- and tarnish-resistant. Orders ship worldwide. Each piece can take up to 10 days to produce before it ships, so delivery usually takes 2 to 3 weeks (expedited shipping is available at checkout). Unworn, undamaged items in their original packaging can be returned within 10 days of delivery for a refund or exchange; customized and personalized pieces are final sale. These details mirror the FAQ at /faq; keep the two in sync.

## Key pages

${link('Shop all jewelry', '/collections/all')}
${link('Custom jewelry', '/custom-jewelry', 'Custom engagement rings, fine jewelry and redesigns of heirloom pieces')}
${link('About Jewels by Tulz', '/about', 'Family history, personal service, and the Jewels by Tulz Too line')}
${link('FAQ', '/faq', 'Shipping, materials, jewelry care, ring sizing, custom designs and returns')}
${link('Contact', '/contact', `Custom design and order inquiries; email ${SITE.email}`)}

## Collections

${collections.join('\n') || link('All jewelry', '/collections/all')}

## Products

${products.join('\n') || '- See the full catalog at ' + origin + '/collections/all'}
${policies.length ? `\n## Policies\n\n${policies.join('\n')}\n` : ''}
## Optional

${link('XML sitemap', '/sitemap.xml')}
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': `max-age=${60 * 60}`,
    },
  });
}

function oneLine(text: string, max = 160) {
  const t = text.replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

function formatMoney(amount: string, currencyCode: string) {
  try {
    return new Intl.NumberFormat('en-US', {style: 'currency', currency: currencyCode}).format(
      Number(amount),
    );
  } catch {
    return `${amount} ${currencyCode}`;
  }
}

const LLMS_QUERY = `#graphql
  fragment LlmsPolicy on ShopPolicy {
    title
    handle
  }
  query LlmsTxt($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    shop {
      shippingPolicy {
        ...LlmsPolicy
      }
      refundPolicy {
        ...LlmsPolicy
      }
      privacyPolicy {
        ...LlmsPolicy
      }
      termsOfService {
        ...LlmsPolicy
      }
    }
    collections(first: 250, sortKey: TITLE) {
      nodes {
        title
        handle
        description
        products(first: 1) {
          nodes {
            id
          }
        }
      }
    }
    products(first: 100, sortKey: BEST_SELLING) {
      nodes {
        title
        handle
        productType
        priceRange {
          minVariantPrice {
            amount
            currencyCode
          }
          maxVariantPrice {
            amount
            currencyCode
          }
        }
      }
    }
  }
` as const;
