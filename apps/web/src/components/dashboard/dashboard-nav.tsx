'use client';

import {
  BadgeCheck,
  BarChart3,
  BriefcaseBusiness,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  IndianRupee,
  LayoutDashboard,
  Menu,
  type LucideIcon,
  Package,
  PackageSearch,
  ReceiptText,
  ShieldCheck,
  ScrollText,
  ShoppingCart,
  Stethoscope,
  Truck,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

import { cn } from '@/lib/utils';

// Icons must be resolved on the client. The parent server layout sends a
// JSON-serializable key, and we look up the actual lucide component here —
// passing function references across the RSC boundary is forbidden.
export type NavIconKey =
  | 'dashboard'
  | 'kyc'
  | 'orders'
  | 'buyers'
  | 'products'
  | 'catalog'
  | 'place-order'
  | 'logistics'
  | 'employees'
  | 'hr'
  | 'salary'
  | 'expenses'
  | 'reports'
  | 'holidays'
  | 'secondary-sales'
  | 'doctor-activity';

const ICONS: Record<NavIconKey, LucideIcon> = {
  dashboard: LayoutDashboard,
  kyc: BadgeCheck,
  orders: ScrollText,
  buyers: Users,
  products: Package,
  catalog: PackageSearch,
  'place-order': ShoppingCart,
  logistics: Truck,
  employees: ShieldCheck,
  hr: BriefcaseBusiness,
  salary: IndianRupee,
  expenses: ReceiptText,
  reports: ClipboardList,
  holidays: CalendarDays,
  'secondary-sales': BarChart3,
  'doctor-activity': Stethoscope,
};

export interface NavItem {
  href: string;
  label: string;
  icon: NavIconKey;
}

export interface NavSection {
  title: string;
  items: readonly NavItem[];
}

export function DashboardNav({
  items,
  sections,
}: {
  items?: readonly NavItem[];
  sections?: readonly NavSection[];
}): JSX.Element {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const normalizedSections: readonly NavSection[] =
    sections && sections.length > 0 ? sections : [{ title: '', items: items ?? [] }];
  const allItems = normalizedSections.flatMap((section) => section.items);

  const isActive = (item: NavItem): boolean =>
    item.href === '/admin' || item.href === '/dashboard'
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`);
  const activeItem = allItems.find(isActive);

  const renderLink = (item: NavItem, mode: 'mobile' | 'desktop'): JSX.Element => {
    const Icon = ICONS[item.icon];
    const active = isActive(item);
    return (
      <Link
        key={`${mode}-${item.href}`}
        href={item.href}
        aria-current={active ? 'page' : undefined}
        onClick={() => setMobileOpen(false)}
        className={cn(
          'group relative inline-flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150',
          active
            ? 'bg-primary/12 text-primary ring-primary/20 ring-1'
            : 'text-muted-foreground hover:bg-accent/70 hover:text-foreground',
        )}
      >
        {active ? (
          <span
            aria-hidden="true"
            className="bg-primary absolute inset-y-1.5 start-0 w-0.5 rounded-full"
          />
        ) : null}
        <Icon
          className={cn(
            'h-4 w-4 shrink-0 transition-colors duration-150',
            active ? 'text-primary' : 'text-muted-foreground/80 group-hover:text-foreground',
          )}
        />
        <span className="truncate">{item.label}</span>
      </Link>
    );
  };

  const renderSections = (mode: 'mobile' | 'desktop'): JSX.Element => (
    <div className="space-y-5">
      {normalizedSections.map((section, idx) => (
        <div key={`${mode}-${section.title || idx}`} className="space-y-1">
          {section.title ? (
            <p className="text-muted-foreground/80 px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider">
              {section.title}
            </p>
          ) : null}
          <div className="flex flex-col gap-0.5">
            {section.items.map((item) => renderLink(item, mode))}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <>
      <div className="md:hidden">
        <button
          type="button"
          aria-expanded={mobileOpen}
          className="border-border/70 bg-card/70 hover:bg-accent/50 flex h-11 w-full items-center justify-between rounded-xl border px-3.5 text-start text-sm font-medium backdrop-blur-sm transition-colors duration-150"
          onClick={() => setMobileOpen((open) => !open)}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <Menu className="text-muted-foreground h-4 w-4 shrink-0" />
            <span className="truncate">{activeItem?.label ?? 'Menu'}</span>
          </span>
          <ChevronDown
            className={cn(
              'text-muted-foreground h-4 w-4 shrink-0 motion-safe:transition-transform motion-safe:duration-150',
              mobileOpen ? 'rotate-180' : '',
            )}
          />
        </button>
        {mobileOpen ? (
          <nav
            aria-label="Console navigation"
            className="border-border/70 bg-popover/95 mt-2 max-h-[60dvh] overflow-y-auto overscroll-contain rounded-xl border p-3 shadow-lg backdrop-blur-xl"
          >
            {renderSections('mobile')}
          </nav>
        ) : null}
      </div>
      <nav aria-label="Console navigation" className="hidden md:block">
        {renderSections('desktop')}
      </nav>
    </>
  );
}
