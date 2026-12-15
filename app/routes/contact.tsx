import type {Route} from './+types/contact';
import {data, Form, Link, useActionData, useNavigation} from 'react-router';
import {breadcrumbJsonLd, getOrigin, seoMeta} from '~/lib/seo';

export const meta: Route.MetaFunction = ({matches}) =>
  seoMeta({
    matches,
    title: 'Contact Us',
    description:
      'Contact Jewels by Tulz about custom designs, diamonds, gemstones, orders or appointments. Send a message or email us directly.',
    path: '/contact',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'ContactPage',
        name: 'Contact Jewels by Tulz',
        url: `${getOrigin(matches)}/contact`,
        about: {'@id': `${getOrigin(matches)}/#organization`},
      },
      breadcrumbJsonLd(getOrigin(matches), [{name: 'Contact', path: '/contact'}]),
    ],
  });

export async function action({request, context}: Route.ActionArgs) {
  const formData = await request.formData();
  const firstName = String(formData.get('first_name') ?? '').trim();
  const lastName = String(formData.get('last_name') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();
  const subject = String(formData.get('subject') ?? '').trim();
  const note = String(formData.get('message') ?? '').trim();
  // Optional fields sent by the Custom Jewelry consultation form.
  const details = (
    [
      ['Phone', 'phone'],
      ['Interested in', 'interest'],
      ['Budget', 'budget'],
      ['Preferred contact', 'contact_method'],
    ] as const
  )
    .map(([label, key]) => [label, String(formData.get(key) ?? '').trim().slice(0, 200)])
    .filter(([, value]) => value)
    .map(([label, value]) => `${label}: ${value}`);
  const message = note && details.length ? `${details.join('\n')}\n\n${note}` : note;

  if (
    !firstName ||
    !email ||
    !subject ||
    !message ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return data(
      {ok: false, message: 'Please complete all fields with a valid email address.'},
      {status: 400},
    );
  }

  const shopDomain = context.env.PUBLIC_STORE_DOMAIN
    ?.replace(/^https?:\/\//, '')
    .replace(/\/$/, '');
  if (!shopDomain || !/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i.test(shopDomain)) {
    console.error('Contact form is missing a valid Shopify store domain.');
    return data(
      {ok: false, message: 'Your message could not be sent right now. Please try again later.'},
      {status: 503},
    );
  }

  const shopifyForm = new URLSearchParams({
    'form_type': 'contact',
    'utf8': '✓',
    'contact[first_name]': firstName,
    'contact[last_name]': lastName,
    'contact[email]': email,
    'contact[subject]': subject,
    'contact[body]': message,
  });

  try {
    const response = await fetch(`https://${shopDomain}/contact`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'text/html',
      },
      body: shopifyForm,
      redirect: 'manual',
    });

    // Shopify redirects successful contact submissions back to its contact page.
    if (response.status >= 300 && response.status < 400) {
      return data({ok: true, message: 'Thank you. Your message has been received.'});
    }

    console.error(`Shopify contact form returned status ${response.status}.`);
    return data(
      {ok: false, message: 'Your message could not be sent right now. Please try again later.'},
      {status: 502},
    );
  } catch (error) {
    console.error('Shopify contact form submission failed:', error);
    return data(
      {ok: false, message: 'Your message could not be sent right now. Please try again later.'},
      {status: 502},
    );
  }
}

export default function Contact() {
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const submitting = navigation.state === 'submitting';

  return (
    <article className="contact-page">
      <header className="contact-hero" aria-labelledby="contact-hero-heading">
        <div className="contact-hero-copy">
          <h1 id="contact-hero-heading">Contact Us</h1>
          <p className="contact-lead">
            We would love to hear from you. Send us a message with any questions about our
            collections or orders.
          </p>
        </div>
      </header>

      <section className="contact-grid" aria-labelledby="contact-grid-heading">
        <h2 id="contact-grid-heading" className="sr-only">
          Contact form
        </h2>

        <Form className="contact-form" method="post" key={actionData?.ok ? 'submitted' : 'form'}>
          <div className="contact-field">
            <label htmlFor="contact-first-name">First name</label>
            <input
              id="contact-first-name"
              name="first_name"
              type="text"
              autoComplete="given-name"
              required
            />
          </div>
          <div className="contact-field">
            <label htmlFor="contact-last-name">Last name</label>
            <input
              id="contact-last-name"
              name="last_name"
              type="text"
              autoComplete="family-name"
            />
          </div>
          <div className="contact-field">
            <label htmlFor="contact-email">Email</label>
            <input id="contact-email" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="contact-field">
            <label htmlFor="contact-subject">Subject</label>
            <input id="contact-subject" name="subject" type="text" required />
          </div>
          <div className="contact-field">
            <label htmlFor="contact-message">Message</label>
            <textarea id="contact-message" name="message" rows={6} required />
          </div>
          <button type="submit" className="contact-submit" disabled={submitting}>
            Send Message
          </button>
          {actionData?.ok && (
            <p className="contact-success" role="status">
              {actionData.message}
            </p>
          )}
          {actionData && !actionData.ok && (
            <p className="contact-error" role="alert">
              {actionData.message}
            </p>
          )}
        </Form>
      </section>

      <div className="contact-email">
        <a href="mailto:lorapg@yahoo.com">Email: lorapg@yahoo.com</a>
      </div>

      <div className="contact-closeout">
        <Link className="contact-action" to="/collections/all">
          Browse the collection
        </Link>
      </div>
    </article>
  );
}
