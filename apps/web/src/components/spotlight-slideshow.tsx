'use client';

import { type PublicProductView } from '@parshlo/types';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Pill,
  Play,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import {
  type PointerEvent,
  type TouchEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { ProductImage } from '@/components/product-image';
import {
  getSlideTransform,
  getVisibleIndicatorIndices,
  shortestCircularOffset,
  wrapIndex,
} from '@/lib/spotlight-carousel';
import { cn } from '@/lib/utils';

interface SpotlightSlideshowProps {
  products: PublicProductView[];
  productCount: number;
}

const AUTOPLAY_INTERVAL_MS = 5000;
const SWIPE_THRESHOLD_PX = 36;
const EASING = [0.2, 0, 0, 1] as const;

export function SpotlightSlideshow({
  products,
  productCount,
}: SpotlightSlideshowProps): JSX.Element {
  const reducedMotion = Boolean(useReducedMotion());
  const total = products.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPausedByUser, setIsPausedByUser] = useState(false);
  const [isPointerInside, setIsPointerInside] = useState(false);
  const [isFocusWithin, setIsFocusWithin] = useState(false);
  const [isCompact, setIsCompact] = useState(false);
  const [canHoverTilt, setCanHoverTilt] = useState(false);
  const [announcementMode, setAnnouncementMode] = useState<'off' | 'polite'>('off');

  const carouselRef = useRef<HTMLElement | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const suppressNextClickRef = useRef(false);

  // Interactive 3D tilt & specular light sheen for the active spotlight product
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rawSheenX = useMotionValue(50);
  const rawSheenY = useMotionValue(35);

  const rotateX = useSpring(rawRotateX, { stiffness: 220, damping: 24, mass: 0.6 });
  const rotateY = useSpring(rawRotateY, { stiffness: 220, damping: 24, mass: 0.6 });
  const sheenX = useSpring(rawSheenX, { stiffness: 200, damping: 28 });
  const sheenY = useSpring(rawSheenY, { stiffness: 200, damping: 28 });
  const specularGradient = useMotionTemplate`radial-gradient(circle at ${sheenX}% ${sheenY}%, rgba(255, 255, 255, 0.55) 0%, rgba(255, 255, 255, 0.14) 32%, transparent 62%)`;

  useEffect(() => {
    const compactQuery = window.matchMedia('(max-width: 767px)');
    const hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');

    const syncQueries = () => {
      setIsCompact(compactQuery.matches);
      setCanHoverTilt(hoverQuery.matches);
    };

    syncQueries();
    compactQuery.addEventListener('change', syncQueries);
    hoverQuery.addEventListener('change', syncQueries);
    return () => {
      compactQuery.removeEventListener('change', syncQueries);
      hoverQuery.removeEventListener('change', syncQueries);
    };
  }, []);

  useEffect(() => {
    if (total > 0 && activeIndex >= total) {
      setActiveIndex(0);
    }
  }, [activeIndex, total]);

  const isAutoPlaying =
    total > 1 && !reducedMotion && !isPausedByUser && !isPointerInside && !isFocusWithin;

  const goToSlide = useCallback(
    (nextIndex: number, manual = true) => {
      if (total <= 1) return;
      if (manual) {
        setAnnouncementMode('polite');
      }
      setActiveIndex(wrapIndex(nextIndex, total));
    },
    [total],
  );

  const goNext = useCallback(
    (manual = true) => {
      goToSlide(activeIndex + 1, manual);
    },
    [activeIndex, goToSlide],
  );

  const goPrev = useCallback(
    (manual = true) => {
      goToSlide(activeIndex - 1, manual);
    },
    [activeIndex, goToSlide],
  );

  useEffect(() => {
    if (!isAutoPlaying) return undefined;
    const timer = window.setTimeout(() => {
      setAnnouncementMode('off');
      setActiveIndex((prev) => wrapIndex(prev + 1, total));
    }, AUTOPLAY_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [activeIndex, isAutoPlaying, total]);

  const resetTilt = useCallback(() => {
    rawRotateX.set(0);
    rawRotateY.set(0);
    rawSheenX.set(50);
    rawSheenY.set(32);
  }, [rawRotateX, rawRotateY, rawSheenX, rawSheenY]);

  const handleStagePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (reducedMotion || !canHoverTilt) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      const clampedX = Math.max(0, Math.min(1, px));
      const clampedY = Math.max(0, Math.min(1, py));

      rawRotateY.set((clampedX - 0.5) * 18);
      rawRotateX.set((0.5 - clampedY) * 14);
      rawSheenX.set(clampedX * 100);
      rawSheenY.set(clampedY * 100);
    },
    [canHoverTilt, rawRotateX, rawRotateY, rawSheenX, rawSheenY, reducedMotion],
  );

  const handleStagePointerDown = useCallback((event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return;
    pointerStartRef.current = { x: event.clientX, y: event.clientY };
    suppressNextClickRef.current = false;
  }, []);

  const handleStagePointerUp = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (event.pointerType === 'touch') return;
      const start = pointerStartRef.current;
      pointerStartRef.current = null;
      if (!start || total <= 1) return;

      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (Math.abs(dx) > SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy)) {
        suppressNextClickRef.current = true;
        if (dx < 0) {
          goNext(true);
        } else {
          goPrev(true);
        }
      }
    },
    [goNext, goPrev, total],
  );

  const handleStageTouchStart = useCallback((event: TouchEvent<HTMLDivElement>) => {
    if (event.touches.length === 0) return;
    const touch = event.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    suppressNextClickRef.current = false;
  }, []);

  const handleStageTouchEnd = useCallback(
    (event: TouchEvent<HTMLDivElement>) => {
      const start = touchStartRef.current;
      touchStartRef.current = null;
      if (!start || event.changedTouches.length === 0 || total <= 1) return;
      const touch = event.changedTouches[0];

      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      if (Math.abs(dx) > SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy)) {
        suppressNextClickRef.current = true;
        if (dx < 0) {
          goNext(true);
        } else {
          goPrev(true);
        }
      }
    },
    [goNext, goPrev, total],
  );

  const handleStageTouchCancel = useCallback(() => {
    touchStartRef.current = null;
  }, []);

  useEffect(() => {
    const node = carouselRef.current;
    if (!node) return undefined;

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (total <= 1) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext(true);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev(true);
      }
    };

    const onPointerEnter = (event: globalThis.PointerEvent) => {
      if (event.pointerType === 'mouse') {
        setIsPointerInside(true);
      }
    };
    const onPointerLeave = (event: globalThis.PointerEvent) => {
      if (event.pointerType === 'mouse') {
        setIsPointerInside(false);
        resetTilt();
      }
    };

    node.addEventListener('keydown', onKeyDown);
    node.addEventListener('pointerenter', onPointerEnter);
    node.addEventListener('pointerleave', onPointerLeave);
    return () => {
      node.removeEventListener('keydown', onKeyDown);
      node.removeEventListener('pointerenter', onPointerEnter);
      node.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [goNext, goPrev, resetTilt, total]);

  const activeProduct = products.at(activeIndex);

  if (!activeProduct) {
    return (
      <section className="relative isolate overflow-x-clip bg-[radial-gradient(ellipse_at_50%_0%,#ffffff_0%,#eef5f0_55%,#e1ece5_100%)] text-[#11241e] dark:bg-[radial-gradient(ellipse_at_50%_0%,#102a23_0%,#07110e_58%,#040907_100%)] dark:text-white">
        <div className="container relative flex min-h-[calc(100svh-4rem)] flex-col items-center justify-center px-4 py-16 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#176b56] dark:text-teal-300">
            Product Spotlight
          </p>
          <h1 className="font-display mt-4 max-w-3xl text-balance text-[clamp(2.1rem,4.2vw,3.5rem)] font-semibold leading-[1.06] tracking-[-0.045em]">
            Explore the Parshlo portfolio.
          </h1>
          <p className="mt-4 max-w-xl text-balance text-sm leading-6 text-[#4c6158] sm:text-base dark:text-slate-300">
            Browse formulations, compositions, pack formats, and prescription details across our
            catalog.
          </p>
          <div className="mt-10 flex h-44 w-44 items-center justify-center rounded-[2rem] border border-black/10 bg-white/80 shadow-xl dark:border-white/15 dark:bg-white/10">
            <Pill className="h-16 w-16 text-[#176b56] dark:text-teal-300" aria-hidden="true" />
          </div>
          <Link
            href="/products"
            className="mt-9 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#176b56] px-6 text-sm font-medium text-white transition-colors hover:bg-[#10513f] active:scale-[0.96] dark:bg-teal-300 dark:text-[#0b1513] dark:hover:bg-teal-200"
          >
            View all products <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    );
  }

  const counterLabel = `${String(activeIndex + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  const visibleIndicatorIndices = getVisibleIndicatorIndices(activeIndex, total, 7);

  return (
    <section
      ref={carouselRef}
      aria-roledescription="carousel"
      aria-label="Product spotlight slideshow"
      onFocusCapture={(event) => {
        if (event.target instanceof HTMLElement && event.target.matches(':focus-visible')) {
          setIsFocusWithin(true);
        }
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsFocusWithin(false);
        }
      }}
      className="relative isolate overflow-x-clip bg-[radial-gradient(ellipse_at_50%_0%,#ffffff_0%,#eef5f0_56%,#dfebe4_100%)] text-[#11241e] dark:bg-[radial-gradient(ellipse_at_50%_0%,#112e26_0%,#07120f_56%,#040907_100%)] dark:text-white"
    >
      {/* Overhead theatrical spotlight cone + emerald center halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-full bg-[radial-gradient(ellipse_48%_56%_at_50%_26%,rgba(255,255,255,0.92),rgba(255,255,255,0.22)_54%,transparent_78%)] dark:bg-[radial-gradient(ellipse_48%_58%_at_50%_24%,rgba(45,212,191,0.16),rgba(20,184,166,0.05)_52%,transparent_76%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[18%] h-[62%] bg-[radial-gradient(circle_at_50%_52%,rgba(23,107,86,0.15),transparent_50%)] dark:bg-[radial-gradient(circle_at_50%_52%,rgba(45,212,191,0.2),transparent_52%)]"
      />

      <div className="container relative flex min-h-[calc(100svh-4rem)] flex-col items-center justify-between px-4 py-[clamp(1.25rem,3svh,2.75rem)] text-center">
        {/* Live status region: announces only on manual slide changes */}
        <p className="sr-only" aria-live={announcementMode} aria-atomic="true">
          {`Product ${activeIndex + 1} of ${total}: ${activeProduct.name}`}
        </p>

        {/* Top spotlight metadata & active product headline */}
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center">
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#176b56] dark:text-teal-300">
            <span>Product Spotlight</span>
            <span aria-hidden="true" className="opacity-40">
              ·
            </span>
            <span className="font-mono tabular-nums">{counterLabel}</span>
            <span aria-hidden="true" className="opacity-40">
              ·
            </span>
            <span className="bg-[#176b56]/8 rounded-full border border-[#176b56]/20 px-2.5 py-0.5 text-[10px] tracking-[0.16em] dark:border-teal-300/25 dark:bg-teal-300/10">
              {activeProduct.form}
            </span>
            {activeProduct.prescriptionRequired && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-700/20 bg-amber-500/10 px-2.5 py-0.5 text-[10px] tracking-[0.14em] text-amber-800 dark:border-amber-300/25 dark:bg-amber-400/10 dark:text-amber-200">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                Rx
              </span>
            )}
          </div>

          <div className="mt-3 flex min-h-[4.25rem] items-center justify-center sm:min-h-[4.75rem]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeProduct.slug}
                initial={
                  reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, filter: 'blur(4px)' }
                }
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10, filter: 'blur(4px)' }}
                transition={{ duration: reducedMotion ? 0.15 : 0.28, ease: EASING }}
                className="flex flex-col items-center"
              >
                <h1 className="font-display text-balance text-[clamp(1.85rem,3.9vw,3.35rem)] font-semibold leading-[1.06] tracking-[-0.045em]">
                  {activeProduct.name}
                </h1>
                <p className="mt-2 line-clamp-2 max-w-[40rem] text-balance text-sm leading-6 text-[#4d6259] sm:text-base dark:text-slate-300">
                  {activeProduct.composition ||
                    activeProduct.description ||
                    activeProduct.packaging}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Center 3D Perspective Stage */}
        <div
          onPointerMove={handleStagePointerMove}
          onPointerDown={handleStagePointerDown}
          onPointerUp={handleStagePointerUp}
          onPointerLeave={resetTilt}
          onTouchStart={handleStageTouchStart}
          onTouchEnd={handleStageTouchEnd}
          onTouchCancel={handleStageTouchCancel}
          className="relative my-3 flex h-[clamp(245px,40svh,395px)] w-full max-w-[1120px] touch-pan-y select-none items-center justify-center sm:my-5 [&_img]:pointer-events-none"
          style={{ perspective: '1400px' }}
        >
          {/* 3D Elliptical Illuminated Floor Pedestal */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1 left-1/2 h-32 w-[270px] sm:bottom-2 sm:h-40 sm:w-[400px]"
            style={{ transform: 'translateX(-50%) perspective(900px) rotateX(78deg)' }}
          >
            <div className="absolute inset-0 rounded-full border border-[#176b56]/25 bg-[radial-gradient(circle,rgba(23,107,86,0.22)_0%,rgba(23,107,86,0.06)_55%,transparent_75%)] shadow-[0_0_45px_rgba(23,107,86,0.25)] dark:border-teal-300/35 dark:bg-[radial-gradient(circle,rgba(45,212,191,0.26)_0%,rgba(20,184,166,0.08)_55%,transparent_75%)] dark:shadow-[0_0_60px_rgba(45,212,191,0.28)]" />
            <div className="absolute inset-6 rounded-full border border-[#176b56]/15 dark:border-teal-200/20" />
            <div className="absolute inset-12 rounded-full bg-[#0c2d23]/25 blur-xl dark:bg-black/70" />
          </div>

          {/* 3D Orbiting Slides */}
          <div
            className="relative flex h-full w-full items-center justify-center"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {products.map((product, index) => {
              const offset = shortestCircularOffset(index, activeIndex, total);
              if (Math.abs(offset) > 3) return null;
              const transform = getSlideTransform(offset, isCompact, reducedMotion);
              const isActive = offset === 0;
              const isNear = Math.abs(offset) <= 1;
              const shouldPreload = Math.abs(offset) <= 2;

              return (
                <motion.div
                  key={product.slug}
                  initial={{
                    x: transform.x,
                    z: transform.z,
                    rotateY: transform.rotateY,
                    scale: transform.scale,
                    opacity: transform.opacity,
                  }}
                  animate={{
                    x: transform.x,
                    z: transform.z,
                    rotateY: transform.rotateY,
                    scale: transform.scale,
                    opacity: transform.opacity,
                  }}
                  transition={{
                    duration: reducedMotion ? 0.2 : 0.65,
                    ease: EASING,
                  }}
                  style={{
                    zIndex: transform.zIndex,
                    transformStyle: 'preserve-3d',
                    pointerEvents: transform.visible ? 'auto' : 'none',
                  }}
                  aria-hidden={!transform.visible}
                  className={cn(
                    'absolute flex items-center justify-center will-change-transform',
                    isActive
                      ? 'h-[clamp(210px,34svh,335px)] w-[clamp(235px,68vw,430px)]'
                      : 'h-[clamp(185px,28svh,280px)] w-[clamp(195px,50vw,330px)]',
                  )}
                >
                  {isActive ? (
                    <motion.div
                      animate={reducedMotion || isPointerInside ? { y: 0 } : { y: [0, -7, 0] }}
                      transition={
                        reducedMotion || isPointerInside
                          ? { duration: 0.3, ease: 'easeOut' }
                          : { duration: 4.8, repeat: Infinity, ease: 'easeInOut' }
                      }
                      style={{
                        rotateX: reducedMotion ? 0 : rotateX,
                        rotateY: reducedMotion ? 0 : rotateY,
                        transformStyle: 'preserve-3d',
                      }}
                      className="relative h-full w-full"
                    >
                      <Link
                        href={`/products/${product.slug}`}
                        draggable={false}
                        onClick={(event) => {
                          if (suppressNextClickRef.current) {
                            event.preventDefault();
                            suppressNextClickRef.current = false;
                          }
                        }}
                        aria-label={`Explore ${product.name}`}
                        className="group relative block h-full w-full rounded-[2rem] border border-black/10 bg-white/65 p-2.5 shadow-[0_32px_70px_-24px_rgba(16,65,52,0.42),0_0_0_1px_rgba(255,255,255,0.5)_inset] backdrop-blur-md transition-shadow duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#176b56] sm:p-3.5 dark:border-white/15 dark:bg-white/[0.08] dark:shadow-[0_38px_85px_-20px_rgba(0,0,0,0.92),0_0_70px_-18px_rgba(45,212,191,0.28)] dark:focus-visible:outline-teal-300"
                        style={{ transformStyle: 'preserve-3d' }}
                      >
                        {/* Inner studio stage canvas (concentric radius: 32px outer - 12px padding = 20px) */}
                        <div
                          className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[1.25rem] border border-black/[0.06] bg-gradient-to-b from-white via-[#fafdfb] to-[#e9f2ed] shadow-inner"
                          style={{ transform: 'translateZ(14px)', transformStyle: 'preserve-3d' }}
                        >
                          {/* Subtle inner spotlight wash */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(23,107,86,0.09),transparent_65%)]"
                          />
                          {/* Dynamic pointer-tracking specular light sweep */}
                          {!reducedMotion && canHoverTilt && (
                            <motion.div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                              style={{ backgroundImage: specularGradient }}
                            />
                          )}

                          {/* Product packaging lifted in 3D Z-space */}
                          <div
                            className="relative flex h-full w-full items-center justify-center p-4 sm:p-6"
                            style={{ transform: reducedMotion ? undefined : 'translateZ(38px)' }}
                          >
                            <ProductImage
                              slug={product.slug}
                              alt={`${product.name} product packaging`}
                              imageUrls={product.imageUrls}
                              priority
                              className="h-full w-full bg-transparent object-contain p-0 drop-shadow-[0_22px_26px_rgba(14,48,37,0.24)] transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                              iconClassName="h-20 w-20"
                            />
                          </div>
                        </div>
                      </Link>
                    </motion.div>
                  ) : (
                    <button
                      type="button"
                      tabIndex={isNear && transform.visible ? 0 : -1}
                      onClick={() => {
                        if (suppressNextClickRef.current) {
                          suppressNextClickRef.current = false;
                          return;
                        }
                        goToSlide(index, true);
                      }}
                      aria-label={`Show ${product.name} in spotlight`}
                      className="group relative flex h-full w-full flex-col items-center justify-between overflow-hidden rounded-[1.75rem] border border-black/10 bg-white/55 p-2.5 text-left shadow-[0_22px_45px_-22px_rgba(14,50,39,0.35)] backdrop-blur-sm transition-[border-color,background-color] duration-200 hover:border-[#176b56]/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#176b56] dark:border-white/10 dark:bg-white/[0.06] dark:hover:border-teal-300/40 dark:focus-visible:outline-teal-300"
                    >
                      <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[1.125rem] border border-black/[0.05] bg-gradient-to-b from-white/95 to-[#eaf1ed]/95 p-4">
                        <ProductImage
                          slug={product.slug}
                          alt={`${product.name} product packaging`}
                          imageUrls={product.imageUrls}
                          priority={shouldPreload}
                          className="h-full w-full bg-transparent object-contain p-1 opacity-90 transition-opacity duration-200 group-hover:opacity-100"
                          iconClassName="h-14 w-14"
                        />
                        <span className="pointer-events-none absolute inset-x-3 bottom-2.5 truncate rounded-full bg-[#11241e]/80 px-2.5 py-1 text-center text-[11px] font-medium text-white backdrop-blur-sm">
                          {product.name}
                        </span>
                      </div>
                    </button>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Bottom Product Action & Slideshow Controls */}
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4">
          <p className="text-xs font-medium text-[#546a60] dark:text-slate-400">
            {activeProduct.form} <span aria-hidden="true">·</span> {activeProduct.packaging}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-3">
            <Link
              href={`/products/${activeProduct.slug}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#176b56] px-6 text-sm font-medium text-white transition-[background-color,transform] duration-150 ease-out hover:bg-[#10513f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b56] active:scale-[0.96] dark:bg-teal-300 dark:text-[#0b1513] dark:hover:bg-teal-200 dark:focus-visible:outline-teal-300"
            >
              Explore product <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/products"
              className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#176b56] hover:underline focus-visible:rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current dark:text-teal-200"
            >
              View all {productCount ? `${productCount} ` : ''}products{' '}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {total > 1 && (
            <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-black/10 bg-white/75 px-2.5 py-1 shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-white/[0.07]">
              <button
                type="button"
                onClick={() => goPrev(true)}
                aria-label="Previous product"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#176b56] transition-[background-color,transform] duration-150 ease-out hover:bg-[#176b56]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b56] active:scale-[0.96] dark:text-teal-200 dark:hover:bg-white/10 dark:focus-visible:outline-teal-300"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="flex items-center" role="group" aria-label="Spotlight slides">
                {visibleIndicatorIndices.map((slideIndex, position) => {
                  const product = products.at(slideIndex);
                  if (!product) return null;
                  const selected = slideIndex === activeIndex;
                  const isClippedEdge =
                    total > visibleIndicatorIndices.length &&
                    ((position === 0 && slideIndex > 0) ||
                      (position === visibleIndicatorIndices.length - 1 && slideIndex < total - 1));
                  return (
                    <button
                      key={product.slug}
                      type="button"
                      onClick={() => goToSlide(slideIndex, true)}
                      aria-label={`Slide ${slideIndex + 1} of ${total}: ${product.name}`}
                      aria-current={selected ? 'true' : undefined}
                      className="group flex h-10 min-w-[20px] items-center justify-center px-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#176b56] sm:min-w-[24px] dark:focus-visible:outline-teal-300"
                    >
                      <span
                        className={cn(
                          'relative block h-1.5 overflow-hidden rounded-full transition-[width,background-color,opacity] duration-300',
                          selected
                            ? 'w-7 bg-[#176b56]/25 dark:bg-teal-300/30'
                            : isClippedEdge
                              ? 'w-1 bg-[#176b56]/20 group-hover:bg-[#176b56]/55 dark:bg-white/20 dark:group-hover:bg-white/50'
                              : 'w-1.5 bg-[#176b56]/30 group-hover:bg-[#176b56]/60 dark:bg-white/25 dark:group-hover:bg-white/55',
                        )}
                      >
                        {selected && (
                          <motion.span
                            key={`${activeIndex}-${isAutoPlaying ? 'play' : 'pause'}`}
                            initial={{ scaleX: isAutoPlaying ? 0 : 1 }}
                            animate={{ scaleX: 1 }}
                            transition={
                              isAutoPlaying
                                ? { duration: AUTOPLAY_INTERVAL_MS / 1000, ease: 'linear' }
                                : { duration: 0.2 }
                            }
                            style={{ transformOrigin: '0% 50%' }}
                            className="absolute inset-0 rounded-full bg-[#176b56] dark:bg-teal-300"
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => goNext(true)}
                aria-label="Next product"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#176b56] transition-[background-color,transform] duration-150 ease-out hover:bg-[#176b56]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b56] active:scale-[0.96] dark:text-teal-200 dark:hover:bg-white/10 dark:focus-visible:outline-teal-300"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>

              {!reducedMotion && (
                <>
                  <span
                    aria-hidden="true"
                    className="mx-0.5 h-5 w-px bg-black/10 dark:bg-white/15"
                  />
                  <button
                    type="button"
                    onClick={() => setIsPausedByUser((prev) => !prev)}
                    aria-label={
                      isPausedByUser ? 'Play spotlight slideshow' : 'Pause spotlight slideshow'
                    }
                    aria-pressed={isPausedByUser}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#176b56] transition-[background-color,transform] duration-150 ease-out hover:bg-[#176b56]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b56] active:scale-[0.96] dark:text-teal-200 dark:hover:bg-white/10 dark:focus-visible:outline-teal-300"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {isPausedByUser ? (
                        <motion.span
                          key="play"
                          initial={{ opacity: 0, scale: 0.25, filter: 'blur(4px)' }}
                          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                          exit={{ opacity: 0, scale: 0.25, filter: 'blur(4px)' }}
                          transition={{ type: 'spring', duration: 0.3, bounce: 0 }}
                          className="flex items-center justify-center"
                        >
                          <Play
                            className="h-3.5 w-3.5 translate-x-[0.5px] fill-current"
                            aria-hidden="true"
                          />
                        </motion.span>
                      ) : (
                        <motion.span
                          key="pause"
                          initial={{ opacity: 0, scale: 0.25, filter: 'blur(4px)' }}
                          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                          exit={{ opacity: 0, scale: 0.25, filter: 'blur(4px)' }}
                          transition={{ type: 'spring', duration: 0.3, bounce: 0 }}
                          className="flex items-center justify-center"
                        >
                          <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
