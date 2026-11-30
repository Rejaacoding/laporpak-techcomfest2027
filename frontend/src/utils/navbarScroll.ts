export type ScrollDirection = "up" | "down" | null;

export interface NavbarScrollTrackerState {
  lastY: number;
  anchorY: number;
  direction: ScrollDirection;
  hidden: boolean;
}

export interface NavbarScrollStepOptions {
  lockedVisible?: boolean;
  disableAutoHide?: boolean;
  backdropThreshold?: number;
  hideThreshold?: number;
  downTravelPx?: number;
  upTravelPx?: number;
}

/**
 * Pure directional-anchor headroom step so gentle 1-5px smooth scroll frames
 * accumulate reliably instead of resetting the delta baseline each frame.
 */
export function computeNavbarScrollStep(
  prev: NavbarScrollTrackerState,
  rawY: number,
  options: NavbarScrollStepOptions = {}
): NavbarScrollTrackerState & { scrolled: boolean } {
  const {
    lockedVisible = false,
    disableAutoHide = false,
    backdropThreshold = 16,
    hideThreshold = 96,
    downTravelPx = 14,
    upTravelPx = 8,
  } = options;

  const y = Math.max(0, Number.isFinite(rawY) ? rawY : 0);
  const scrolled = y > backdropThreshold;

  if (disableAutoHide || lockedVisible || y <= 24) {
    return {
      lastY: y,
      anchorY: y,
      direction: null,
      hidden: false,
      scrolled,
    };
  }

  const delta = y - prev.lastY;
  if (Math.abs(delta) < 0.5) {
    return {
      ...prev,
      lastY: y,
      scrolled,
    };
  }

  const dir: ScrollDirection = delta > 0 ? "down" : "up";
  const anchorY = dir !== prev.direction ? prev.lastY : prev.anchorY;
  const traveled = y - anchorY;

  let hidden = prev.hidden;
  if (dir === "down" && y > hideThreshold && traveled >= downTravelPx) {
    hidden = true;
  } else if (dir === "up" && traveled <= -upTravelPx) {
    hidden = false;
  }

  return {
    lastY: y,
    anchorY,
    direction: dir,
    hidden,
    scrolled,
  };
}
