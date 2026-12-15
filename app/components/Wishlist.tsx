import {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type {ReactNode} from 'react';

export interface WishlistProduct {
  id: string;
  handle: string;
  title: string;
  imageUrl?: string;
  imageAlt?: string | null;
  imageWidth?: number | null;
  imageHeight?: number | null;
}

interface WishlistContextValue {
  items: WishlistProduct[];
  ready: boolean;
  toggle: (product: WishlistProduct) => void;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);
const WISHLIST_KEY = 'wishlist:v1';

export function WishlistProvider({children}: {children: ReactNode}) {
  const [items, setItems] = useState<WishlistProduct[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let saved: WishlistProduct[] = [];
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]');
      if (Array.isArray(parsed)) saved = parsed.filter(isWishlistProduct);
    } catch {
      // Start with an empty wishlist when storage is unavailable or invalid.
    }
    // A transition lets React finish hydrating streamed Suspense sections
    // (collection filters, category tiles) before the saved wishlist
    // re-renders the header and product cards inside them. An urgent update
    // here would make those sections drop their server HTML.
    startTransition(() => {
      setItems(saved);
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(items));
    } catch {
      // Keep the wishlist usable in memory if storage is unavailable.
    }
  }, [items, ready]);

  const toggle = useCallback((product: WishlistProduct) => {
    setItems((current) =>
      current.some((item) => item.id === product.id)
        ? current.filter((item) => item.id !== product.id)
        : [
            ...current,
            {
              id: product.id,
              handle: product.handle,
              title: product.title,
              imageUrl: product.imageUrl,
              imageAlt: product.imageAlt,
              imageWidth: product.imageWidth,
              imageHeight: product.imageHeight,
            },
          ],
    );
  }, []);

  const value = useMemo(() => ({items, ready, toggle}), [items, ready, toggle]);

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

function isWishlistProduct(value: unknown): value is WishlistProduct {
  if (!value || typeof value !== 'object') return false;
  const product = value as Record<string, unknown>;
  return (
    typeof product.id === 'string' &&
    typeof product.handle === 'string' &&
    typeof product.title === 'string' &&
    (product.imageUrl === undefined || typeof product.imageUrl === 'string') &&
    (product.imageAlt === undefined || product.imageAlt === null || typeof product.imageAlt === 'string') &&
    (product.imageWidth === undefined || product.imageWidth === null || typeof product.imageWidth === 'number') &&
    (product.imageHeight === undefined || product.imageHeight === null || typeof product.imageHeight === 'number')
  );
}

export function useWishlist() {
  const value = useContext(WishlistContext);
  if (!value) throw new Error('Wrap your app in WishlistProvider');
  return value;
}

export function WishlistButton({product}: {product: WishlistProduct}) {
  const {items, ready, toggle} = useWishlist();
  const saved = items.some((item) => item.id === product.id);

  return (
    <button
      type="button"
      className="wishlist-button"
      disabled={!ready}
      aria-pressed={saved}
      aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
      onClick={() => toggle(product)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="wishlist-heart">
        <path d="M20.3 8.8c0 4.1-8.3 10-8.3 10s-8.3-5.9-8.3-10a4.6 4.6 0 0 1 8.3-2.7 4.6 4.6 0 0 1 8.3 2.7Z" />
      </svg>
    </button>
  );
}
