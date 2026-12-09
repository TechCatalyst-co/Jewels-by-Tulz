import {Link} from 'react-router';
import welcomeImage from '~/assets/jewels-by-tulz-welcome-image.png';
import welcomeImageMobile from '~/assets/welcome-image-mobile.png';

export function Hero({collectionUrl}: {collectionUrl: string}) {
  return (
    <section className="home-hero" aria-labelledby="home-hero-heading">
      <div className="home-hero-copy">
        <p className="eyebrow">JEWELRY BY TULZ · MORE THAN JEWELRY</p>
        <h1 id="home-hero-heading">Prettier Things. Happier People.</h1>
        <p className="home-hero-description">
          Come on in... Take a click around. <br></br>If you have any questions, I'm here to answer them all.
        </p>
        <Link className="button-primary" to={collectionUrl}>
          Discover the collection
        </Link>
      </div>
      <div
        className="home-hero-image-wrap"
        style={{backgroundImage: `url(${welcomeImageMobile})`}}
      >
        <Link className="home-hero-slide-link" to="/collections/all" aria-label="Explore all jewelry collections">
          <img className="home-hero-image" src={welcomeImage} alt="Jewels by Tulz collection" loading="eager" />
        </Link>
      </div>
    </section>
  );
}
