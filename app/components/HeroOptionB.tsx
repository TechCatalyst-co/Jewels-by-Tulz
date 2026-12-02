import {Link} from 'react-router';
import welcomeImage from '~/assets/jewels-by-tulz-welcome-image.png';

export function HeroOptionB({collectionUrl}: {collectionUrl: string}) {
  return (
    <section className="hero-option-b" aria-labelledby="home-hero-heading">
      <Link
        className="hero-option-b-image-link"
        to="/collections/all"
        aria-label="Explore all jewelry collections"
      >
        <img
          className="hero-option-b-image"
          src={welcomeImage}
          alt="A warm welcome inside the Jewels by Tulz showroom"
          loading="eager"
        />
      </Link>
      <div className="hero-option-b-shade" aria-hidden="true" />
      <div className="hero-option-b-content">
        <div className="hero-option-b-copy-panel">
          <p className="hero-option-b-eyebrow">JEWELRY BY TULZ · MORE THAN JEWELRY</p>
          <h1 id="home-hero-heading">
            <span>Prettier Things.</span>
            <span>Happier People.</span>
          </h1>
          <p className="hero-option-b-description">
            Come on in... Take a click around. <br />
            If you have any questions, I'm here to answer them all.
          </p>
          <Link className="hero-option-b-cta" to={collectionUrl}>
            Discover the collection
          </Link>
        </div>
      </div>
      <style>{`
        .hero-option-b {
          background: transparent;
          box-sizing: border-box;
          display: block;
          isolation: isolate;
          margin: 0;
          max-width: none;
          min-height: clamp(620px, 78vh, 820px);
          overflow: hidden;
          padding: 0;
          position: relative;
          width: 100%;
        }
        .hero-option-b-image-link,
        .hero-option-b-image,
        .hero-option-b-shade {
          height: 100%;
          inset: 0;
          position: absolute;
          width: 100%;
        }
        .hero-option-b-image-link { z-index: -2; }
        .hero-option-b-image {
          display: block;
          object-fit: cover;
          object-position: 38% 18%;
        }
        .hero-option-b-shade {
          background:
            linear-gradient(90deg, rgba(31, 21, 15, 0) 28%, rgba(31, 21, 15, .28) 58%, rgba(31, 21, 15, .68) 100%),
            linear-gradient(0deg, rgba(31, 21, 15, .42), transparent 62%);
          z-index: -1;
        }
        .hero-option-b-content {
          align-items: center;
          box-sizing: border-box;
          display: flex;
          justify-content: flex-end;
          margin: 0 auto;
          max-width: 1600px;
          min-height: inherit;
          padding: 48px clamp(48px, 9vw, 132px) 48px clamp(32px, 6vw, 88px);
        }
        .hero-option-b-copy-panel {
          background: transparent;
          border: 0;
          box-sizing: border-box;
          max-width: 560px;
          padding: clamp(24px, 3vw, 44px) 0 clamp(24px, 3vw, 44px) clamp(20px, 3vw, 44px);
          width: min(46%, 560px);
        }
        .hero-option-b-eyebrow {
          color: #f4d7aa;
          font: 600 13px/1.4 var(--font-sans, sans-serif);
          letter-spacing: .08em;
          margin: 0 0 22px;
        }
        .hero-option-b h1 {
          color: #fff;
          font: 500 clamp(38px, 4.3vw, 62px)/1.02 var(--font-display, Georgia, serif);
          letter-spacing: -.035em;
          margin: 0 0 24px;
        }
        .hero-option-b h1 span { display: block; white-space: nowrap; }
        .hero-option-b-description {
          color: #fff;
          font: 400 17px/1.6 var(--font-sans, sans-serif);
          margin: 0 0 28px;
        }
        .hero-option-b-cta {
          align-items: center;
          background: #f4d7aa;
          color: #211914;
          display: flex;
          font: 600 15px/1 var(--font-sans, sans-serif);
          justify-content: center;
          min-height: 54px;
          padding: 0 24px;
          text-decoration: none;
          transition: background-color .2s ease;
          width: 100%;
        }
        .hero-option-b-cta:hover { background: #fff; }
        .hero-option-b-cta:focus-visible,
        .hero-option-b-image-link:focus-visible { outline: 3px solid #b47b3e; outline-offset: -5px; }
        @media (min-width: 1301px) {
          .hero-option-b {
            margin-inline: auto;
            width: min(calc(100% - 64px), 1600px);
          }
        }
        @media (max-width: 700px) {
          .hero-option-b { min-height: 0; overflow: visible; padding-bottom: 28px; }
          .hero-option-b-image-link,
          .hero-option-b-image,
          .hero-option-b-shade { height: min(112vw, 620px); }
          .hero-option-b-image { object-position: 32% 14%; }
          .hero-option-b-shade {
            background: linear-gradient(0deg, rgba(31, 21, 15, .9) 0%, rgba(31, 21, 15, .55) 40%, rgba(31, 21, 15, .08) 78%, transparent 100%);
          }
          .hero-option-b-content {
            display: block;
            min-height: 0;
            padding: min(112vw, 620px) 16px 0;
          }
          .hero-option-b-copy-panel {
            margin: -44px auto 0;
            max-width: 560px;
            padding: 28px 24px 30px;
            position: relative;
            width: 100%;
          }
          .hero-option-b { background: transparent; }
          .hero-option-b-eyebrow { margin-bottom: 18px; }
          .hero-option-b h1 { font-size: clamp(30px, 8.5vw, 46px); margin-bottom: 18px; }
          .hero-option-b-description { margin-bottom: 24px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .hero-option-b-cta { transition: none; }
        }
      `}</style>
    </section>
  );
}
