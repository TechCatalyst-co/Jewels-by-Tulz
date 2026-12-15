import {Suspense, useEffect, useMemo, useRef, useState} from 'react';
import {Await, NavLink, useAsyncValue} from 'react-router';
import {
  type CartViewPayload,
  useAnalytics,
  useOptimisticCart,
} from '@shopify/hydrogen';
import type {HeaderQuery, CartApiQueryFragment} from 'storefrontapi.generated';
import {useAside} from '~/components/Aside';
import {useWishlist} from '~/components/Wishlist';
import {
  type MenuColumn,
  type MenuItem,
  visibleMenu,
} from '~/lib/catalog/menu';

interface HeaderProps {
  header: HeaderQuery;
  cart: Promise<CartApiQueryFragment | null>;
  isLoggedIn: Promise<boolean>;
  publicStoreDomain: string;
}

type Viewport = 'desktop' | 'mobile';

export function Header({
  header,
  isLoggedIn,
  cart,
  publicStoreDomain,
}: HeaderProps) {
  return (
    <header className="header">
      <HeaderMenuMobileToggle />
      <NavLink className="header-brand" prefetch="intent" to="/" end>
        <strong>Jewels by Tulz</strong>
      </NavLink>
      <HeaderMenu header={header} viewport="desktop" />
      <HeaderCtas cart={cart} isLoggedIn={isLoggedIn} />
    </header>
  );
}

export function HeaderMenu({
  header,
  viewport,
}: {
  header: HeaderProps['header'];
  viewport: Viewport;
}) {
  const nodes = header.menuCollections?.nodes;
  const items = useMemo(
    () =>
      visibleMenu(
        nodes
          ? new Set(
              nodes
                .filter((node) => node.products.nodes.length > 0)
                .map((node) => node.handle),
            )
          : null,
      ),
    [nodes],
  );
  return viewport === 'desktop' ? (
    <DesktopMenu items={items} />
  ) : (
    <MobileMenu items={items} />
  );
}

/**
 * Desktop mega-menu (disclosure pattern): each section is a link plus a
 * toggle button with aria-expanded. Opens on hover or on the button;
 * Escape closes it and returns focus to the button.
 */
