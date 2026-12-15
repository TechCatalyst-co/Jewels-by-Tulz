import {Link} from 'react-router';
import welcomeImage from '~/assets/welcome-image.webp';
import welcomeImageMobile from '~/assets/welcome-image-mobile.jpg';

export function Hero() {
  return (
    <>
      <section className="hero" aria-labelledby="home-hero-heading">
        <Link
          className="hero-image-link"
          to="/collections/all"
          aria-label="Explore all jewelry collections"
        >
          {/* Each viewport downloads only its own crop, at high priority (LCP image). */}
          <picture>
            <source media="(max-width: 700px)" srcSet={welcomeImageMobile} width={1036} height={1518} />
            <img
              className="hero-image"
              src={welcomeImage}
              alt="A warm welcome inside the Jewels by Tulz showroom"
              width={1870}
              height={841}
              loading="eager"
              // React 18 only passes the lowercase attribute through to the HTML.
              {...{fetchpriority: 'high'}}
              decoding="async"
            />
          </picture>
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

          <p className="hero-intro">
            <span className="hero-intro-lead">…and now introducing</span>
            <span className="hero-intro-name">Jewels by Tulz Too</span>
            <span className="hero-intro-tagline">The next best thing to fine jewelry.</span>
          </p>

          <div className="hero-store-buttons">
            <Link className="hero-store-button hero-store-button--primary" to="/collections/fine-jewelry">
              <span className="hero-store-name">Jewels by Tulz</span>
              <span className="hero-store-action">Shop the collection</span>
              <span className="hero-store-kind">Fine Jewelry</span>
            </Link>
            <Link className="hero-store-button hero-store-button--secondary" to="/collections/gold-layered-plus">
              <span className="hero-store-name">Jewels by Tulz Too</span>
              <span className="hero-store-action">Shop the collection</span>
              <span className="hero-store-kind">Fine-Inspired Jewelry</span>
            </Link>
          </div>
        </div>
        {/* Raw, so React does not escape ">" (browsers don't unescape <style>). */}
        <style dangerouslySetInnerHTML={{__html: HERO_CSS}} />
      </section>
    </>
  );
}

/** Static hero styles (no runtime values). */
const HERO_CSS = `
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
            /* Keep Tulz (left third of the photo) in frame when narrower
               screens crop the sides. */
            object-position: 18% 50%;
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
          .hero-intro {
            color: #fff;
            margin: 4px 0 0;
            text-align: center;
          }
          .hero-intro > span { display: block; }
          .hero-intro-lead {
            color: #f4d7aa;
            font: italic 400 20px/1.3 var(--font-sans, Georgia, serif);
          }
          .hero-intro-name {
            font: 500 26px/1.15 var(--font-display, Georgia, serif);
            letter-spacing: .08em;
            margin-top: 4px;
            text-transform: uppercase;
          }
          .hero-intro-tagline {
            font: italic 400 18px/1.35 var(--font-sans, Georgia, serif);
            margin-top: 6px;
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
          .hero-store-buttons {
            display: grid;
            gap: 14px;
            grid-template-columns: 1fr 1fr;
            margin-top: 6px;
          }
          .hero-store-button {
            align-items: center;
            border: 1px solid #f4d7aa;
            display: flex;
            flex-direction: column;
            gap: 6px;
            justify-content: center;
            min-height: 64px;
            padding: 10px 14px;
            text-align: center;
            text-decoration: none;
            transition: background-color .2s ease, color .2s ease, border-color .2s ease;
          }
          .hero-store-button--primary { background: #f4d7aa; color: #211914; }
          .hero-store-button--secondary { background: rgba(27, 18, 14, .35); color: #fff; }
          .hero-store-button:hover { background: #fff; border-color: #fff; color: #211914; }
          .hero-store-name {
            font: 500 11px/1.1 var(--font-display, Georgia, serif);
            letter-spacing: .14em;
            text-transform: uppercase;
          }
          .hero-store-button--primary .hero-store-name {
            font-size: 13px;
            font-weight: 700;
          }
          .hero-store-action {
            font: 600 14px/1 var(--font-sans, Georgia, serif);
            letter-spacing: .06em;
            text-transform: uppercase;
          }
          /* Third line: what each store sells, set off by a short hairline. */
          .hero-store-kind {
            align-items: center;
            display: flex;
            flex-direction: column;
            font: italic 400 15px/1.2 var(--font-display, Georgia, serif);
            gap: 6px;
            letter-spacing: .02em;
          }
          .hero-store-kind::before {
            background: currentColor;
            content: "";
            height: 1px;
            width: 28px;
          }
          /* Ring sits outside the buttons, on the dark shade (15:1). Inside the
             yellow button a white ring was only 1.4:1. */
          .hero-store-button:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
          .hero-image-link:focus-visible { outline: 3px solid #fff; outline-offset: -5px; }
          @media (max-width: 700px) {
            .hero { min-height: max(680px, 145vw); }
            .hero-image { object-position: center center; }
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
              background: linear-gradient(0deg, rgba(27, 18, 14, .85) 0%, rgba(27, 18, 14, .76) 20%, rgba(27, 18, 14, .58) 40%, rgba(27, 18, 14, .26) 58%, transparent 76%);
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
            .hero-intro { text-shadow: 0 2px 7px rgba(27, 18, 14, .72); }
            .hero-intro-lead { font-size: 15px; }
            .hero-intro-name { font-size: 19px; }
            .hero-intro-tagline { font-size: 14px; }
            .hero-store-buttons { gap: 10px; margin-top: 4px; }
            .hero-store-button { min-height: 56px; padding: 8px; }
            .hero-store-name { font-size: 9px; letter-spacing: .1em; }
            .hero-store-button--primary .hero-store-name { font-size: 11px; letter-spacing: .08em; }
            .hero-store-action { font-size: 12px; }
            .hero-store-kind { font-size: 13px; gap: 4px; }
          }
          @media (min-width: 520px) and (max-width: 700px) {
            .hero { min-height: 100svh; }
            .hero-content { min-height: 100svh; padding-bottom: 11svh; }
            .hero-image-link { background-position: center 42%; }
          }
          @media (prefers-reduced-motion: reduce) {
            .hero-store-button { transition: none; }
          }
        `;
