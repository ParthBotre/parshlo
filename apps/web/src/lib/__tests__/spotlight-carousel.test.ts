import { describe, expect, it } from 'vitest';

import {
  getSlideTransform,
  getVisibleIndicatorIndices,
  shortestCircularOffset,
  wrapIndex,
} from '../spotlight-carousel';

describe('wrapIndex', () => {
  it('wraps negative and overflow indices into range', () => {
    expect(wrapIndex(-1, 5)).toBe(4);
    expect(wrapIndex(5, 5)).toBe(0);
    expect(wrapIndex(7, 5)).toBe(2);
    expect(wrapIndex(3, 0)).toBe(0);
  });
});

describe('shortestCircularOffset', () => {
  it('returns signed circular distances around the ring', () => {
    expect(shortestCircularOffset(0, 0, 8)).toBe(0);
    expect(shortestCircularOffset(1, 0, 8)).toBe(1);
    expect(shortestCircularOffset(7, 0, 8)).toBe(-1);
    expect(shortestCircularOffset(6, 0, 8)).toBe(-2);
    expect(shortestCircularOffset(0, 7, 8)).toBe(1);
  });

  it('handles 1-item and 2-item edge cases cleanly', () => {
    expect(shortestCircularOffset(0, 0, 1)).toBe(0);
    expect(shortestCircularOffset(0, 0, 2)).toBe(0);
    expect(shortestCircularOffset(1, 0, 2)).toBe(1);
    expect(shortestCircularOffset(0, 1, 2)).toBe(1);
  });
});

describe('getSlideTransform', () => {
  it('places the active slide forward in 3D space and angles neighbors inward', () => {
    const center = getSlideTransform(0, false, false);
    const left = getSlideTransform(-1, false, false);
    const right = getSlideTransform(1, false, false);

    expect(center.z).toBeGreaterThan(0);
    expect(center.rotateY).toBe(0);
    expect(left.x).toBeLessThan(0);
    expect(left.rotateY).toBeGreaterThan(0);
    expect(right.x).toBeGreaterThan(0);
    expect(right.rotateY).toBeLessThan(0);
    expect(left.z).toBeLessThan(0);
  });

  it('flattens transforms and hides off-center slides when reducedMotion is enabled', () => {
    const center = getSlideTransform(0, false, true);
    const neighbor = getSlideTransform(1, false, true);

    expect(center).toEqual({
      x: 0,
      z: 0,
      rotateY: 0,
      scale: 1,
      opacity: 1,
      zIndex: 30,
      visible: true,
    });
    expect(neighbor.visible).toBe(false);
    expect(neighbor.opacity).toBe(0);
  });
});

describe('getVisibleIndicatorIndices', () => {
  it('returns all indices when total fits within maxVisible', () => {
    expect(getVisibleIndicatorIndices(2, 5, 7)).toEqual([0, 1, 2, 3, 4]);
    expect(getVisibleIndicatorIndices(0, 0, 7)).toEqual([]);
  });

  it('centers a sliding window around activeIndex for large catalogs', () => {
    expect(getVisibleIndicatorIndices(0, 52, 7)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(getVisibleIndicatorIndices(10, 52, 7)).toEqual([7, 8, 9, 10, 11, 12, 13]);
    expect(getVisibleIndicatorIndices(51, 52, 7)).toEqual([45, 46, 47, 48, 49, 50, 51]);
  });
});
