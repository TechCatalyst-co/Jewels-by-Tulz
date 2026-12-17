import {Link} from 'react-router';

const categories = [
  {
    name: 'Necklaces',
    href: '/collections/necklaces',
    image: 'https://cdn.shopify.com/s/files/1/0693/0461/5078/files/242423481080901632.webp?v=1796928341&width=800',
    imageAlt: 'Gold key pendant with a heart-shaped bow and crystal pavé on a fine chain',
  },
  {
    name: 'Earrings',
    href: '/collections/earrings',
    image: 'https://cdn.shopify.com/s/files/1/0693/0461/5078/files/cd338dc84954c5b0ffb43b2ece80dfcc.webp?v=1796928264&width=800',
    imageAlt: 'Gold-plated drop earrings with a line of clear crystals and teardrop pendants',
  },
  {
    name: 'Bracelets',
    href: '/collections/bracelets',
    image: 'https://cdn.shopify.com/s/files/1/0693/0461/5078/files/D26933646_1.jpg?v=1795122294&width=800',
    imageAlt: 'Lab-grown round diamond tennis bracelet in 14K yellow gold',
  },
  {
    name: 'Rings',
    href: '/collections/rings',
    image: 'https://cdn.shopify.com/s/files/1/0693/0461/5078/files/95d927d374b3a8a1d624d3f95ff99257.webp?v=1796928272&width=800',
    imageAlt: 'Wide gold band ring with two rows of green teardrop zirconia stones and clear center stones',
  },
];

export function FeaturedCategories() {
  return (
    <section className="featured-categories" aria-labelledby="featured-categories-heading">
      <div className="featured-categories-inner">
        <div className="featured-categories-heading">
          <h2 id="featured-categories-heading">Shop by category</h2>
        </div>
        <div className="featured-categories-grid">
          {categories.map((category) => (
            <article className="featured-category" key={category.name}>
              <Link
                className="featured-category-link"
                to={category.href}
                prefetch="intent"
                aria-label={`Shop ${category.name}`}
              >
                <div className="featured-category-image-wrap">
                  <img
                    className="featured-category-image"
                    src={category.image}
                    alt={category.imageAlt}
                    loading="lazy"
                  />
                </div>
                <h3>{category.name}</h3>
              </Link>
            </article>
          ))}
        </div>
        <ul className="category-usps" aria-label="Shopping benefits">
          <li className="category-usp">
            <ShippingIcon />
            <span>Free Shipping over $99</span>
          </li>
          <li className="category-usp">
            <ReturnsIcon />
            <span>No hassle returns</span>
          </li>
          <li className="category-usp">
            <SecureCheckoutIcon />
            <span>Secure checkout</span>
          </li>
        </ul>
      </div>
    </section>
  );
}

function ShippingIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z" />
      <circle cx="7.5" cy="18" r="1.8" />
      <circle cx="17.5" cy="18" r="1.8" />
    </svg>
  );
}

function ReturnsIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 10a8 8 0 1 1 .8 6.2M4 4v6h6" />
      <path d="M12 8v4l2.5 1.5" />
    </svg>
  );
}

function SecureCheckoutIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="10" width="16" height="11" rx="1.5" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
    </svg>
  );
}
