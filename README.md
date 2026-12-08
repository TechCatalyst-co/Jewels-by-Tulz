# Hydrogen Framework for Shopify: Jewels-by-Tulz

Hydrogen is Shopify’s stack for headless commerce. Hydrogen is designed to dovetail with [React Router](https://reactrouter.com/), the modern multi-strategy router for React. This template contains a **minimal setup** of components, queries and tooling to get started with Hydrogen.

[Check out Hydrogen docs](https://shopify.dev/custom-storefronts/hydrogen)
[Get familiar with React Router](https://reactrouter.com/start/framework/routing)

## What's included

- React Router
- Hydrogen
- Oxygen
- Vite
- Shopify CLI
- ESLint
- Prettier
- GraphQL generator
- TypeScript and JavaScript flavors
- Minimal setup of components and routes

## Getting started

**Requirements:**

- Node.js version 22.x or 24.x

```bash
npm create @shopify/hydrogen@latest
```

## Building for production

```bash
npm run build
```

## Local development

```bash
npm run dev
```

## Deploying to Netlify

The storefront runs on Netlify Edge Functions (Deno) through
`@netlify/vite-plugin-react-router`. Build settings live in `netlify.toml`
(`npm run build`, publish `dist/client`, Node 24).

1. In Netlify, add a new project from the GitHub repo. Netlify reads `netlify.toml`, so the build settings fill in automatically.
2. Add the environment variables listed in `.env.example`, either in the UI (give them the **Builds** and **Functions** scopes) or from the CLI:

   ```bash
   npx netlify env:import .env
   ```

3. Deploy. Any later change to an environment variable needs a new deploy before the live site picks it up.
4. In the Shopify admin, open **Hydrogen** or **Headless** > your storefront > **Customer Account API** settings, and add the Netlify domain (for example `https://your-site.netlify.app`, plus your custom domain) to:
   - Callback URI(s): `https://<domain>/account/authorize`
   - JavaScript origin(s): `https://<domain>`
   - Logout URI(s): `https://<domain>`

   Without this, customer login on the live site fails.

Store data, cart and checkout keep coming from Shopify at request time, so product and price changes in the Shopify admin appear without a redeploy.

To test the production build locally against `.env`:

```bash
npm run build && npm run preview
```

## Setup for using Customer Account API (`/account` section)

Follow step 1 and 2 of <https://shopify.dev/docs/custom-storefronts/building-with-the-customer-account-api/hydrogen#step-1-set-up-a-public-domain-for-local-development>
