import type {Route} from './+types/contact';
import {Link} from 'react-router';
import {useState} from 'react';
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

export default function Contact() {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const parts = name.split(/\s+/);
    const first_name = parts[0] || '';
    const last_name = parts.slice(1).join(' ');
    const email = String(data.get('email') || '').trim();
    const subject = String(data.get('subject') || '');
    const message = String(data.get('message') || '');

    try {
      const res = await fetch('https://fmuhmqtxwvcgbeueaueg.supabase.co/functions/v1/intake-lead', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          token: 'caca27f3-fd00-466f-9164-40d90e7619c3',
          first_name,
          last_name,
          email,
          message: `Subject: ${subject}\n\n${message}`,
          source: 'website',
        }),
      });
      const responseText = await res.text();
      if (!res.ok) {
        throw new Error(`Submission failed (${res.status})${responseText ? `: ${responseText}` : ''}`);
      }
      setSubmitted(true);
      form.reset();
    } catch (err) {
      console.error('intake-lead error', err);
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  }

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

        <form className="contact-form" onSubmit={handleSubmit}>
          <div className="contact-field">
            <label htmlFor="contact-name">Name</label>
            <input id="contact-name" name="name" type="text" required />
          </div>
          <div className="contact-field">
            <label htmlFor="contact-email">Email</label>
            <input id="contact-email" name="email" type="email" required />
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
          {submitted && (
            <p className="contact-success" role="status">
              Thank you. Your message has been received.
            </p>
          )}
          {error && (
            <p className="contact-error" role="alert">
              {error}
            </p>
          )}
        </form>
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
