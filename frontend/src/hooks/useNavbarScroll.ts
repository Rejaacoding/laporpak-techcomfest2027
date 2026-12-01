import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  computeNavbarScrollStep,
  type NavbarScrollTrackerState,
} from "../utils/navbarScroll.ts";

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
 * - Hides smoothly on downward scroll past hideThreshold (even during gentle smooth scroll)
 * - Reveals immediately on upward scroll, top of page, or route change
 */
export function useNavbarScroll({
  lockedVisible = false,
  disableAutoHide = false,
  backdropThreshold = 16,
  hideThreshold = 96,
}: UseNavbarScrollOptions = {}) {
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(() => {
    if (typeof window === "undefined") return false;
    const y = window.scrollY ?? window.pageYOffset ?? 0;
    return Math.max(0, y) > backdropThreshold;
  });
  const [hidden, setHidden] = useState(false);

  const trackerRef = useRef<NavbarScrollTrackerState>({
    lastY: 0,
    anchorY: 0,
    direction: null,
    hidden: false,
  });
  const lockedRef = useRef(lockedVisible);
  lockedRef.current = lockedVisible;

  useEffect(() => {
    const initialY = typeof window !== "undefined" ? Math.max(0, window.scrollY || 0) : 0;
    trackerRef.current = {
      lastY: initialY,
      anchorY: initialY,
      direction: null,
      hidden: false,
    };
    setHidden(false);
    setScrolled(initialY > backdropThreshold);
  }, [pathname, backdropThreshold]);

  useEffect(() => {
    if (lockedVisible) {
      trackerRef.current.hidden = false;
      trackerRef.current.anchorY = trackerRef.current.lastY;
      setHidden(false);
    }
  }, [lockedVisible]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const readScrollY = () =>
      window.scrollY ?? window.pageYOffset ?? document.documentElement?.scrollTop ?? 0;

    const initialY = Math.max(0, readScrollY());
    trackerRef.current = {
      lastY: initialY,
      anchorY: initialY,
      direction: null,
      hidden: false,
    };
    setScrolled(initialY > backdropThreshold);

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const next = computeNavbarScrollStep(trackerRef.current, readScrollY(), {
        lockedVisible: lockedRef.current,
        disableAutoHide,
        backdropThreshold,
        hideThreshold,
      });
      trackerRef.current = {
        lastY: next.lastY,
        anchorY: next.anchorY,
        direction: next.direction,
        hidden: next.hidden,
      };
      setScrolled(next.scrolled);
      setHidden(next.hidden);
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
