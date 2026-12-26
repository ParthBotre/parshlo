import { isDoctorActivityAuthorizedEmail } from '@parshlo/types';

import type { NavSection } from '@/components/dashboard/dashboard-nav';

export function buildAdminNavSections(
  roles: readonly string[],
  userEmail?: string | null,
): NavSection[] {
  const isSuperAdmin = roles.includes('SUPER_ADMIN');
  const canManageProducts = roles.some((role) => role === 'ADMIN' || role === 'SUPER_ADMIN');
  const canAccessDoctorActivity = isDoctorActivityAuthorizedEmail(userEmail);

  const catalogItems = [
    { href: '/admin/buyers', label: 'Buyers', icon: 'buyers' as const },
    ...(canManageProducts
      ? [{ href: '/admin/products', label: 'Products', icon: 'products' as const }]
      : []),
  ];

  const financeItems = [
    { href: '/admin/finance/logistics', label: 'Logistics', icon: 'logistics' as const },
    ...(isSuperAdmin
      ? [{ href: '/admin/expenses', label: 'Expense Review', icon: 'expenses' as const }]
      : []),
  ];

  const teamItems = [
    ...(isSuperAdmin
      ? [
          { href: '/admin/hr', label: 'HR', icon: 'hr' as const },
          { href: '/admin/employees', label: 'Permissions', icon: 'employees' as const },
        ]
      : []),
    { href: '/admin/holidays', label: 'Holidays', icon: 'holidays' as const },
  ];

  return [
    {
      title: 'Overview',
      items: [{ href: '/admin', label: 'Analytics', icon: 'dashboard' }],
    },
    {
      title: 'Sales & Orders',
      items: [
        { href: '/admin/orders', label: 'Orders', icon: 'orders' },
        { href: '/admin/place-order', label: 'Place order', icon: 'place-order' },
        {
          href: '/admin/analytics/secondary-sales',
          label: 'Secondary Sales',
          icon: 'secondary-sales',
        },
        ...(canAccessDoctorActivity
          ? [
              {
                href: '/admin/doctor-activity',
                label: 'Doctor Activity',
                icon: 'doctor-activity' as const,
              },
            ]
          : []),
        { href: '/admin/kyc', label: 'KYC Queue', icon: 'kyc' },
      ],
    },
    {
      title: 'Catalog & Buyers',
      items: catalogItems,
    },
    {
      title: 'Finance & Ops',
      items: financeItems,
    },
    {
      title: 'Team & HR',
      items: teamItems,
    },
    {
      title: 'My Workspace',
      items: [
        { href: '/dashboard/reports', label: 'Work Reports', icon: 'reports' },
        { href: '/dashboard/salary-slips', label: 'Salary Slips', icon: 'salary' },
        { href: '/dashboard/expenses', label: 'My Expenses', icon: 'expenses' },
      ],
    },
  ];
}

export function primaryRoleLabel(roles: readonly string[]): string {
  if (roles.includes('SUPER_ADMIN')) return 'Super Admin';
  if (roles.includes('ADMIN')) return 'Admin';
  if (roles.includes('SALES_MANAGER')) return 'Sales Manager';
  return 'Member';
}

export function userInitials(fullName: string | null | undefined, email: string): string {
  const source = (fullName ?? '').trim() || email;
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}
