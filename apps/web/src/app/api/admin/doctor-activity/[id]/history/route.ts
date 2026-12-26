import { isDoctorActivityAuthorizedEmail } from '@parshlo/types';
import { NextResponse } from 'next/server';

import { getDoctorActivityHistory } from '@/lib/api/doctor-activity';
import { ApiError } from '@/lib/api-client';
import { getSession } from '@/lib/auth/session';

const ADMIN_ROLES = new Set(['ADMIN', 'SUPER_ADMIN', 'SALES_MANAGER']);

function problem(status: number, code: string, detail: string): Response {
  return NextResponse.json(
    { type: 'about:blank', title: status === 403 ? 'Forbidden' : 'Error', status, code, detail },
    { status },
  );
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const session = await getSession();
  if (
    !session ||
    !session.user.roles.some((role) => ADMIN_ROLES.has(role)) ||
    !isDoctorActivityAuthorizedEmail(session.user.email)
  ) {
    return problem(403, 'FORBIDDEN', 'You do not have access to Doctor Activity.');
  }

  const { id } = await context.params;
  try {
    return NextResponse.json(await getDoctorActivityHistory(session.accessToken, id));
  } catch (err) {
    if (err instanceof ApiError) return NextResponse.json(err.problem, { status: err.status });
    return problem(502, 'API_UNAVAILABLE', 'The Parshlo API is unavailable.');
  }
}
