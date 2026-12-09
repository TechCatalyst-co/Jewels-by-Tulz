import {Link} from 'react-router';
import welcomeImage from '~/assets/welcome-image.png';
import welcomeImageMobile from '~/assets/welcome-image-mobile.png';

export function Hero({collectionUrl}: {collectionUrl: string}) {
  return (
    <>
      <section className="hero" aria-labelledby="home-hero-heading">
        <Link
          className="hero-image-link"
          to="/collections/all"
          aria-label="Explore all jewelry collections"
          style={{backgroundImage: `url(${welcomeImageMobile})`}}
        >
          <img
            className="hero-image"
            src={welcomeImage}
            alt="A warm welcome inside the Jewels by Tulz showroom"
            loading="eager"
          />
        </Link>
        <div className="hero-shade" aria-hidden="true" />
        <div className="hero-wall-sign" aria-hidden="true">
          <span className="hero-wall-name">JEWELS BY</span>
          <span className="hero-wall-script">Tulz <span>♡</span></span>
          <span className="hero-wall-details">FINE JEWELRY&nbsp; · &nbsp;CUSTOM&nbsp; · &nbsp;PRIVATE</span>
        </div>
        <div className="hero-content">
          
          <h1 id="home-hero-heading">
            <span>Welcome To</span>
            <span>My World</span>
          </h1>
          <p className="hero-description">
            Come on in... Something fabulous awaits!
            Your one-stop destination for exquisite diamonds, luxurious fine jewelry, custom creations, and more — with something for every style, occasion, and budget.
            Don't forget to check out our new Jewels by Tulz Too collection — the next best thing to fine jewelry.
          </p>
          <p className="hero-mobile-description" aria-hidden="true">
            Fine jewelry, custom creations,<br />&amp; pieces as unique as you.
          </p>
          <p className="hero-eyebrow">Because everyone deserves a little luxury.</p>
          <Link className="hero-cta" to={collectionUrl}>
            DISCOVER THE COLLECTION
          </Link>
        </div>
        <style>{`
          .hero {
            color: #fff;
            display: block;
            isolation: isolate;
            margin: 0;
            max-width: none;
            min-height: clamp(560px, 76vh, 790px);
            overflow: hidden;
            padding: 0;
            position: relative;
            background: #30231c;
            width: 100%;
          }
          .hero-image-link,
          .hero-image,
          .hero-shade {
            inset: 0;
            position: absolute;
            width: 100%;
            height: 100%;
          }
          .hero-image-link { z-index: -2; }
          .hero-wall-sign { display: none; }
          .hero-image {
            display: block;
            object-fit: cover;
            object-position: center;
          }
          .hero-shade {
            z-index: -1;
            background: linear-gradient(90deg, rgba(27, 18, 14, .02) 18%, rgba(27, 18, 14, .25) 40%, rgba(27, 18, 14, .76) 63%, rgba(27, 18, 14, .9) 100%);
          }
          .hero-content {
            box-sizing: border-box;
            margin: 0 max(0px, calc((100vw - 1400px) / 2)) 0 auto;
            width: min(620px, 50vw);
            min-height: inherit;
            padding: clamp(48px, 9vw, 128px) clamp(32px, 6vw, 88px) 64px 32px;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: flex-start;
            gap: 22px;
          }
          .hero-content > * { box-sizing: border-box; max-width: 100%; width: 100%; }
          .hero-eyebrow {
            color: #f4d7aa;
            font: 600 13px/1.4 var(--font-sans, sans-serif);
            letter-spacing: .1em;
            margin: 0;
            text-align: center;
          }
          .hero h1 {
            color: #fff;
            font: 500 clamp(42px, 5.5vw, 76px)/.98 var(--font-display, Georgia, serif);
            letter-spacing: -.035em;
            margin: 0;
            width: 100%;
            text-align: center;
          }
          .hero h1 span {
            display: block;
            white-space: nowrap;
            width: 100%;
            transform: scaleX(.86);
            transform-origin: center center;
          }
          .hero .hero-description {
            color: #fff;
            font: 400 14px/1.6 var(--font-display, Georgia, serif);
            margin: 0;
            text-align: center;
          }
          .hero-cta {
            align-items: center;
            background: #f4d7aa;
            color: #211914;
            display: inline-flex;
            font: 600 15px/1 var(--font-sans, sans-serif);
            justify-content: center;
            min-height: 54px;
            padding: 0 28px;
            text-decoration: none;
            transition: background-color .2s ease;
          }
          .hero-cta:hover { background: #fff; }
          .hero-cta:focus-visible,
          .hero-image-link:focus-visible { outline: 3px solid #fff; outline-offset: -5px; }
          @media (max-width: 700px) {
            .hero { min-height: max(680px, 145vw); }
            .hero-image { display: none; object-position: 20% 50%; }
            .hero-image-link { background-position: center center; background-repeat: no-repeat; background-size: cover; }
            .hero-wall-sign {
              align-items: center;
              color: #241714;
              display: flex;
              flex-direction: column;
              left: 18%;
              pointer-events: none;
              position: absolute;
              right: 13%;
              text-align: center;
              top: 19%;
              z-index: 0;
            }
            .hero-wall-name {
              font: 500 clamp(12px, 2.4vw, 13px)/1 var(--font-display, Georgia, serif);
              letter-spacing: .34em;
              padding-left: .34em;
            }
            .hero-wall-script {
              font: italic 500 clamp(34px, 9vw, 50px)/.95 var(--font-display, Georgia, serif);
              letter-spacing: -.06em;
              margin-top: 4px;
              white-space: nowrap;
            }
            .hero-wall-script span {
              display: inline-block;
              font: 400 .62em/1 var(--font-display, Georgia, serif);
              margin-left: .02em;
              transform: translateY(-.18em) rotate(10deg);
            }
            .hero-wall-details {
              font: 600 clamp(5px, 1.3vw, 8px)/1.2 var(--font-display, Georgia, serif);
              letter-spacing: .2em;
              margin-top: 7px;
              white-space: nowrap;
            }
            .hero-shade {
              background: linear-gradient(0deg, rgba(27, 18, 14, .82) 0%, rgba(27, 18, 14, .7) 20%, rgba(27, 18, 14, .48) 40%, rgba(27, 18, 14, .2) 58%, transparent 76%);
            }
            .hero-content {
              justify-content: flex-end;
              width: 100%;
              margin: 0;
              max-width: none;
              min-height: max(680px, 145vw);
              padding: 0 24px clamp(58px, 12vw, 88px);
              gap: 9px;
            }
            .hero-content > * { max-width: 100%; }
            .hero h1 {
              color: #fff;
              font: 500 clamp(25px, 7.5vw, 36px)/1.02 var(--font-display, Georgia, serif);
              letter-spacing: .08em;
              text-transform: uppercase;
              text-shadow: 0 2px 7px rgba(27, 18, 14, .72);
            }
            .hero h1 span { transform: none; }
            .hero-description { display: none; }
            .hero-mobile-description {
              color: #fff;
              display: block;
              font: 400 clamp(13px, 3.7vw, 16px)/1.35 var(--font-display, Georgia, serif);
              letter-spacing: .035em;
              margin: 0;
              text-align: center;
              text-shadow: 0 2px 7px rgba(27, 18, 14, .72);
            }
            .hero-eyebrow { display: none; }
            .hero-cta {
              align-self: center;
              background: #f4d7aa;
              color: #211914;
              width: auto;
              margin-top: 4px;
            }
          }
          @media (min-width: 520px) and (max-width: 700px) {
            .hero { min-height: 100svh; }
            .hero-content { min-height: 100svh; padding-bottom: 11svh; }
            .hero-image-link { background-position: center 42%; }
          }
          @media (prefers-reduced-motion: reduce) {
            .hero-cta { transition: none; }
          }
        `}</style>
      </section>
    </>
  );
}
