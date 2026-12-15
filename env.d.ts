/// <reference types="vite/client" />
/// <reference types="react-router" />
/// <reference types="@shopify/hydrogen/react-router-types" />

// Hydrogen expects a global ExecutionContext (normally provided by
// @shopify/oxygen-workers-types). On Netlify we only need `waitUntil`.
declare global {
  interface ExecutionContext {
    waitUntil(promise: Promise<unknown>): void;
  }

  interface Env {
    /** Production origin, e.g. https://www.example.com. See siteOrigin() in app/lib/seo.ts. */
    PUBLIC_SITE_URL?: string;
  }
}

// Enhance TypeScript's built-in typings.
import '@total-typescript/ts-reset';
