import * as serverBuild from 'virtual:react-router/server-build';
import type {Context} from '@netlify/edge-functions';
import {createRequestHandler, storefrontRedirect} from '@shopify/hydrogen';
import {createHydrogenRouterContext} from '~/lib/context';
import {isIndexableHost} from '~/lib/seo';

/**
 * In production this runs in Deno (Netlify Edge Functions),
 * otherwise in Node.js (Vite dev server).
 */
const getEnv = () => {
  if (globalThis.Netlify) {
    return globalThis.Netlify.env.toObject();
  }
  return process.env;
};

/**
 * Netlify Edge Function handler for the Hydrogen storefront.
 */
export default async function handler(
  request: Request,
  netlifyContext: Context,
): Promise<Response | undefined> {
  try {
    const env = getEnv() as unknown as Env;

    /**
     * One URL per page: /about/ -> /about (301). Leaves "/" and files alone.
     * Only for GET/HEAD so form posts are never redirected.
     */
    const requestUrl = new URL(request.url);
    if (
      (request.method === 'GET' || request.method === 'HEAD') &&
      requestUrl.pathname.length > 1 &&
      requestUrl.pathname.endsWith('/')
    ) {
      requestUrl.pathname = requestUrl.pathname.replace(/\/+$/, '') || '/';
      return new Response(null, {
        status: 301,
        headers: {Location: requestUrl.pathname + requestUrl.search},
      });
    }

    // Netlify Edge Functions support waitUntil natively. Hydrogen only uses
    // `waitUntil` from the execution context at runtime.
    const executionContext = {
      waitUntil: netlifyContext.waitUntil.bind(netlifyContext),
    } as ExecutionContext;

    const hydrogenContext = await createHydrogenRouterContext(
      request,
      env,
      executionContext,
    );

    /**
     * Create a Hydrogen request handler that internally
     * delegates to React Router for routing and rendering.
     */
    const handleRequest = createRequestHandler({
      build: serverBuild,
      mode: process.env.NODE_ENV,
      getLoadContext: () => hydrogenContext,
    });

    let response = await handleRequest(request);

    /**
     * Responses passed through from Shopify (e.g. the Storefront API proxy at
     * /api/:version/graphql.json) keep Shopify's `content-encoding` header,
     * but the edge runtime's fetch has already decompressed the body. Drop
     * the stale header so browsers don't try to decode it again; Netlify's
     * CDN compresses the response on the way out.
     */
    if (response.headers.has('content-encoding')) {
      const headers = new Headers(response.headers);
      headers.delete('content-encoding');
      headers.delete('content-length');
      response = new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }

    /**
     * Never cache React Router's route-discovery responses (/__manifest).
     * By default they're `public, max-age=31536000, immutable`. On Netlify
     * a wrong answer got cached (a 204 "reload" response, and a manifest for
     * /account served for /account/login), and because it was immutable the
     * browser kept it for a year: client-side navigation to /account/login
     * then failed with "No route matches URL" or "No result found for
     * routeId routes/$" until a full refresh. These are tiny JSON requests,
     * so always asking the edge function is cheap and always correct.
     */
    if (new URL(request.url).pathname === '/__manifest') {
      const headers = new Headers(response.headers);
      headers.set('Cache-Control', 'no-store');
      headers.set('Netlify-CDN-Cache-Control', 'no-store');
      response = new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }

    /** Keep deploy previews, branch deploys and non-production hosts out of search. */
    if (!isIndexableHost(request, env)) {
      response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    }

    if (hydrogenContext.session.isPending) {
      response.headers.set(
        'Set-Cookie',
        await hydrogenContext.session.commit(),
      );
    }

    if (response.status === 404) {
      /**
       * Check for redirects only when there's a 404 from the app.
       * If the redirect doesn't exist, then `storefrontRedirect`
       * will pass through the 404 response.
       */
      return storefrontRedirect({
        request,
        response,
        storefront: hydrogenContext.storefront,
      });
    }

    return response;
  } catch (error) {
    console.error(error);
    return new Response('An unexpected error occurred', {status: 500});
  }
}
