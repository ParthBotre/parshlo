import {
  DoctorActivityAccessMemberView,
  DoctorActivityAccessStatusView,
  DoctorActivityAuditView,
  DoctorActivityDashboardView,
  DoctorActivityEligibleUserView,
  DoctorActivityView,
  type CreateDoctorActivityInput,
  type DoctorActivityPeriod,
  type DoctorDesignation,
  type UpdateDoctorActivityInput,
} from '@parshlo/types';
import { z } from 'zod';

import { apiCall, type ApiCallOptions } from '../api-client';

const AuditListSchema = z.array(DoctorActivityAuditView);
const AccessListsSchema = z.object({
  accessMembers: z.array(DoctorActivityAccessMemberView),
  eligibleUsers: z.array(DoctorActivityEligibleUserView),
});

export interface DoctorActivityQuery {
  period?: DoctorActivityPeriod;
  year?: number;
  month?: number;
  region?: string;
  designation?: DoctorDesignation;
  q?: string;
}

export function getDoctorActivityAccessStatus(
  accessToken: string,
  options: Pick<ApiCallOptions, 'next' | 'cache' | 'baseUrl'> = {},
): Promise<DoctorActivityAccessStatusView> {
  return apiCall('/v1/admin/doctor-activity/me', DoctorActivityAccessStatusView, {
    method: 'GET',
    accessToken,
    cache: 'no-store',
    ...options,
  });
}

export function getDoctorActivityDashboard(
  accessToken: string,
  query: DoctorActivityQuery = {},
  options: Pick<ApiCallOptions, 'next' | 'cache' | 'baseUrl'> = {},
): Promise<DoctorActivityDashboardView> {
  const params = new URLSearchParams();
  if (query.period) params.set('period', query.period);
  if (query.year) params.set('year', String(query.year));
  if (query.month) params.set('month', String(query.month));
  if (query.region) params.set('region', query.region);
  if (query.designation) params.set('designation', query.designation);
  if (query.q) params.set('q', query.q);
  const qs = params.toString();

  return apiCall(`/v1/admin/doctor-activity${qs ? `?${qs}` : ''}`, DoctorActivityDashboardView, {
    method: 'GET',
    accessToken,
    cache: 'no-store',
    ...options,
  });
}

export function createDoctorActivity(
  accessToken: string,
  body: CreateDoctorActivityInput,
  options: Pick<ApiCallOptions, 'baseUrl'> = {},
): Promise<DoctorActivityView> {
  return apiCall('/v1/admin/doctor-activity', DoctorActivityView, {
    method: 'POST',
    accessToken,
    body,
    ...options,
  });
}

export function updateDoctorActivity(
  accessToken: string,
  id: string,
  body: UpdateDoctorActivityInput,
  options: Pick<ApiCallOptions, 'baseUrl'> = {},
): Promise<DoctorActivityView> {
  return apiCall(`/v1/admin/doctor-activity/${encodeURIComponent(id)}`, DoctorActivityView, {
    method: 'PATCH',
    accessToken,
    body,
    ...options,
  });
}

export function deleteDoctorActivity(
  accessToken: string,
  id: string,
  options: Pick<ApiCallOptions, 'baseUrl'> = {},
): Promise<void> {
  return apiCall(`/v1/admin/doctor-activity/${encodeURIComponent(id)}`, z.undefined(), {
    method: 'DELETE',
    accessToken,
    ...options,
  });
}

export function getDoctorActivityHistory(
  accessToken: string,
  id: string,
  options: Pick<ApiCallOptions, 'baseUrl'> = {},
): Promise<DoctorActivityAuditView[]> {
  return apiCall(`/v1/admin/doctor-activity/${encodeURIComponent(id)}/history`, AuditListSchema, {
    method: 'GET',
    accessToken,
    cache: 'no-store',
    ...options,
  });
}

export function grantDoctorActivityAccess(
  accessToken: string,
  userId: string,
  options: Pick<ApiCallOptions, 'baseUrl'> = {},
): Promise<z.infer<typeof AccessListsSchema>> {
  return apiCall('/v1/admin/doctor-activity/access', AccessListsSchema, {
    method: 'POST',
    accessToken,
    body: { userId },
    ...options,
  });
}

export function revokeDoctorActivityAccess(
  accessToken: string,
  userId: string,
  options: Pick<ApiCallOptions, 'baseUrl'> = {},
): Promise<z.infer<typeof AccessListsSchema>> {
  return apiCall(
    `/v1/admin/doctor-activity/access/${encodeURIComponent(userId)}`,
    AccessListsSchema,
    {
      method: 'DELETE',
      accessToken,
      ...options,
    },
  );
}
