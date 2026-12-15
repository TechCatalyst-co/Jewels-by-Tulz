import type {Route} from './+types/custom-jewelry';
import {Link, useFetcher} from 'react-router';
import {breadcrumbJsonLd, getOrigin, seoMeta} from '~/lib/seo';
import type {action as contactAction} from './contact';

export const meta: Route.MetaFunction = ({matches}) =>
  seoMeta({
    matches,
    title: 'Custom Jewelry | Engagement Rings, Fine Jewelry and Redesign',
    description:
      'Design a custom engagement ring or fine jewelry piece with Jewels by Tulz, or redesign jewelry you already own. Request a consultation.',
    path: '/custom-jewelry',
    jsonLd: [
      breadcrumbJsonLd(getOrigin(matches), [
        {name: 'Custom Jewelry', path: '/custom-jewelry'},
      ]),
    ],
  });

// Placeholder copy until the client supplies final text for each section.
const SECTIONS = [
  {
    id: 'engagement-rings',
    title: 'Custom Engagement Rings',
    body: 'Choose a natural or lab-grown diamond, then the shape, setting and metal. We guide you through each choice and show you the design before it is made.',
    cta: {label: 'Browse engagement rings', to: '/collections/bridal'},
  },
  {
    id: 'fine-jewelry',
    title: 'Custom Fine Jewelry',
    body: 'Pendants, earrings, bracelets and rings made to your design in solid gold, with diamonds or gemstones you choose.',
    cta: {label: 'Browse fine jewelry', to: '/collections/fine-jewelry'},
  },
  {
    id: 'redesign',
    title: 'Jewelry Redesign',
    body: 'Give inherited or unworn pieces a new life. Bring us your stones and gold, and we will design something you will wear every day.',
  },
] as const;

const INTERESTS = [
  'Custom engagement ring',
  'Custom fine jewelry',
  'Jewelry redesign',
  'Something else',
];

export default function CustomJewelry() {
  const fetcher = useFetcher<typeof contactAction>();
  const result = fetcher.data;
  const submitting = fetcher.state !== 'idle';

  return (
    <article className="contact-page custom-page">
      <header className="contact-hero" aria-labelledby="custom-hero-heading">
        <div className="contact-hero-copy">
          <h1 id="custom-hero-heading">Custom Jewelry</h1>
          <p className="contact-lead">
            Engagement rings, fine jewelry and redesigns, made to your vision.
          </p>
          <nav aria-label="On this page">
            <ul className="custom-jump">
              {SECTIONS.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`}>{section.title}</a>
                </li>
              ))}
              <li>
                <a href="#consultation">Request a Consultation</a>
              </li>
            </ul>
          </nav>
        </div>
      </header>

      <div className="custom-sections">
        {SECTIONS.map((section) => (
          <section
            key={section.id}
            id={section.id}
            className="custom-section"
            aria-labelledby={`${section.id}-heading`}
          >
            <h2 id={`${section.id}-heading`}>{section.title}</h2>
            <p>{section.body}</p>
            {'cta' in section && (
              <Link className="custom-link" to={section.cta.to} prefetch="intent">
                {section.cta.label}
              </Link>
            )}
          </section>
        ))}
      </div>

      <section
        id="consultation"
        className="custom-consultation"
        aria-labelledby="consultation-heading"
      >
        <h2 id="consultation-heading">Request a Consultation</h2>
        <p className="custom-consultation-lead">
          Tell us what you have in mind and we will be in touch to set up a time.
          Fields marked <span aria-hidden="true">*</span>
          <span className="sr-only">with an asterisk</span> are required.
        </p>

        <fetcher.Form
          className="contact-form"
          method="post"
          action="/contact"
          key={result?.ok ? 'submitted' : 'form'}
        >
          <input type="hidden" name="subject" value="Custom jewelry consultation" />
          <div className="custom-form-row">
            <div className="contact-field">
              <label htmlFor="custom-first-name">
                First name <span aria-hidden="true">*</span>
              </label>
              <input
                id="custom-first-name"
                name="first_name"
                type="text"
                autoComplete="given-name"
                required
              />
            </div>
            <div className="contact-field">
              <label htmlFor="custom-last-name">Last name</label>
              <input
                id="custom-last-name"
                name="last_name"
                type="text"
                autoComplete="family-name"
              />
            </div>
          </div>
          <div className="custom-form-row">
            <div className="contact-field">
              <label htmlFor="custom-email">
                Email <span aria-hidden="true">*</span>
              </label>
              <input
                id="custom-email"
                name="email"
                type="email"
                autoComplete="email"
                required
              />
            </div>
            <div className="contact-field">
              <label htmlFor="custom-phone">Phone</label>
              <input id="custom-phone" name="phone" type="tel" autoComplete="tel" />
            </div>
          </div>
          <div className="custom-form-row">
            <div className="contact-field">
              <label htmlFor="custom-interest">I am interested in</label>
              <select id="custom-interest" name="interest" defaultValue={INTERESTS[0]}>
                {INTERESTS.map((interest) => (
                  <option key={interest}>{interest}</option>
                ))}
              </select>
            </div>
            <div className="contact-field">
              <label htmlFor="custom-budget">Budget (optional)</label>
              <input id="custom-budget" name="budget" type="text" />
            </div>
          </div>
          <fieldset className="contact-field custom-fieldset">
            <legend>Preferred contact</legend>
            <div className="custom-radios">
              {['Email', 'Phone'].map((method) => (
                <label key={method} className="custom-radio">
                  <input
                    type="radio"
                    name="contact_method"
                    value={method}
                    defaultChecked={method === 'Email'}
                  />
                  {method}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="contact-field">
            <label htmlFor="custom-message">
              Tell us about your idea <span aria-hidden="true">*</span>
            </label>
            <textarea id="custom-message" name="message" rows={6} required />
          </div>
          <button type="submit" className="contact-submit" disabled={submitting}>
            {submitting ? 'Sending…' : 'Request Consultation'}
          </button>
          <div aria-live="polite">
            {result?.ok && (
              <p className="contact-success" role="status">
                Thank you. We have your request and will be in touch soon.
              </p>
            )}
          </div>
          {result && !result.ok && (
            <p className="contact-error" role="alert">
              {result.message}
            </p>
          )}
        </fetcher.Form>
      </section>
    </article>
  );
}
