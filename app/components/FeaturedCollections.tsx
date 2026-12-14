import {Link} from 'react-router';

type FeaturedCollection = {
  name: string;
  href: string;
  image: string;
  imageAlt: string;
  callToAction: string;
  subtitle?: string;
  note?: string;
  tagline?: string[];
};

const collections: FeaturedCollection[] = [
  {
    name: 'Jewels by Tulz',
    href: '/collections/fine-jewelry',
    image: '/featured-fine-jewelry.jpg',
    imageAlt: 'Close-up of a gold bracelet styled on a model',
    callToAction: 'Explore fine jewelry',
  },
  {
    name: 'Jewels by Tulz Too',
    href: '/collections/fine-inspired-jewelry',
    image: '/featured-fine-inspired.jpg',
    imageAlt: 'Close-up of layered delicate gold necklaces',
    callToAction: 'Explore Gold-Layered Plus',
    subtitle: 'Premium Gold-Layered Plus Collection',
    note: '(best alternative to fine jewelry)',
    tagline: ['The Look of Fine Jewelry.', 'Without the Fine\u2011Jewelry Price.'],
  },
];

export function FeaturedCollections() {
  return (
    <section className="featured-collections" aria-labelledby="featured-collections-heading">
      <div className="featured-collections-inner">
        <div className="featured-collections-heading">
          <h2 id="featured-collections-heading">Find your signature</h2>
        </div>
        <div className="featured-collections-grid">
          {collections.map((collection) => (
            <article className="featured-collection" key={collection.name}>
              <Link
                className="featured-collection-image-link"
                to={collection.href}
                aria-label={`${collection.name} — ${collection.callToAction}`}
              >
                <img
                  className="featured-collection-image"
                  src={collection.image}
                  alt={collection.imageAlt}
                  loading="lazy"
                />
              </Link>
              <div className="featured-collection-copy">
                <h3>{collection.name}</h3>
                {collection.subtitle && (
                  <p className="featured-collection-subtitle">
                    {collection.subtitle}
                    {collection.note && (
                      <span className="featured-collection-note">{collection.note}</span>
                    )}
                  </p>
                )}
                {collection.tagline && (
                  <p className="featured-collection-tagline">
                    {collection.tagline.map((line) => (
                      <span key={line}>{line}</span>
                    ))}
                  </p>
                )}
                <Link className="featured-collection-link" to={collection.href}>
                  {collection.callToAction}
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
