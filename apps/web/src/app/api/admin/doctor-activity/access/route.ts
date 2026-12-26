import { GrantDoctorActivityAccessInputSchema } from '@parshlo/types';
import { NextResponse } from 'next/server';

import { grantDoctorActivityAccess } from '@/lib/api/doctor-activity';
import { ApiError } from '@/lib/api-client';
import { getSession } from '@/lib/auth/session';

const ADMIN_ROLES = new Set(['ADMIN', 'SUPER_ADMIN', 'SALES_MANAGER']);

function problem(status: number, code: string, detail: string): Response {
  return NextResponse.json(
    { type: 'about:blank', title: status === 403 ? 'Forbidden' : 'Error', status, code, detail },
    { status },
  );
}

export async function POST(req: Request): Promise<Response> {
  const session = await getSession();
  if (!session?.user.roles.some((role) => ADMIN_ROLES.has(role))) {
    return problem(403, 'FORBIDDEN', 'Only Parth Botre and Hemant Botre can manage access.');
  }

  const parsed = GrantDoctorActivityAccessInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return problem(400, 'VALIDATION_ERROR', 'Please select a valid team member.');
  }

  try {
    return NextResponse.json(
      await grantDoctorActivityAccess(session.accessToken, parsed.data.userId),
    );
  } catch (err) {
    if (err instanceof ApiError) return NextResponse.json(err.problem, { status: err.status });
    return problem(502, 'API_UNAVAILABLE', 'The Parshlo API is unavailable.');
  }
}
