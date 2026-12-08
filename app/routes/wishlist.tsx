import {Link} from 'react-router';
import {Image} from '@shopify/hydrogen';
import {useWishlist, WishlistButton} from '~/components/Wishlist';
import {seoMeta} from '~/lib/seo';
import type {Route} from './+types/wishlist';

export const meta: Route.MetaFunction = ({matches}) =>
  seoMeta({matches, title: 'Your wishlist', noindex: true});

export default function WishlistPage() {
  const {items, ready} = useWishlist();

  if (!ready) return <main className="wishlist-page"><p>Loading wishlist…</p></main>;

  return (
    <section className="wishlist-page">
      <h1>Your wishlist</h1>
      {items.length === 0 ? (
        <p>Your wishlist is empty.</p>
      ) : (
        <ul className="wishlist-grid">
          {items.map((product) => (
            <li key={product.id}>
              <Link to={`/products/${encodeURIComponent(product.handle)}`}>
                {product.imageUrl && (
                  <Image
                    data={{
                      url: product.imageUrl,
                      altText: product.imageAlt ?? product.title,
                      width: product.imageWidth ?? 600,
                      height: product.imageHeight ?? 600,
                    }}
                    alt={product.imageAlt ?? product.title}
                    aspectRatio="1/1"
                    sizes="(min-width: 45em) 300px, 100vw"
                  />
                )}
                <h2>{product.title}</h2>
              </Link>
              <WishlistButton product={product} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
