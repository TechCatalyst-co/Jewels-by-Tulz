import {Link} from 'react-router';
import {Image, Money} from '@shopify/hydrogen';
import type {
  ProductItemFragment,
  RecommendedProductFragment,
} from 'storefrontapi.generated';
import {useVariantUrl} from '~/lib/variants';
import {WishlistButton} from '~/components/Wishlist';
import {ProductLabels} from '~/components/ProductLabels';
import type {ProductLabelFields} from '~/lib/catalog/labels';

export function ProductItem({
  product,
  loading,
}: {
  product: (ProductItemFragment | RecommendedProductFragment) &
    ProductLabelFields;
  loading?: 'eager' | 'lazy';
}) {
  const variantUrl = useVariantUrl(product.handle);
  const image = product.featuredImage;
  return (
    <div className="product-item" key={product.id}>
      <div className="product-item-image-wrap">
        <Link prefetch="intent" to={variantUrl} aria-label={product.title}>
          {image && (
            <Image
              alt={image.altText || product.title}
              aspectRatio="1/1"
              data={image}
              loading={loading}
              sizes="(min-width: 45em) 400px, 100vw"
            />
          )}
        </Link>
        <WishlistButton
          product={{
            id: product.id,
            handle: product.handle,
            title: product.title,
            imageUrl: image?.url,
            imageAlt: image?.altText,
            imageWidth: image?.width,
            imageHeight: image?.height,
          }}
        />
      </div>
      <Link prefetch="intent" to={variantUrl}>
        <h4>{product.title}</h4>
        <small>
          <Money data={product.priceRange.minVariantPrice} />
        </small>
      </Link>
      <ProductLabels product={product} />
    </div>
  );
}
