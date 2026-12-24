import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Info,
  type LucideIcon,
  ShieldAlert,
} from 'lucide-react';
import Link from 'next/link';

import type { ReactNode } from 'react';

import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  actions,
  backHref,
  backLabel,
  badge,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  backHref?: string;
  backLabel?: string;
  badge?: ReactNode;
}): JSX.Element {
  return (
    <div className="border-border/60 space-y-3 border-b pb-5">
      {backHref ? (
        <Link
          href={backHref}
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-xs font-medium transition-colors duration-150"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {backLabel ?? 'Back'}
        </Link>
      ) : null}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          {eyebrow ? (
            <p className="text-primary text-[11px] font-semibold uppercase tracking-[0.14em]">
              {eyebrow}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              {title}
            </h1>
            {badge}
          </div>
          {description ? (
            <p className="text-muted-foreground max-w-2xl text-sm leading-relaxed">{description}</p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </div>
  );
}

export function AdminStatCard({
  icon: Icon,
  label,
  value,
  hint,
  href,
  tone = 'primary',
}: {
  icon: LucideIcon;
  label: string;
  value: number | string;
  hint?: string;
  href?: string;
  tone?: 'primary' | 'warning' | 'neutral';
}): JSX.Element {
  const iconToneClass =
    tone === 'warning'
      ? 'bg-amber-500/12 text-amber-600 dark:text-amber-300'
      : tone === 'neutral'
        ? 'bg-secondary text-foreground/80'
        : 'bg-primary/12 text-primary';

  const body = (
    <Card
      className={cn(
        'h-full transition-colors duration-150',
        href
          ? 'group-hover:border-primary/40 group-focus-visible:ring-ring group-focus-visible:ring-2'
          : '',
      )}
    >
      <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
              iconToneClass,
            )}
          >
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
          </div>
          {href ? (
            <ArrowUpRight
              className="text-muted-foreground/50 group-hover:text-primary h-4 w-4 shrink-0 motion-safe:transition-transform motion-safe:duration-150 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          ) : null}
        </div>
        <div className="min-w-0">
          <p className="text-muted-foreground text-[11px] font-semibold uppercase tracking-wider">
            {label}
          </p>
          <p className="font-display mt-1 truncate text-2xl font-semibold tabular-nums tracking-tight">
            {value}
          </p>
          {hint ? <p className="text-muted-foreground mt-1 text-xs">{hint}</p> : null}
        </div>
      </CardContent>
    </Card>
  );

  if (!href) return body;

  return (
    <Link href={href} className="group block h-full focus-visible:outline-none">
      {body}
    </Link>
  );
}

export function AdminNotice({
  tone = 'warning',
  title,
  children,
}: {
  tone?: 'warning' | 'error' | 'info';
  title?: string;
  children: ReactNode;
}): JSX.Element {
  const styles =
    tone === 'error'
      ? {
          box: 'border-destructive/35 bg-destructive/10 text-red-800 dark:text-red-200',
          icon: ShieldAlert,
        }
      : tone === 'info'
        ? {
            box: 'border-primary/30 bg-primary/10 text-foreground',
            icon: Info,
          }
        : {
            box: 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-200',
            icon: AlertTriangle,
          };

  const Icon = styles.icon;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('flex items-start gap-3 rounded-xl border p-4 text-sm', styles.box)}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 space-y-0.5">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className="text-sm opacity-95">{children}</div>
      </div>
    </div>
  );
}

export function AdminEmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact = false,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  compact?: boolean;
}): JSX.Element {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        compact ? 'px-6 py-10' : 'px-6 py-14',
      )}
    >
      <div className="bg-secondary/70 text-muted-foreground flex h-11 w-11 items-center justify-center rounded-2xl">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="mt-3 text-sm font-semibold">{title}</p>
      {description ? (
        <p className="text-muted-foreground mt-1 max-w-sm text-xs leading-relaxed">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
