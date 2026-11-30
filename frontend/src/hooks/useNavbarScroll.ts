import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

export interface UseNavbarScrollOptions {
  /** Keep navbar visible while mobile drawer or focused control is open */
  lockedVisible?: boolean;
  /** Disable auto-hide on scroll down when desired */
  disableAutoHide?: boolean;
  /** Scroll Y px required before frosted backdrop activates */
  backdropThreshold?: number;
  /** Scroll Y px required before down-scroll hides navbar */
  hideThreshold?: number;
}

/**
 * Scroll-reactive headroom hook for navbars:
 * - Activates frosted glass once scrolled past backdropThreshold
 * - Hides smoothly on downward scroll past hideThreshold
 * - Reveals immediately on any upward scroll or route change
 */
export function useNavbarScroll({
  lockedVisible = false,
  disableAutoHide = false,
  backdropThreshold = 16,
  hideThreshold = 96,
}: UseNavbarScrollOptions = {}) {
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastYRef = useRef(0);
  const lockedRef = useRef(lockedVisible);
  lockedRef.current = lockedVisible;

  useEffect(() => {
    setHidden(false);
    lastYRef.current = typeof window !== "undefined" ? window.scrollY : 0;
  }, [pathname]);

  useEffect(() => {
    if (lockedVisible) {
      setHidden(false);
    }
  }, [lockedVisible]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    lastYRef.current = window.scrollY;
    setScrolled(window.scrollY > backdropThreshold);

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const y = Math.max(0, window.scrollY);
      const delta = y - lastYRef.current;
      lastYRef.current = y;

      setScrolled(y > backdropThreshold);

      if (disableAutoHide || lockedRef.current || y <= 24) {
        setHidden(false);
        return;
      }

      if (delta > 6 && y > hideThreshold) {
        setHidden(true);
      } else if (delta < -4) {
        setHidden(false);
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [backdropThreshold, hideThreshold, disableAutoHide]);

  return { scrolled, hidden };
}

export default useNavbarScroll;
