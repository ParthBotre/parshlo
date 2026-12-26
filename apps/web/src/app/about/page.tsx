import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  FileCheck2,
  Globe2,
  Layers,
  MapPin,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { type Metadata } from 'next';
import Link from 'next/link';

import { buildCanonicalUrl } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'About Parshlo',
  description: 'Learn about Parshlo, its pharmaceutical portfolio, and its B2B partner platform.',
  alternates: { canonical: buildCanonicalUrl('/about') },
};

const STATS = [
  { value: '23', label: 'Years in the pharma industry' },
  { value: '100', label: 'Verified B2B partners' },
] as const;

const CONCEPTS = [
  {
    prefix: 'PAR',
    meaning: 'Parenthood, Pregnancy, Protection',
    body: 'Core aspects of gynaecology and maternal care.',
  },
  {
    prefix: 'SH',
    meaning: 'She, Shield, Support',
    body: "Focused on women's health and everyday wellness.",
  },
  {
    prefix: 'LO',
    meaning: 'Love, Longevity, Life',
    body: 'Consistent care across every stage of life.',
  },
] as const;

const PARTNERS = [
  { icon: Truck, label: 'Distributors', detail: 'Regional & state supply networks' },
  { icon: Building2, label: 'Stockists', detail: 'Authorized wholesale stock points' },
  { icon: Activity, label: 'Chemists', detail: 'Licensed retail & clinical pharmacies' },
  { icon: Globe2, label: 'Wholesalers', detail: 'High-volume repeat fulfillment' },
] as const;

const PILLARS = [
  {
    icon: Layers,
    title: 'Focused therapeutic portfolio',
    body: 'A curated range spanning gynaecology, bone & joint care, nutrition, and everyday clinical demand.',
  },
  {
    icon: FileCheck2,
    title: 'Transparent SKU records',
    body: 'Every product profile lists composition, dosage form, pack format, and prescription status upfront.',
  },
  {
    icon: Sparkles,
    title: 'Frictionless digital ordering',
    body: 'Approved partners review stock and place compliant wholesale orders without spreadsheets or back-and-forth calls.',
  },
  {
    icon: MapPin,
    title: 'Pan-India reach from Pune',
    body: 'Coordinated dispatch operations serving verified medical partners across India from Pune, Maharashtra.',
  },
] as const;

