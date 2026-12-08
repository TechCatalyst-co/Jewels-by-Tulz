import * as serverBuild from 'virtual:react-router/server-build';
import type {Context} from '@netlify/edge-functions';
import {createRequestHandler, storefrontRedirect} from '@shopify/hydrogen';
import {createHydrogenRouterContext} from '~/lib/context';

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
     * React Router answers a route-discovery request (/__manifest) with a
     * 204 + `X-Remix-Reload-Document` when the browser's build version
     * doesn't match the server's. Netlify's CDN was caching that 204 and
     * serving it to up-to-date browsers too, so they could never discover
     * routes like /account/login ("No route matches URL") until a full
     * refresh. Never cache the 204; the normal 200 manifest responses stay
     * cacheable because they are keyed by version.
     */
    if (
      response.status === 204 &&
      new URL(request.url).pathname === '/__manifest'
    ) {
      const headers = new Headers(response.headers);
      headers.set('Cache-Control', 'no-store');
      headers.set('Netlify-CDN-Cache-Control', 'no-store');
      response = new Response(null, {status: 204, headers});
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
