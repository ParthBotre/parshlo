export interface SlideTransform {
  x: number;
  z: number;
  rotateY: number;
  scale: number;
  opacity: number;
  zIndex: number;
  visible: boolean;
}

/**
 * Wraps an arbitrary integer index into `[0, total - 1]`.
 * Returns `0` when `total <= 0`.
 */
export function wrapIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return ((index % total) + total) % total;
}

/**
 * Computes the shortest signed circular offset from `activeIndex` to `index`
 * on a ring of length `total`.
 */
export function shortestCircularOffset(index: number, activeIndex: number, total: number): number {
  if (total <= 1) return 0;
  const normalizedActive = wrapIndex(activeIndex, total);
  const normalizedIndex = wrapIndex(index, total);
  if (normalizedIndex === normalizedActive) return 0;
  if (total === 2) return 1;

  const forward = (normalizedIndex - normalizedActive + total) % total;
  if (forward > total / 2) {
    return forward - total;
  }
  return forward;
}

/**
 * Returns a compact window of slide indices for pagination indicators so large
 * catalogs stay in a single control row while preserving linear 1..N order.
 */
export function getVisibleIndicatorIndices(
  activeIndex: number,
  total: number,
  maxVisible = 7,
): number[] {
  if (total <= 0 || maxVisible <= 0) return [];
  if (total <= maxVisible) {
    return Array.from({ length: total }, (_, i) => i);
  }
  const normalizedActive = wrapIndex(activeIndex, total);
  const half = Math.floor(maxVisible / 2);
  const start = Math.max(0, Math.min(normalizedActive - half, total - maxVisible));
  return Array.from({ length: maxVisible }, (_, i) => start + i);
}

/**
 * Maps a signed circular offset to deterministic 3D stage coordinates.
 * Keeps `Math.abs(offset) <= 2` visible in perspective space and tucks further
 * slides cleanly out of view.
 */
export function getSlideTransform(
  offset: number,
  isCompact: boolean,
  reducedMotion: boolean,
): SlideTransform {
  if (reducedMotion) {
    const isActive = offset === 0;
    return {
      x: 0,
      z: 0,
      rotateY: 0,
      scale: 1,
      opacity: isActive ? 1 : 0,
      zIndex: isActive ? 30 : 0,
      visible: isActive,
    };
  }

  if (offset === 0) {
    return {
      x: 0,
      z: 96,
      rotateY: 0,
      scale: 1,
      opacity: 1,
      zIndex: 30,
      visible: true,
    };
  }

  const abs = Math.abs(offset);
  const dir = Math.sign(offset);

  if (abs === 1) {
    return {
      x: dir * (isCompact ? 170 : 315),
      z: -95,
      rotateY: -dir * (isCompact ? 26 : 32),
      scale: isCompact ? 0.72 : 0.78,
      opacity: isCompact ? 0.42 : 0.74,
      zIndex: 20,
      visible: true,
    };
  }

  if (abs === 2) {
    return {
      x: dir * (isCompact ? 260 : 520),
      z: -230,
      rotateY: -dir * 46,
      scale: 0.56,
      opacity: isCompact ? 0 : 0.34,
      zIndex: 10,
      visible: !isCompact,
    };
  }

  return {
    x: dir * 640,
    z: -340,
    rotateY: -dir * 54,
    scale: 0.42,
    opacity: 0,
    zIndex: 0,
    visible: false,
  };
}
