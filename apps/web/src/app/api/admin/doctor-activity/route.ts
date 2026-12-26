import {
  CreateDoctorActivityInputSchema,
  DoctorActivityPeriod,
  DoctorDesignation,
  isDoctorActivityAuthorizedEmail,
} from '@parshlo/types';
import { NextResponse } from 'next/server';

import { createDoctorActivity, getDoctorActivityDashboard } from '@/lib/api/doctor-activity';
import { ApiError } from '@/lib/api-client';
import { getSession } from '@/lib/auth/session';

const ADMIN_ROLES = new Set(['ADMIN', 'SUPER_ADMIN', 'SALES_MANAGER']);

function problem(status: number, code: string, detail: string): Response {
  return NextResponse.json(
    { type: 'about:blank', title: status === 403 ? 'Forbidden' : 'Error', status, code, detail },
    { status },
  );
}

async function requireAuthorized(): Promise<Awaited<ReturnType<typeof getSession>>> {
  const session = await getSession();
  if (!session) return null;
  if (!session.user.roles.some((role) => ADMIN_ROLES.has(role))) return null;
  if (!isDoctorActivityAuthorizedEmail(session.user.email)) return null;
  return session;
}

export async function GET(req: Request): Promise<Response> {
  const session = await requireAuthorized();
  if (!session) return problem(403, 'FORBIDDEN', 'You do not have access to Doctor Activity.');

  const url = new URL(req.url);
  const periodRaw = url.searchParams.get('period');
  const designationRaw = url.searchParams.get('designation');
  const yearRaw = url.searchParams.get('year');
  const monthRaw = url.searchParams.get('month');
  const region = url.searchParams.get('region') ?? undefined;
  const q = url.searchParams.get('q') ?? undefined;

  const periodParsed = periodRaw ? DoctorActivityPeriod.safeParse(periodRaw) : null;
  const designationParsed = designationRaw ? DoctorDesignation.safeParse(designationRaw) : null;
  const year = yearRaw && /^\d{4}$/.test(yearRaw) ? Number(yearRaw) : undefined;
  const month = monthRaw && /^(?:[1-9]|1[0-2])$/.test(monthRaw) ? Number(monthRaw) : undefined;

  try {
    const data = await getDoctorActivityDashboard(session.accessToken, {
      period: periodParsed?.success ? periodParsed.data : undefined,
      designation: designationParsed?.success ? designationParsed.data : undefined,
      year,
      month,
      region,
      q,
    });
    return NextResponse.json(data);
  } catch (err) {
    if (err instanceof ApiError) return NextResponse.json(err.problem, { status: err.status });
    return problem(502, 'API_UNAVAILABLE', 'The Parshlo API is unavailable.');
  }
}

export async function POST(req: Request): Promise<Response> {
  const session = await requireAuthorized();
  if (!session) return problem(403, 'FORBIDDEN', 'You do not have access to Doctor Activity.');

  const parsed = CreateDoctorActivityInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      {
        type: 'about:blank',
        title: 'Validation failed',
        status: 400,
        code: 'VALIDATION_ERROR',
        detail: parsed.error.issues.map((issue) => issue.message).join('; '),
      },
      { status: 400 },
    );
  }

  try {
    const created = await createDoctorActivity(session.accessToken, parsed.data);
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    if (err instanceof ApiError) return NextResponse.json(err.problem, { status: err.status });
    return problem(502, 'API_UNAVAILABLE', 'The Parshlo API is unavailable.');
  }
}
