import {Link} from 'react-router';
import welcomeImage from '~/assets/welcome-image.png';
import welcomeImageMobile from '~/assets/welcome-image-mobile.png';

export function HeroOptionA({collectionUrl}: {collectionUrl: string}) {
  return (
    <>
      <section className="hero-option-a" aria-labelledby="home-hero-heading">
        <Link
          className="hero-option-a-image-link"
          to="/collections/all"
          aria-label="Explore all jewelry collections"
          style={{backgroundImage: `url(${welcomeImageMobile})`}}
        >
          <img
            className="hero-option-a-image"
            src={welcomeImage}
            alt="A warm welcome inside the Jewels by Tulz showroom"
            loading="eager"
          />
        </Link>
        <div className="hero-option-a-shade" aria-hidden="true" />
        <div className="hero-option-a-wall-sign" aria-hidden="true">
          <span className="hero-option-a-wall-name">JEWELS BY</span>
          <span className="hero-option-a-wall-script">Tulz <span>♡</span></span>
          <span className="hero-option-a-wall-details">FINE JEWELRY&nbsp; · &nbsp;CUSTOM&nbsp; · &nbsp;PRIVATE</span>
        </div>
        <div className="hero-option-a-content">
          
          <h1 id="home-hero-heading">
            <span>Welcome To</span>
            <span>My World</span>
          </h1>
          <p className="hero-option-a-description">
            Come on in... Something fabulous awaits!
            Your one-stop destination for exquisite diamonds, luxurious fine jewelry, custom creations, and more — with something for every style, occasion, and budget.
            Don't forget to check out our new Jewels by Tulz Too collection — the next best thing to fine jewelry.
          </p>
          <p className="hero-option-a-mobile-description" aria-hidden="true">
            Fine jewelry, custom creations,<br />&amp; pieces as unique as you.
          </p>
          <p className="hero-option-a-eyebrow">Because everyone deserves a little luxury.</p>
          <Link className="hero-option-a-cta" to={collectionUrl}>
            DISCOVER THE COLLECTION
          </Link>
        </div>
        <style>{`
          .hero-option-a {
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
          .hero-option-a-image-link,
          .hero-option-a-image,
          .hero-option-a-shade {
            inset: 0;
            position: absolute;
            width: 100%;
            height: 100%;
          }
          .hero-option-a-image-link { z-index: -2; }
          .hero-option-a-wall-sign { display: none; }
          .hero-option-a-image {
            display: block;
            object-fit: cover;
            object-position: center;
          }
          .hero-option-a-shade {
            z-index: -1;
            background: linear-gradient(90deg, rgba(27, 18, 14, .02) 18%, rgba(27, 18, 14, .25) 40%, rgba(27, 18, 14, .76) 63%, rgba(27, 18, 14, .9) 100%);
          }
          .hero-option-a-content {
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
          .hero-option-a-content > * { box-sizing: border-box; max-width: 100%; width: 100%; }
          .hero-option-a-eyebrow {
            color: #f4d7aa;
            font: 600 13px/1.4 var(--font-sans, sans-serif);
            letter-spacing: .1em;
            margin: 0;
            text-align: center;
          }
          .hero-option-a h1 {
            color: #fff;
            font: 500 clamp(42px, 5.5vw, 76px)/.98 var(--font-display, Georgia, serif);
            letter-spacing: -.035em;
            margin: 0;
            width: 100%;
            text-align: center;
          }
          .hero-option-a h1 span {
            display: block;
            white-space: nowrap;
            width: 100%;
            transform: scaleX(.86);
            transform-origin: center center;
          }
          .hero-option-a .hero-option-a-description {
            color: #fff;
            font: 400 14px/1.6 var(--font-display, Georgia, serif);
            margin: 0;
            text-align: center;
          }
          .hero-option-a-cta {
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
          .hero-option-a-cta:hover { background: #fff; }
          .hero-option-a-cta:focus-visible,
          .hero-option-a-image-link:focus-visible { outline: 3px solid #fff; outline-offset: -5px; }
          @media (max-width: 700px) {
            .hero-option-a { min-height: max(680px, 145vw); }
            .hero-option-a-image { display: none; object-position: 20% 50%; }
            .hero-option-a-image-link { background-position: center center; background-repeat: no-repeat; background-size: cover; }
            .hero-option-a-wall-sign {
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
            .hero-option-a-wall-name {
              font: 500 clamp(12px, 2.4vw, 13px)/1 var(--font-display, Georgia, serif);
              letter-spacing: .34em;
              padding-left: .34em;
            }
            .hero-option-a-wall-script {
              font: italic 500 clamp(34px, 9vw, 50px)/.95 var(--font-display, Georgia, serif);
              letter-spacing: -.06em;
              margin-top: 4px;
              white-space: nowrap;
            }
            .hero-option-a-wall-script span {
              display: inline-block;
              font: 400 .62em/1 var(--font-display, Georgia, serif);
              margin-left: .02em;
              transform: translateY(-.18em) rotate(10deg);
            }
            .hero-option-a-wall-details {
              font: 600 clamp(5px, 1.3vw, 8px)/1.2 var(--font-display, Georgia, serif);
              letter-spacing: .2em;
              margin-top: 7px;
              white-space: nowrap;
            }
            .hero-option-a-shade {
              background: linear-gradient(0deg, rgba(27, 18, 14, .82) 0%, rgba(27, 18, 14, .7) 20%, rgba(27, 18, 14, .48) 40%, rgba(27, 18, 14, .2) 58%, transparent 76%);
            }
            .hero-option-a-content {
              justify-content: flex-end;
              width: 100%;
              margin: 0;
              max-width: none;
              min-height: max(680px, 145vw);
              padding: 0 24px clamp(58px, 12vw, 88px);
              gap: 9px;
            }
            .hero-option-a-content > * { max-width: 100%; }
            .hero-option-a h1 {
              color: #fff;
              font: 500 clamp(25px, 7.5vw, 36px)/1.02 var(--font-display, Georgia, serif);
              letter-spacing: .08em;
              text-transform: uppercase;
              text-shadow: 0 2px 7px rgba(27, 18, 14, .72);
            }
            .hero-option-a h1 span { transform: none; }
            .hero-option-a-description { display: none; }
            .hero-option-a-mobile-description {
              color: #fff;
              display: block;
              font: 400 clamp(13px, 3.7vw, 16px)/1.35 var(--font-display, Georgia, serif);
              letter-spacing: .035em;
              margin: 0;
              text-align: center;
              text-shadow: 0 2px 7px rgba(27, 18, 14, .72);
            }
            .hero-option-a-eyebrow { display: none; }
            .hero-option-a-cta {
              align-self: center;
              background: #f4d7aa;
              color: #211914;
              width: auto;
              margin-top: 4px;
            }
          }
          @media (min-width: 520px) and (max-width: 700px) {
            .hero-option-a { min-height: 100svh; }
            .hero-option-a-content { min-height: 100svh; padding-bottom: 11svh; }
            .hero-option-a-image-link { background-position: center 42%; }
          }
          @media (prefers-reduced-motion: reduce) {
            .hero-option-a-cta { transition: none; }
          }
        `}</style>
      </section>
    </>
  );
}
