import { isDoctorActivityAuthorizedEmail, UpdateDoctorActivityInputSchema } from '@parshlo/types';
import { NextResponse } from 'next/server';

import { deleteDoctorActivity, updateDoctorActivity } from '@/lib/api/doctor-activity';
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

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const session = await requireAuthorized();
  if (!session) return problem(403, 'FORBIDDEN', 'You do not have access to Doctor Activity.');

  const { id } = await context.params;
  const parsed = UpdateDoctorActivityInputSchema.safeParse(await req.json().catch(() => null));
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
    const updated = await updateDoctorActivity(session.accessToken, id, parsed.data);
    return NextResponse.json(updated);
  } catch (err) {
    if (err instanceof ApiError) return NextResponse.json(err.problem, { status: err.status });
    return problem(502, 'API_UNAVAILABLE', 'The Parshlo API is unavailable.');
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const session = await requireAuthorized();
  if (!session) return problem(403, 'FORBIDDEN', 'You do not have access to Doctor Activity.');

  const { id } = await context.params;
  try {
    await deleteDoctorActivity(session.accessToken, id);
    return new Response(null, { status: 204 });
  } catch (err) {
    if (err instanceof ApiError) return NextResponse.json(err.problem, { status: err.status });
    return problem(502, 'API_UNAVAILABLE', 'The Parshlo API is unavailable.');
  }
}
