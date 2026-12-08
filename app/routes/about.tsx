import type {Route} from './+types/about';
import {Link} from 'react-router';
import {breadcrumbJsonLd, getOrigin, seoMeta} from '~/lib/seo';

export const meta: Route.MetaFunction = ({matches}) =>
  seoMeta({
    matches,
    title: 'About Us | Three Generations of Fine Jewelry',
    description:
      'Meet Jewels by Tulz: a third-generation jeweler offering personal service, natural and lab-grown diamonds, gemstones, custom designs and Jewels by Tulz Too.',
    path: '/about',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        name: 'About Jewels by Tulz',
        url: `${getOrigin(matches)}/about`,
        about: {'@id': `${getOrigin(matches)}/#organization`},
      },
      breadcrumbJsonLd(getOrigin(matches), [{name: 'About', path: '/about'}]),
    ],
  });

export default function About() {
  return (
    <article className="about-page">
      <header className="about-hero" aria-labelledby="about-hero-heading">
        <div className="about-hero-copy">
          <h1 id="about-hero-heading">
            <span>A Legacy of Fine Jewelry:</span>
            <span>Three Generations of Excellence</span>
          </h1>
          <p className="about-lead">
            Jewelry is more than my profession — it is my heritage, my passion, and a legacy I am proud to carry forward. As a third-generation jeweler, my journey began at just ten years old, working alongside my parents in their jewelry stores. My father, following in his own father&apos;s footsteps, built a business founded on integrity, exceptional craftsmanship, quality, and genuine relationships. Those values remain at the heart of everything I do today.
          </p>
          <Link className="about-action" to="/collections/all">
            Browse the collection
          </Link>
        </div>
      </header>

      <section className="about-section about-section--image-first" aria-labelledby="about-service-heading">
        <div className="about-section-image">
          <div className="about-image-wrap">
            <img
              className="about-image"
              src="/jewelry-campaign.jpg"
              alt="A pair of gold and diamond earrings"
              loading="lazy"
            />
          </div>
        </div>
        <div className="about-section-copy">
          <h2 id="about-service-heading">Personalized service</h2>
          <p>
            Through Jewels by Tulz, I offer a personalized luxury jewelry experience, working closely with each client to understand their vision, style, and budget. From natural and lab-grown diamonds to exquisite gemstones and one-of-a-kind custom creations, my commitment is to deliver exceptional quality at the best possible value.
          </p>
        </div>
      </section>

      <section className="about-section" aria-labelledby="about-relationships-heading">
        <div className="about-section-copy">
          <h2 id="about-relationships-heading">Relationships</h2>
          <p>
            What I cherish most about my business is the relationships I build. My clients often become more than customers — they become like family. After losing my father, continuing his legacy became even more meaningful to me. Every piece I create, every client I serve, and every milestone I help celebrate is a reflection of the passion and knowledge passed down through generations.
          </p>
        </div>
        <div className="about-section-image">
          <div className="about-image-wrap">
            <img
              className="about-image"
              src="/featured-fine-jewelry.jpg"
              alt="A woman wearing a gold bracelet"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      <section className="about-section about-section--image-first" aria-labelledby="about-tulz-too-heading">
        <div className="about-section-image">
          <div className="about-image-wrap">
            <img
              className="about-image"
              src="/featured-fine-inspired.jpg"
              alt="A delicate gold necklace"
              loading="lazy"
            />
          </div>
        </div>
        <div className="about-section-copy">
          <h2 id="about-tulz-too-heading">Jewels by Tulz Too</h2>
          <p>
            With the belief that everyone deserves to shine, I also introduced Jewels by Tulz Too — the next best thing to fine jewelry. Featuring advanced thick gold-layering technology, our collection is designed to closely resemble fine jewelry, offering exceptional brilliance, water resistance, tarnish resistance, and long-lasting shine. Luxury you can wear with confidence, without the fine jewelry price.
          </p>
        </div>
      </section>

      <section className="about-section" aria-labelledby="about-luxury-heading">
        <div className="about-section-copy">
          <h2 id="about-luxury-heading">Luxury is personal</h2>
          <p>
            At Jewels by Tulz, luxury is personal. Whether you are celebrating a milestone, creating a family heirloom, or simply treating yourself to something extraordinary, I am here to make your experience as special as the jewelry itself.
          </p>
        </div>
        <div className="about-section-image">
          <div className="about-image-wrap">
            <img
              className="about-image"
              src="/category-earrings.jpg"
              alt="A pair of gold and diamond earrings"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      <div className="about-closeout">
        <p className="about-signoff">
          Three generations of expertise. A lifetime of passion. Your personal luxury jeweler.
        </p>
        <Link className="about-action" to="/collections/all">
          Browse the collection
        </Link>
      </div>
    </article>
  );
}
