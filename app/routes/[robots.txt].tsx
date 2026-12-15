import type {Route} from './+types/[robots.txt]';
import {isIndexableHost, siteOrigin} from '~/lib/seo';

export function loader({request, context}: Route.LoaderArgs) {
  const {env} = context;
  // Deploy previews and other non-production hosts must stay out of every index.
  const body = isIndexableHost(request, env)
    ? robotsTxtData({url: siteOrigin(request, env)})
    : 'User-agent: *\nDisallow: /';

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain',

      'Cache-Control': `max-age=${60 * 60 * 24}`,
    },
  });
}

/**
 * AI search, answer-engine and user-triggered fetchers. These decide whether
 * the store can be found and cited in ChatGPT search, Claude, Perplexity,
 * Copilot and DuckDuckGo answers.
 */
const AI_SEARCH_CRAWLERS = [
  'OAI-SearchBot',
  'ChatGPT-User',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
  'DuckAssistBot',
  'Bingbot',
];

/**
 * Model-training crawlers and opt-out tokens. Allowed today by the owner's
 * choice; to opt out of AI training without affecting search visibility,
 * move these to a `Disallow: /` group.
 */
const AI_TRAINING_CRAWLERS = [
  'GPTBot',
  'ClaudeBot',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
  'meta-externalagent',
];

const AI_CRAWLERS = [...AI_SEARCH_CRAWLERS, ...AI_TRAINING_CRAWLERS];

function robotsTxtData({url}: {url?: string}) {
  const sitemapUrl = url ? `${url}/sitemap.xml` : undefined;

  return `
User-agent: *
${generalDisallowRules({sitemapUrl})}

# Google adsbot ignores robots.txt unless specifically named!
User-agent: adsbot-google
Disallow: /cart
Disallow: /account
Disallow: /search
Allow: /search/
Disallow: /search/?*

# AI search and assistant crawlers: allowed so the store can be cited in
# ChatGPT, Claude, Perplexity, Gemini and Copilot answers. Each named group
# replaces the "*" group for that bot, so the same private-path rules repeat.
${AI_CRAWLERS.map((bot) => `User-agent: ${bot}`).join('\n')}
${generalDisallowRules({sitemapUrl})}

User-agent: Nutch
Disallow: /

User-agent: AhrefsBot
Crawl-delay: 10
${generalDisallowRules({sitemapUrl})}

User-agent: AhrefsSiteAudit
Crawl-delay: 10
${generalDisallowRules({sitemapUrl})}

User-agent: MJ12bot
Crawl-Delay: 10

User-agent: Pinterest
Crawl-delay: 1
`.trim();
}

/**
 * This function generates disallow rules that generally follow what Shopify's
 * Online Store has as defaults for their robots.txt
 */
function generalDisallowRules({sitemapUrl}: {sitemapUrl?: string}) {
  return `Disallow: /cart
Disallow: /account
Disallow: /wishlist
Disallow: /discount/
Disallow: /collections/*sort_by*
Disallow: /*/collections/*sort_by*
Disallow: /collections/*+*
Disallow: /collections/*%2B*
Disallow: /collections/*%2b*
Disallow: /*/collections/*+*
Disallow: /*/collections/*%2B*
Disallow: /*/collections/*%2b*
Disallow: /*/collections/*filter*&*filter*
Disallow: /blogs/*+*
Disallow: /blogs/*%2B*
Disallow: /blogs/*%2b*
Disallow: /*/blogs/*+*
Disallow: /*/blogs/*%2B*
Disallow: /*/blogs/*%2b*
Disallow: /search
Allow: /search/
Disallow: /search/?*
${sitemapUrl ? `Sitemap: ${sitemapUrl}` : ''}`;
}
