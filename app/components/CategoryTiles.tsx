import {Link} from 'react-router';
import {Image} from '@shopify/hydrogen';
import {useId} from 'react';

export type CategoryTile = {
  label: string;
  to: string;
  image: {
    url: string;
    altText?: string | null;
    width?: number | null;
    height?: number | null;
  } | null;
};

export type CategoryTileGroup = {
  heading?: string;
  /** "View all" target for the group. */
  to?: string;
  tiles: CategoryTile[];
};

/**
 * Photo tiles for a line's categories (Fine Jewelry, Sterling Silver,
 * Jewels by Tulz Too ...), shown above the product grid. The groups and
 * links come from the site menu (categoryGroupsFor in lib/catalog/menu).
 */
export function CategoryTiles({groups}: {groups: CategoryTileGroup[]}) {
  const id = useId();
  if (!groups.length) return null;
  const single = groups.length === 1 && !groups[0].heading;

  return (
    <section
      className="category-tiles"
      aria-labelledby={single ? `${id}-heading` : undefined}
      aria-label={single ? undefined : 'Shop by category'}
    >
      {single && (
        <h2 className="sr-only" id={`${id}-heading`}>
          Shop by category
        </h2>
      )}
      {groups.map((group, index) => (
        <div className="category-tiles-group" key={group.heading ?? index}>
          {group.heading && (
            <div className="category-tiles-heading">
              <h2>{group.heading}</h2>
              {group.to && (
                <Link className="category-tiles-view-all" prefetch="intent" to={group.to}>
                  View all<span className="sr-only"> {group.heading}</span>
                </Link>
              )}
            </div>
          )}
          <ul className="category-tiles-list">
            {group.tiles.map((tile) => (
              <li className="category-tile" key={tile.to}>
                <Link className="category-tile-link" prefetch="intent" to={tile.to}>
                  <span className="category-tile-image-wrap">
                    {tile.image && (
                      <Image
                        className="category-tile-image"
                        data={tile.image}
                        // The link text names the category; the photo is decorative.
                        alt=""
                        aspectRatio="1/1"
                        crop="center"
                        loading="lazy"
                        sizes="(min-width: 1200px) 180px, (min-width: 700px) 20vw, 40vw"
                      />
                    )}
                  </span>
                  <span className="category-tile-label">{tile.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

/** Same footprint as one row of tiles, so products don't jump when they load. */
export function CategoryTilesLoading() {
  return (
    <div className="category-tiles category-tiles--loading" aria-hidden="true">
      <ul className="category-tiles-list">
        {Array.from({length: 6}, (_, index) => (
          <li className="category-tile" key={index}>
            <span className="category-tile-image-wrap" />
            <span className="category-tile-label">&nbsp;</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
