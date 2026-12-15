import {Suspense} from 'react';
import {Await, NavLink, useFetcher} from 'react-router';
import {FaInstagram} from 'react-icons/fa';
import {SiTiktok} from 'react-icons/si';
import type {FooterQuery, HeaderQuery} from 'storefrontapi.generated';

interface FooterProps {
  footer: Promise<FooterQuery | null>;
  header: HeaderQuery;
  publicStoreDomain: string;
}

export function Footer({
  footer: footerPromise,
  header,
  publicStoreDomain,
}: FooterProps) {
  const newsletter = useFetcher<{ok: boolean; message: string}>();
  return (
    <Suspense>
      <Await resolve={footerPromise}>
        {(footer) => (
          <footer className="footer">
            <div className="footer-columns">
              <div className="footer-column">
                <h3 className="footer-heading">Help &amp; Info</h3>
                <ul className="footer-link-list">
                  <li>
                    <NavLink className="footer-link" to="/contact">
                      Contact Us
                    </NavLink>
                  </li>
                  <li>
                    <NavLink className="footer-link" to="/faq">
                      FAQs
                    </NavLink>
                  </li>
                  <li>
                    <NavLink className="footer-link" to="/account">
                      Account
                    </NavLink>
                  </li>
                  <li>
                    <NavLink className="footer-link" to="/policies/terms-and-privacy">
                      Privacy Policy
                    </NavLink>
                  </li>
                </ul>
              </div>

              <div className="footer-column">
                <h3 className="footer-heading">Newsletter</h3>
                <p className="footer-newsletter-incentive">
                  Subscribe to our newsletter for the latest updates and exclusive offers.
                </p>
                <newsletter.Form className="footer-newsletter-form" method="post" action="/newsletter">
                  <input type="hidden" name="consent" value="on" />
                  <input
                    type="email"
                    name="email"
                    placeholder="Enter your email"
                    aria-label="Email address"
                    required
                  />
                  <button
                    type="submit"
                    className="footer-newsletter-button"
                    disabled={newsletter.state !== 'idle'}
                  >
                    {newsletter.state === 'submitting' ? 'SUBSCRIBING…' : 'SUBSCRIBE'}
                  </button>
                </newsletter.Form>
                <p className="footer-newsletter-consent">
                  By subscribing, you agree to receive marketing emails. You can unsubscribe at any time. See our{' '}
                  <NavLink to="/policies/terms-and-privacy">Privacy Policy</NavLink>.
                </p>
                {newsletter.data?.message && (
                  <p className="footer-newsletter-status" role="status">
                    {newsletter.data.message}
                  </p>
                )}
              </div>

              <div className="footer-column">
                <h3 className="footer-heading">Contact</h3>
                <ul className="footer-link-list">
                  <li>
                    <NavLink className="footer-link" to="/contact">
                      Contact Us
                    </NavLink>
                  </li>
                  <li>
                    <NavLink className="footer-link" to="/about">
                      About Us
                    </NavLink>
                  </li>
                </ul>
              </div>
            </div>

            <div className="footer-subbar">
              <span className="footer-copyright">
                &copy; {/* TODO: wire dynamic copyright date / legal route */}
                Jewels by Tulz | Powered by <a href="https://www.techcatalyst.co/" target="_blank" rel="noopener noreferrer"><b>TechCatalyst</b><span className="sr-only"> (opens in a new tab)</span></a>
              </span>
              <div className="footer-social">
                <a
                  href="https://www.instagram.com/jewelsbytulz/"
                  aria-label="Instagram (opens in a new tab)"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FaInstagram size={18} aria-hidden="true" focusable="false" />
                </a>
                <a
                  href="https://www.tiktok.com/@jewels.by.tulz?_r=1&_t=ZT-91bY7TsnoHl"
                  aria-label="TikTok (opens in a new tab)"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <SiTiktok size={18} aria-hidden="true" focusable="false" role="presentation" />
                </a>
              </div>
            </div>
          </footer>
        )}
      </Await>
    </Suspense>
  );
}
