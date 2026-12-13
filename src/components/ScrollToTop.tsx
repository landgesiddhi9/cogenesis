import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigate, useNavigationType } from "react-router-dom";

type ScrollPosition = {
  left: number;
  top: number;
};

const scrollPositions = new Map<string, ScrollPosition>();

const scrollToPosition = ({ left, top }: ScrollPosition) => {
  window.scrollTo({ left, top, behavior: "instant" });
};

const findHashTarget = (hash: string): HTMLElement | null => {
  const id = decodeURIComponent(hash.slice(1));

  if (id === "footer-newsletter") {
    return (
      Array.from(
        document.querySelectorAll<HTMLElement>("[data-footer-newsletter]"),
      ).find((element) => element.getClientRects().length > 0) ?? null
    );
  }

  const target =
    document.getElementById(id) ?? document.getElementsByName(id).item(0);
  return target instanceof HTMLElement && target.getClientRects().length > 0
    ? target
    : null;
};

const ScrollToTop = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const activeLocationKey = useRef(location.key);

  useEffect(() => {
    const getInternalAnchor = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return null;

      const anchor = event.target.closest<HTMLAnchorElement>("a[href]");
      if (
        !anchor ||
        anchor.hasAttribute("download") ||
        (anchor.target && anchor.target !== "_self")
      ) {
        return null;
      }

      const url = new URL(anchor.href, window.location.href);
      return url.origin === window.location.origin ? url : null;
    };

    const saveAnchorPosition = (event: MouseEvent) => {
      if (!getInternalAnchor(event)) return;
      scrollPositions.set(activeLocationKey.current, {
        left: window.scrollX,
        top: window.scrollY,
      });
    };

    const navigateInternalAnchor = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const url = getInternalAnchor(event);
      if (!url) return;

      event.preventDefault();
      navigate(`${url.pathname}${url.search}${url.hash}`);
    };

    document.addEventListener("click", saveAnchorPosition, true);
    document.addEventListener("click", navigateInternalAnchor);

    return () => {
      document.removeEventListener("click", saveAnchorPosition, true);
      document.removeEventListener("click", navigateInternalAnchor);
    };
  }, [navigate]);

  useLayoutEffect(() => {
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";

    const savePosition = () => {
      if (document.body.style.position === "fixed") return;

      scrollPositions.set(activeLocationKey.current, {
        left: window.scrollX,
        top: window.scrollY,
      });
    };

    window.addEventListener("scroll", savePosition, { passive: true });

    return () => {
      window.removeEventListener("scroll", savePosition);
      window.history.scrollRestoration = previousRestoration;
    };
  }, []);

  useLayoutEffect(() => {
    activeLocationKey.current = location.key;

    const savedPosition =
      navigationType === "POP" ? scrollPositions.get(location.key) : undefined;

    if (savedPosition) {
      const pendingTimers: {
        intervalId?: number;
        timeoutId?: number;
      } = {};

      const clearPendingRestore = () => {
        if (pendingTimers.intervalId !== undefined) {
          window.clearInterval(pendingTimers.intervalId);
        }
        if (pendingTimers.timeoutId !== undefined) {
          window.clearTimeout(pendingTimers.timeoutId);
        }
      };

      const restoreWhenReady = () => {
        const documentHeight = Math.max(
          document.documentElement.scrollHeight,
          document.body.scrollHeight,
        );
        const maxScrollTop = Math.max(0, documentHeight - window.innerHeight);

        if (maxScrollTop < savedPosition.top) return false;

        clearPendingRestore();
        scrollToPosition(savedPosition);
        return true;
      };

      const frameId = window.requestAnimationFrame(() => {
        if (restoreWhenReady()) return;

        pendingTimers.intervalId = window.setInterval(restoreWhenReady, 100);
        pendingTimers.timeoutId = window.setTimeout(() => {
          clearPendingRestore();
          scrollToPosition(savedPosition);
        }, 5000);
      });

      return () => {
        window.cancelAnimationFrame(frameId);
        clearPendingRestore();
      };
    }

    if (!location.hash) {
      scrollToPosition({ left: 0, top: 0 });
      return;
    }

    const scrollToAnchor = () => {
      const target = findHashTarget(location.hash);
      if (!target) return false;

      target.scrollIntoView({ behavior: "smooth", block: "start" });
      return true;
    };

    if (scrollToAnchor()) return;

    scrollToPosition({ left: 0, top: 0 });
    const observer = new MutationObserver(() => {
      if (scrollToAnchor()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, [location.hash, location.key, navigationType]);

  return null;
};

export default ScrollToTop;
