import {useState} from 'react';
import {Image} from '@shopify/hydrogen';
import type {ProductFragment} from 'storefrontapi.generated';
import {ProductImage} from '~/components/ProductImage';

type GalleryImage = ProductFragment['images']['nodes'][number];

/**
 * Main product image with a thumbnail for every photo. Follows the selected
 * variant's image until the shopper picks a thumbnail; picking a variant with
 * a different image takes over again.
 */
export function ProductGallery({
  images,
  variantImage,
  title,
}: {
  images: GalleryImage[];
  variantImage?: GalleryImage | null;
  title: string;
}) {
  const [picked, setPicked] = useState<{id: string; variantImageId?: string}>();

  // A variant's image is normally one of the product's, but show it regardless.
  const all =
    variantImage && !images.some((image) => image.id === variantImage.id)
      ? [variantImage, ...images]
      : images;

  const variantImageId = variantImage?.id ?? undefined;
  const currentId =
    picked && picked.variantImageId === variantImageId
      ? picked.id
      : variantImageId;
  const current = all.find((image) => image.id === currentId) ?? all[0];

  return (
    <div className="product-gallery">
      <ProductImage
        image={current && {...current, altText: current.altText || title}}
      />
      {all.length > 1 ? (
        <ul className="product-gallery-thumbs" aria-label="Product photos">
          {all.map((image, index) => (
            <li key={image.id}>
              <button
                type="button"
                className="product-gallery-thumb"
                aria-current={image.id === current.id ? 'true' : undefined}
                aria-label={`Show photo ${index + 1} of ${all.length}${
                  image.altText ? `: ${image.altText}` : ''
                }`}
                onClick={() => {
                  if (image.id) setPicked({id: image.id, variantImageId});
                }}
              >
                <Image
                  alt=""
                  aspectRatio="1/1"
                  // Hydrogen falls back to data.altText; the button is already labelled.
                  data={{...image, altText: null}}
                  loading="lazy"
                  sizes="96px"
                />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
