import {useEffect, useState} from 'react';
import {useFetcher} from 'react-router';

export function PromoDiscountWidget() {
  const signup = useFetcher<{ok: boolean; message: string}>();
  const [isOpen, setIsOpen] = useState(false);
  const [hidden, setHidden] = useState(false);

  // Temporarily disabled — kept intact for future reactivation
  const disabled = true;

  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, []);

  if (disabled) return null;

  return (
    <>
      {!hidden && (
        <div className="promo-widget-control">
          <button
            type="button"
            className="promo-widget-float"
            aria-expanded={isOpen}
            aria-haspopup="dialog"
            aria-controls="promo-widget-modal"
            onClick={() => setIsOpen(true)}
          >
            GET 10% OFF
          </button>
          <button
            type="button"
            className="promo-widget-hide"
            aria-label="Hide discount button"
            onClick={() => {
              setIsOpen(false);
              setHidden(true);
            }}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
      )}

      {hidden && (
        <button
          type="button"
          className="promo-widget-show"
          aria-label="Show discount button"
          onClick={() => setHidden(false)}
        >
          10% Off
        </button>
      )}

      {isOpen && (
        <div
          className="promo-widget-backdrop"
          data-open="true"
        >
          <button type="button" className="promo-widget-dismiss-backdrop" aria-label="Close discount modal" onClick={() => setIsOpen(false)} />
          <div
            id="promo-widget-modal"
            className="promo-widget-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="promo-widget-heading"
          >
            <button
              type="button"
              className="promo-widget-close"
              aria-label="Close discount modal"
              onClick={() => setIsOpen(false)}
            >
              <span aria-hidden="true">×</span>
            </button>

            {!signup.data?.ok ? (
              <signup.Form className="promo-widget-form" method="post" action="/newsletter">
                <h2 id="promo-widget-heading" className="promo-widget-heading">
                  Unlock 10% Off Your First Order
                </h2>
                <p className="promo-widget-description">
                  Join our list and receive a welcome discount.
                </p>
                <div className="promo-widget-field">
                  <label htmlFor="promo-email" className="sr-only">Email address</label>
                  <input
                    id="promo-email"
                    name="email"
                    type="email"
                    className="promo-widget-input"
                    placeholder="you@example.com"
                    required
                    autoComplete="email"
                  />
                </div>
                <label className="newsletter-consent">
                  <input type="checkbox" name="consent" required />
                  I agree to receive marketing emails. I can unsubscribe at any time.
                </label>
                <button type="submit" className="promo-widget-submit" disabled={signup.state !== 'idle'}>
                  {signup.state === 'submitting' ? 'Submitting…' : 'Claim Discount'}
                </button>
                {signup.data?.message && <p role="alert">{signup.data.message}</p>}
              </signup.Form>
            ) : (
              <div className="promo-widget-success">
                <svg
                  className="promo-widget-success-icon"
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <h3 className="promo-widget-success-heading">Check your inbox!</h3>
                <p className="promo-widget-success-text">Your 10% off code is on its way.</p>
                <button type="button" className="promo-widget-dismiss" onClick={() => setIsOpen(false)}>
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