function DesktopMenu({items}: {items: MenuItem[]}) {
  const [open, setOpen] = useState<number | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navRef = useRef<HTMLElement>(null);

  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  };
  const openNow = (index: number) => {
    cancelClose();
    setOpen(index);
  };
  const closeSoon = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(null), 200);
  };

  useEffect(() => {
    if (open === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(null);
      navRef.current
        ?.querySelector<HTMLButtonElement>(`[data-menu-toggle="${open}"]`)
        ?.focus();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setOpen(null);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  useEffect(() => cancelClose, []);

  return (
    <nav
      ref={navRef}
      className="header-menu-desktop"
      aria-label="Main navigation"
      onBlur={(event) => {
        if (!navRef.current?.contains(event.relatedTarget as Node | null)) {
          setOpen(null);
        }
      }}
    >
      <ul className="site-nav">
        {items.map((item, index) => {
          const hasPanel = Boolean(item.columns?.length);
          const panelId = `site-nav-panel-${index}`;
          return (
            <li
              key={item.label}
              className={`site-nav-item${open === index ? ' is-open' : ''}`}
              onMouseEnter={hasPanel ? () => openNow(index) : undefined}
              onMouseLeave={hasPanel ? closeSoon : undefined}
            >
              <NavLink
                className="header-menu-item"
                end
                prefetch="intent"
                to={item.to}
                onClick={() => setOpen(null)}
              >
                {item.label}
              </NavLink>
              {hasPanel && (
                <>
                  <button
                    type="button"
                    className="site-nav-toggle"
                    aria-expanded={open === index}
                    aria-controls={panelId}
                    data-menu-toggle={index}
                    onClick={() => setOpen(open === index ? null : index)}
                  >
                    <span className="sr-only">{item.label} menu</span>
                    <ChevronIcon />
                  </button>
                  <div
                    id={panelId}
                    className="site-nav-panel"
                    hidden={open !== index}
                  >
                    <div className="site-nav-panel-inner">
                      {item.columns!.map((column, columnIndex) => (
                        <MenuColumnLinks
                          key={column.heading}
                          column={column}
                          id={`${panelId}-${columnIndex}`}
                          onNavigate={() => setOpen(null)}
                        />
                      ))}
                    </div>
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Mobile menu inside the side drawer: one accordion per section. */
function MobileMenu({items}: {items: MenuItem[]}) {
  const {close} = useAside();
  const [open, setOpen] = useState<number | null>(null);

  return (
    <nav className="header-menu-mobile" aria-label="Mobile navigation">
      <ul className="mobile-nav">
        {items.map((item, index) => {
          if (!item.columns?.length) {
            return (
              <li key={item.label}>
                <NavLink
                  className="mobile-nav-link"
                  end
                  prefetch="intent"
                  to={item.to}
                  onClick={close}
                >
                  {item.label}
                </NavLink>
              </li>
            );
          }
          const panelId = `mobile-nav-panel-${index}`;
          return (
            <li key={item.label}>
              <button
                type="button"
                className="mobile-nav-toggle"
                aria-expanded={open === index}
                aria-controls={panelId}
                onClick={() => setOpen(open === index ? null : index)}
              >
                {item.label}
                <ChevronIcon />
              </button>
              <div id={panelId} className="mobile-nav-panel" hidden={open !== index}>
                <NavLink
                  className="mobile-nav-all"
                  end
                  prefetch="intent"
                  to={item.to}
                  onClick={close}
                >
                  {item.collection ? `Shop all ${item.label}` : `${item.label} overview`}
                </NavLink>
                {item.columns.map((column, columnIndex) => (
                  <MenuColumnLinks
                    key={column.heading}
                    column={column}
                    id={`${panelId}-${columnIndex}`}
                    onNavigate={close}
                  />
                ))}
              </div>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function MenuColumnLinks({
  column,
  id,
  onNavigate,
}: {
  column: MenuColumn;
  id: string;
  onNavigate: () => void;
}) {
  return (
    <div className="site-nav-column">
      {column.to ? (
        <NavLink
          id={id}
          className="site-nav-heading"
          end
          prefetch="intent"
          to={column.to}
          onClick={onNavigate}
        >
          {column.heading}
        </NavLink>
      ) : (
        <p id={id} className="site-nav-heading">
          {column.heading}
        </p>
      )}
      <ul aria-labelledby={id}>
        {column.links.map((link) => (
          <li key={link.to}>
            <NavLink end prefetch="intent" to={link.to} onClick={onNavigate}>
              {link.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ChevronIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function HeaderCtas({
  cart,
  isLoggedIn,
}: Pick<HeaderProps, 'cart' | 'isLoggedIn'>) {
  return (
    <nav className="header-ctas" aria-label="Store actions">
      <SearchToggle />
      <WishlistLink />
      <AccountLink isLoggedIn={isLoggedIn} />
      <CartToggle cart={cart} />
    </nav>
  );
}

function HeaderMenuMobileToggle() {
  const {open} = useAside();
  return (
    <button
      className="header-menu-mobile-toggle reset"
      onClick={() => open('mobile')}
      aria-label="Open menu"
    >
      <MenuIcon />
    </button>
  );
}

function SearchToggle() {
  const {open} = useAside();
  return (
    <button
      className="header-search-toggle reset"
      onClick={() => open('search')}
      aria-label="Open search"
    >
      <SearchIcon />
    </button>
  );
}

function CartBadge({count}: {count: number}) {
  const {open} = useAside();
  const {publish, shop, cart, prevCart} = useAnalytics();

  return (
    <a
      href="/cart"
      onClick={(e) => {
        e.preventDefault();
        open('cart');
        publish('cart_viewed', {
          cart,
          prevCart,
          shop,
          url: window.location.href || '',
        } as CartViewPayload);
      }}
      className="header-icon-link header-cart-link"
      aria-label={`Shopping bag, ${count} ${count === 1 ? 'item' : 'items'}`}
    >
      <BagIcon />
      <span className="header-cart-count" aria-hidden="true">{count}</span>
    </a>
  );
}

function CartToggle({cart}: Pick<HeaderProps, 'cart'>) {
  return (
    <Suspense fallback={<CartBadge count={0} />}>
      <Await resolve={cart}>
        <CartBanner />
      </Await>
    </Suspense>
  );
}

function CartBanner() {
  const originalCart = useAsyncValue() as CartApiQueryFragment | null;
  const cart = useOptimisticCart(originalCart);
  return <CartBadge count={cart?.totalQuantity ?? 0} />;
}

function WishlistLink() {
  const {items, ready} = useWishlist();
  return (
    <NavLink
      className="header-icon-link"
      to="/wishlist"
      aria-label={ready ? `Wishlist, ${items.length} ${items.length === 1 ? 'item' : 'items'}` : 'Wishlist'}
    >
      <HeartIcon />
      {ready && items.length > 0 && <span className="header-cart-count" aria-hidden="true">{items.length}</span>}
    </NavLink>
  );
}

function AccountLink({isLoggedIn}: Pick<HeaderProps, 'isLoggedIn'>) {
  return (
    <Suspense fallback={<AccountIconLink loggedIn={false} />}>
      <Await resolve={isLoggedIn}>
        {(loggedIn) => <AccountIconLink loggedIn={loggedIn} />}
      </Await>
    </Suspense>
  );
}

// A real link (not a button + navigate()) so React Router discovers the
// /account route as soon as the header renders. Lazy route discovery only
// pre-registers routes for rendered links; navigating in code relied on a
// last-second /__manifest fetch, which intermittently produced
// "No route matches URL /account".
function AccountIconLink({loggedIn}: {loggedIn: boolean}) {
  return (
    <NavLink
      className="header-icon-link"
      prefetch="intent"
      to="/account"
      aria-label={loggedIn ? 'Account' : 'Sign in'}
    >
      <UserIcon />
    </NavLink>
  );
}

function SearchIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.4"/><path d="m15.5 15.5 4.2 4.2"/></svg>;
}
function HeartIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.3 8.8c0 4.1-8.3 10-8.3 10s-8.3-5.9-8.3-10a4.6 4.6 0 0 1 8.3-2.7 4.6 4.6 0 0 1 8.3 2.7Z"/></svg>;
}
function UserIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7.5" r="3.2"/><path d="M5.5 20c.4-3.8 2.7-5.8 6.5-5.8s6.1 2 6.5 5.8Z"/></svg>;
}
function BagIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 12H4L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>;
}
function MenuIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>;
}
