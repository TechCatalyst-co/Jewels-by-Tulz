import {data} from 'react-router';
import type {Route} from './+types/newsletter';

export async function action({request, context}: Route.ActionArgs) {
  const formData = await request.formData();
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const consent = formData.get('consent') === 'on';

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return data({ok: false, message: 'Enter a valid email address.'}, {status: 400});
  }

  if (!consent) {
    return data(
      {ok: false, message: 'Please agree to receive marketing emails to sign up.'},
      {status: 400},
    );
  }

  const env = context.env as typeof context.env & {
    SHOPIFY_ADMIN_CLIENT_ID?: string;
    SHOPIFY_ADMIN_CLIENT_SECRET?: string;
    SHOPIFY_MYSHOPIFY_DOMAIN?: string;
  };
  const {SHOPIFY_ADMIN_CLIENT_ID, SHOPIFY_ADMIN_CLIENT_SECRET, SHOPIFY_MYSHOPIFY_DOMAIN} = env;

  if (!SHOPIFY_ADMIN_CLIENT_ID || !SHOPIFY_ADMIN_CLIENT_SECRET || !SHOPIFY_MYSHOPIFY_DOMAIN) {
    console.error('Newsletter signup is missing Shopify Admin API environment configuration.');
    return data(
      {ok: false, message: 'Signup is temporarily unavailable. Please try again later.'},
      {status: 503},
    );
  }

  const shopDomain = SHOPIFY_MYSHOPIFY_DOMAIN.replace(/^https?:\/\//, '').replace(/\/$/, '');
  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i.test(shopDomain)) {
    console.error('Newsletter signup has an invalid Shopify myshopify.com domain.');
    return data(
      {ok: false, message: 'Signup is temporarily unavailable. Please try again later.'},
      {status: 503},
    );
  }

  try {
    const accessToken = await getAdminAccessToken({
      shopDomain,
      clientId: SHOPIFY_ADMIN_CLIENT_ID,
      clientSecret: SHOPIFY_ADMIN_CLIENT_SECRET,
    });
    const endpoint = `https://${shopDomain}/admin/api/2026-10/graphql.json`;

    const customerResult = await adminGraphql<{
      customerSet: {customer: {id: string} | null; userErrors: Array<{message: string}>};
    }>(endpoint, accessToken, `
      mutation NewsletterCustomerSet($identifier: CustomerSetIdentifiers!, $input: CustomerSetInput!) {
        customerSet(identifier: $identifier, input: $input) {
          customer { id }
          userErrors { message }
        }
      }
    `, {identifier: {email}, input: {email}});

    const customerSet = customerResult.customerSet;
    if (customerSet.userErrors.length || !customerSet.customer) {
      console.error('Shopify rejected newsletter customer upsert:', customerSet.userErrors);
      return data(
        {ok: false, message: 'Signup could not be completed. Please check your email and try again.'},
        {status: 400},
      );
    }

    const consentResult = await adminGraphql<{
      customerEmailMarketingConsentUpdate: {
        customer: {id: string} | null;
        userErrors: Array<{message: string}>;
      };
    }>(endpoint, accessToken, `
      mutation NewsletterEmailConsent($input: CustomerEmailMarketingConsentUpdateInput!) {
        customerEmailMarketingConsentUpdate(input: $input) {
          customer { id }
          userErrors { message }
        }
      }
    `, {
      input: {
        customerId: customerSet.customer.id,
        emailMarketingConsent: {
          marketingOptInLevel: 'SINGLE_OPT_IN',
          marketingState: 'SUBSCRIBED',
        },
      },
    });

    const consentUpdate = consentResult.customerEmailMarketingConsentUpdate;
    if (consentUpdate.userErrors.length || !consentUpdate.customer) {
      console.error('Shopify rejected newsletter consent update:', consentUpdate.userErrors);
      return data(
        {ok: false, message: 'Signup could not be completed. Please try again later.'},
        {status: 400},
      );
    }

    return data({
      ok: true,
      message: 'Thanks for signing up. Your email was added to our mailing list.',
    });
  } catch (error) {
    console.error('Newsletter signup failed:', error);
    return data(
      {ok: false, message: 'Signup is temporarily unavailable. Please try again later.'},
      {status: 500},
    );
  }
}

let cachedToken: {value: string; expiresAt: number} | undefined;

async function getAdminAccessToken({
  shopDomain,
  clientId,
  clientSecret,
}: {
  shopDomain: string;
  clientId: string;
  clientSecret: string;
}) {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.value;
  }

  const response = await fetch(`https://${shopDomain}/admin/oauth/access_token`, {
    method: 'POST',
    headers: {'Content-Type': 'application/x-www-form-urlencoded'},
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  if (!response.ok) {
    throw new Error(`Shopify token request failed with status ${response.status}`);
  }
  const result = (await response.json()) as {access_token?: string; expires_in?: number};
  if (!result.access_token) throw new Error('Shopify token response did not contain an access token');

  cachedToken = {
    value: result.access_token,
    expiresAt: Date.now() + (result.expires_in ?? 86_399) * 1000,
  };
  return cachedToken.value;
}

async function adminGraphql<T>(
  endpoint: string,
  accessToken: string,
  query: string,
  variables: Record<string, unknown>,
) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': accessToken,
    },
    body: JSON.stringify({query, variables}),
  });

  if (!response.ok) throw new Error(`Shopify Admin API returned status ${response.status}`);
  const result = (await response.json()) as {
    data?: T;
    errors?: Array<{message: string}>;
  };
  if (result.errors?.length) {
    throw new Error(result.errors.map((error) => error.message).join('; '));
  }
  if (!result.data) throw new Error('Shopify Admin API returned no data');
  return result.data;
}