export default function AboutPage(): JSX.Element {
  return (
    <div>
      {/* Editorial Hero */}
      <section className="relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_50%_0%,#ffffff_0%,#eef5f0_56%,#dfebe4_100%)] text-[#11241e] dark:bg-[radial-gradient(ellipse_at_50%_0%,#102b23_0%,#07110e_58%,#040907_100%)] dark:text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-full bg-[radial-gradient(circle_at_82%_20%,rgba(23,107,86,0.14),transparent_48%)] dark:bg-[radial-gradient(circle_at_82%_20%,rgba(45,212,191,0.14),transparent_48%)]"
        />
        <div className="container relative grid gap-10 py-16 md:grid-cols-[1.15fr_0.85fr] md:items-center md:gap-14 md:py-24">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#176b56] dark:text-teal-300">
              About Parshlo
            </p>
            <h1 className="font-display mt-4 text-balance text-4xl font-semibold leading-[1.03] tracking-[-0.045em] sm:text-5xl md:text-6xl">
              Care through every stage.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-[#495f55] sm:text-lg sm:leading-8 dark:text-slate-300">
              Parshlo is a vertically integrated pharmaceutical company supplying quality
              formulations to hospitals, distributors, stockists, and pharmacies across India since
              2024.
            </p>
            <p className="mt-3 max-w-xl text-sm leading-7 text-[#556b61] sm:text-base dark:text-slate-400">
              Our B2B platform pairs clear product records with compliant wholesale ordering —
              replacing spreadsheets, paper chasing, and manual follow-ups.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/products"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#176b56] px-6 text-sm font-medium text-white transition-[background-color,transform] duration-150 ease-out hover:bg-[#10513f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b56] active:scale-[0.96] dark:bg-teal-300 dark:text-[#0b1513] dark:hover:bg-teal-200 dark:focus-visible:outline-teal-300"
              >
                Explore products <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/certifications"
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[#176b56] hover:underline focus-visible:rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current dark:text-teal-200"
              >
                View certifications <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-black/10 bg-white/75 p-6 shadow-[0_24px_55px_-28px_rgba(16,65,52,0.28)] backdrop-blur-md sm:p-8 dark:border-white/15 dark:bg-white/[0.06]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#176b56] dark:text-teal-300">
              At a glance
            </p>
            <dl className="mt-5 divide-y divide-black/[0.07] text-sm dark:divide-white/10">
              <div className="flex items-baseline justify-between gap-4 py-3.5 first:pt-0">
                <dt className="text-muted-foreground">Headquarters</dt>
                <dd className="text-right font-medium">Pune, Maharashtra</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-3.5">
                <dt className="text-muted-foreground">Model</dt>
                <dd className="text-right font-medium">Strictly B2B Wholesale</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-3.5">
                <dt className="text-muted-foreground">Core Focus</dt>
                <dd className="text-right font-medium">
                  Gynaecology, Orthopaedics &amp; Clinical Wellness
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-3.5 last:pb-0">
                <dt className="text-muted-foreground">Compliance</dt>
                <dd className="text-right font-medium">GSTIN · FSSAI · Drug License</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Key Metrics */}
      <section className="border-border/60 bg-background border-b">
        <div className="md:divide-border/60 container grid grid-cols-2 gap-y-8 py-12 md:divide-x md:py-14">
          {STATS.map((stat, index) => (
            <div key={stat.label} className={index > 0 ? 'md:pl-8' : ''}>
              <p className="font-display text-4xl font-semibold tabular-nums tracking-[-0.05em] text-[#176b56] md:text-5xl dark:text-teal-300">
                {stat.value}
              </p>
              <p className="text-muted-foreground mt-2 text-sm leading-5">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Name Etymology: PAR - SH - LO */}
      <section className="container grid gap-10 py-16 md:grid-cols-[0.82fr_1.18fr] md:items-start md:gap-12 md:py-24">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#176b56] dark:text-teal-300">
            The meaning behind our name
          </p>
          <h2 className="font-display mt-3 text-balance text-3xl font-semibold tracking-[-0.04em] sm:text-4xl md:text-5xl">
            PARSHLO represents care.
          </h2>
          <p className="text-muted-foreground mt-4 max-w-md text-sm leading-7 sm:text-base">
            Every syllable reflects our commitment to protecting and supporting women and families
            with dependable formulations.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {CONCEPTS.map((concept) => (
            <div
              key={concept.prefix}
              className="flex flex-col rounded-[1.5rem] border border-black/[0.08] bg-[#f7faf8] p-6 dark:border-white/10 dark:bg-[#111c19]"
            >
              <span className="font-display text-3xl font-semibold tracking-tight text-[#176b56] sm:text-4xl dark:text-teal-300">
                {concept.prefix}
              </span>
              <h3 className="mt-5 text-sm font-semibold leading-snug">{concept.meaning}</h3>
              <p className="text-muted-foreground mt-2 text-sm leading-6">{concept.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Partner Network & Platform Pillars */}
      <section className="border-border/60 border-y bg-[#f5f8f6] dark:bg-[#0d1714]">
        <div className="container grid gap-14 py-16 md:py-24 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#176b56] dark:text-teal-300">
              Who we work with
            </p>
            <h2 className="font-display mt-3 text-balance text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
              Built for pharma partners.
            </h2>
            <p className="text-muted-foreground mt-4 max-w-lg text-sm leading-7 sm:text-base">
              Our public catalog makes formulation review open and effortless, while wholesale
              pricing and ordering remain dedicated to KYC-verified B2B accounts.
            </p>

            <div className="mt-8 grid gap-3.5 sm:grid-cols-2">
              {PARTNERS.map((partner) => (
                <div
                  key={partner.label}
                  className="flex items-start gap-3.5 rounded-2xl border border-black/[0.07] bg-white p-4 dark:border-white/10 dark:bg-[#13201c]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#176b56]/10 text-[#176b56] dark:bg-teal-300/10 dark:text-teal-300">
                    <partner.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-medium leading-tight">{partner.label}</p>
                    <p className="text-muted-foreground mt-1 text-xs leading-5">{partner.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#176b56] dark:text-teal-300">
              How the platform works
            </p>
            <h2 className="font-display mt-3 text-balance text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
              Clear information. Confident review.
            </h2>

            <div className="mt-8 space-y-5">
              {PILLARS.map((pillar) => (
                <div
                  key={pillar.title}
                  className="flex items-start gap-4 rounded-2xl border border-black/[0.06] bg-white/80 p-4 dark:border-white/10 dark:bg-[#13201c]/80"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#176b56]/10 text-[#176b56] dark:bg-teal-300/10 dark:text-teal-300">
                    <pillar.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-display text-base font-semibold">{pillar.title}</h3>
                    <p className="text-muted-foreground mt-1 text-sm leading-6">{pillar.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Compliance & Quality */}
      <section className="container py-16 md:py-24">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-[1.75rem] border border-black/[0.08] bg-[#f7faf8] p-7 sm:p-8 dark:border-white/10 dark:bg-[#111c19]">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#176b56]/10 text-[#176b56] dark:bg-teal-300/10 dark:text-teal-300">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display mt-5 text-2xl font-semibold tracking-[-0.03em]">
              Compliance first
            </h2>
            <p className="text-muted-foreground mt-3 text-sm leading-7 sm:text-base">
              Every B2B account is verified against GSTIN, state drug license, and pharmacy
              registration before wholesale pricing is unlocked, with full audit trails on orders.
            </p>
            <Link
              href="/certifications"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#176b56] hover:underline dark:text-teal-300"
            >
              Inspect licenses &amp; registrations{' '}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="rounded-[1.75rem] border border-black/[0.08] bg-[#f7faf8] p-7 sm:p-8 dark:border-white/10 dark:bg-[#111c19]">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#176b56]/10 text-[#176b56] dark:bg-teal-300/10 dark:text-teal-300">
              <BadgeCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display mt-5 text-2xl font-semibold tracking-[-0.03em]">
              Certified quality
            </h2>
            <p className="text-muted-foreground mt-3 text-sm leading-7 sm:text-base">
              An accountable supply chain built around batch traceability from formulation through
              final dispatch, backed by our dedicated team.
            </p>
            <Link
              href="/people"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#176b56] hover:underline dark:text-teal-300"
            >
              Meet the Parshlo team <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Bottom Portfolio CTA */}
      <section className="bg-[#eaf1eb] px-4 py-16 text-center sm:py-20 dark:bg-[#10211a]">
        <div className="container mx-auto max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#176b56] dark:text-teal-300">
            The Parshlo portfolio
          </p>
          <h2 className="font-display mt-3 text-balance text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
            Our product range is where the partnership starts.
          </h2>
          <p className="text-muted-foreground mt-3 text-sm leading-7 sm:text-base">
            Explore active formulations in our 3D spotlight or full catalog, then sign in when you
            are ready to order.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-6">
            <Link
              href="/products"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#176b56] px-6 text-sm font-medium text-white transition-[background-color,transform] duration-150 ease-out hover:bg-[#10513f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b56] active:scale-[0.96] dark:bg-teal-300 dark:text-[#0b1513] dark:hover:bg-teal-200 dark:focus-visible:outline-teal-300"
            >
              Browse products <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/home"
              className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#176b56] hover:underline dark:text-teal-200"
            >
              View 3D Spotlight <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
