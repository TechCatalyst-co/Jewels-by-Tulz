import {Link} from 'react-router';
import {seoMeta} from '~/lib/seo';
import type {Route} from './+types/policies.terms-and-privacy';

export const meta: Route.MetaFunction = ({matches}) =>
  seoMeta({
    matches,
    title: 'Terms of Service and Privacy Policy',
    description:
      'General terms for using the Jewels by Tulz online storefront and information about privacy.',
    path: '/policies/terms-and-privacy',
  });

const SECTIONS = [
  {id: 'orders', title: 'Orders and availability'},
  {id: 'privacy', title: 'Privacy'},
  {id: 'updates', title: 'Policy updates'},
] as const;

export default function TermsAndPrivacy() {
  return (
    <article className="legal-page" aria-labelledby="legal-title">
      <header className="legal-hero">
        <p className="legal-eyebrow">Legal</p>
        <h1 id="legal-title">Terms of Service and Privacy Policy</h1>
        <p className="legal-lead">
          These terms explain the general conditions for using this online
          storefront and how information may be handled when you browse or shop.
          By using the site, you agree to use it lawfully and not interfere with
          its operation.
        </p>
      </header>

      <div className="legal-layout">
        <nav className="legal-toc" aria-labelledby="legal-toc-title">
          <h2 id="legal-toc-title" className="legal-toc-title">
            On this page
          </h2>
          <ol>
            {SECTIONS.map((section) => (
              <li key={section.id}>
                {/* Router Link, not a plain anchor: ScrollRestoration
                    undoes native hash jumps but scrolls to the target
                    of a router hash navigation. */}
                <Link to={`#${section.id}`}>{section.title}</Link>
              </li>
            ))}
          </ol>
        </nav>

        <div className="legal-body">
          <section className="legal-section" aria-labelledby="orders">
            <h2 id="orders">Orders and availability</h2>
            <p>
              Product information and availability may change. An order is
              subject to confirmation and acceptance. If information about a
              product or order needs correction, the order may need to be
              adjusted or cancelled. Applicable shipping, return, and refund
              terms shown at checkout or published by the store also apply.
            </p>
          </section>

          <section className="legal-section" aria-labelledby="privacy">
            <h2 id="privacy">Privacy</h2>
            <p>
              The storefront may process information you provide, such as
              details needed to manage an account, respond to an inquiry, or
              fulfill an order. The site also uses browser storage for features
              you choose to use, such as keeping a guest wishlist on your
              device. This wishlist is stored in that browser and is not
              associated with an account.
            </p>
            <p>
              The store is built on Shopify. Information needed to operate the
              storefront, checkout, and order process may be handled by Shopify
              and related service providers under their applicable terms and
              privacy practices. Payment details are entered through the
              checkout flow; this storefront does not itself collect payment
              card details.
            </p>
            <p>
              You can control browser storage through your browser settings.
              Clearing that storage may remove a guest wishlist saved on the
              device. The site does not promise that clearing browser storage
              removes information held by Shopify or other service providers.
            </p>
          </section>

          <section className="legal-section" aria-labelledby="updates">
            <h2 id="updates">Policy updates</h2>
            <p>
              These terms may be updated as the storefront changes. The version
              displayed on this page applies while it is published here.
            </p>
          </section>

          <section className="legal-contact" aria-labelledby="legal-contact-title">
            <h2 id="legal-contact-title">Questions?</h2>
            <p>
              For questions about an order or this policy, we&apos;re happy to
              help.
            </p>
            <Link className="legal-contact-button" to="/contact">
              Contact us
            </Link>
          </section>
        </div>
      </div>
    </article>
  );
}
