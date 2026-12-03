import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {useId} from 'react';

type AsideType = 'search' | 'cart' | 'mobile' | 'filters' | 'closed';
type AsideContextValue = {
  type: AsideType;
  open: (mode: AsideType) => void;
  close: () => void;
};

/**
 * A side bar component with Overlay
 * @example
 * ```jsx
 * <Aside type="search" heading="SEARCH">
 *  <input type="search" />
 *  ...
 * </Aside>
 * ```
 */
export function Aside({
  children,
  heading,
  type,
}: {
  children?: React.ReactNode;
  type: AsideType;
  heading: React.ReactNode;
}) {
  const {type: activeType, close} = useAside();
  const expanded = type === activeType;
  const id = useId();
  const asideRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!expanded) return;

    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    return () => {
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [expanded]);

  useEffect(() => {
    if (!expanded) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        return;
      }

      if (event.key !== 'Tab') return;
      const focusable = asideRef.current?.querySelectorAll<HTMLElement>(
        'input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [close, expanded]);

  return (
    <div
      aria-hidden={!expanded}
      className={`overlay ${expanded ? 'expanded' : ''}`}
      data-aside-type={type}
    >
      <button className="close-outside" type="button" onClick={close} aria-label="Close panel" />
      <aside
        ref={asideRef}
        tabIndex={-1}
        role="dialog"
        aria-modal={expanded}
        aria-labelledby={id}
      >
        <header>
          <h3 id={id}>{heading}</h3>
          <button className="close reset" type="button" onClick={close} aria-label="Close">
            &times;
          </button>
        </header>
        <main>{children}</main>
      </aside>
    </div>
  );
}

const AsideContext = createContext<AsideContextValue | null>(null);

Aside.Provider = function AsideProvider({children}: {children: ReactNode}) {
  const [type, setType] = useState<AsideType>('closed');
  const open = useCallback((mode: AsideType) => {
    setType(mode);
    let attempts = 0;
    const focusOpenedDrawer = () => {
      const dialog = document.querySelector<HTMLElement>(
        `.overlay.expanded[data-aside-type="${mode}"] aside[role="dialog"]`,
      );
      const firstFocusable = dialog?.querySelector<HTMLElement>(
          'input:not([type="hidden"]), select, textarea, button:not(:disabled), a[href]',
        );
      if (firstFocusable) {
        firstFocusable.focus();
      } else if (attempts < 10) {
        attempts += 1;
        window.requestAnimationFrame(focusOpenedDrawer);
      }
    };
    window.requestAnimationFrame(focusOpenedDrawer);
  }, []);
  const close = useCallback(() => setType('closed'), []);

  return (
    <AsideContext.Provider
      value={{
        type,
        open,
        close,
      }}
    >
      {children}
    </AsideContext.Provider>
  );
};

export function useAside() {
  const aside = useContext(AsideContext);
  if (!aside) {
    throw new Error('useAside must be used within an AsideProvider');
  }
  return aside;
}
