import {useEffect} from 'react';
import {useFetcher} from 'react-router';

export function FreeGiftModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const signup = useFetcher<{ok: boolean; message: string}>();

  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="free-gift-modal-backdrop"
      data-open="true"
    >
      <button type="button" className="free-gift-modal-dismiss-backdrop" aria-label="Close signup modal" onClick={onClose} />
      <div
        className="free-gift-modal-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="free-gift-modal-heading"
      >
        <button
          type="button"
          className="free-gift-modal-close"
          aria-label="Close signup modal"
          onClick={onClose}
        >
          <span aria-hidden="true">×</span>
        </button>
        {!signup.data?.ok ? (
          <signup.Form className="free-gift-modal-form" method="post" action="/newsletter">
            <h2 id="free-gift-modal-heading" className="free-gift-modal-heading">
              Claim Your Free Surprise Gift
            </h2>
            <p className="free-gift-modal-description">
              Join our email list and receive a free surprise gift with any purchase.
            </p>
            <div className="free-gift-modal-field">
              <label htmlFor="free-gift-email" className="sr-only">Email address</label>
              <input
                id="free-gift-email"
                name="email"
                type="email"
                className="free-gift-modal-input"
                placeholder="you@example.com"
                required
                autoComplete="email"
              />
            </div>
            <label className="newsletter-consent">
              <input type="checkbox" name="consent" required />
              I agree to receive marketing emails. I can unsubscribe at any time.
            </label>
            <button type="submit" className="free-gift-modal-submit" disabled={signup.state !== 'idle'}>
              {signup.state === 'submitting' ? 'Submitting…' : 'Claim Free Gift'}
            </button>
            {signup.data?.message && <p role="alert">{signup.data.message}</p>}
          </signup.Form>
        ) : (
          <div className="free-gift-modal-success">
            <h3 className="free-gift-modal-success-heading">Check your inbox!</h3>
            <p className="free-gift-modal-success-text">Your free surprise gift is on its way.</p>
            <button type="button" className="free-gift-modal-dismiss" onClick={onClose}>
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
