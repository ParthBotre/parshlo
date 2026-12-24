'use client';

import { CheckCircle2, Eye, Minus, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { type AdminEmployee } from '@/lib/api/admin';
import { formatDateTimeIst } from '@/lib/format-datetime';

const ROLES = ['SALES_MANAGER', 'ADMIN', 'SUPER_ADMIN'] as const;
const STATUSES = ['APPROVED', 'SUSPENDED'] as const;

type AccessLevel = 'full' | 'limited' | 'none';

interface PermissionRow {
  label: string;
  note?: string;
  salesManager: AccessLevel;
  admin: AccessLevel;
  superAdmin: AccessLevel;
}

interface PermissionCategory {
  title: string;
  rows: readonly PermissionRow[];
}

const ROLE_SUMMARIES = [
  {
    role: 'SALES_MANAGER',
    title: 'Sales Manager',
    badgeVariant: 'secondary' as const,
    summary:
      'Day-to-day sales and field access. Can view analytics, buyers, orders, and logistics, place orders on behalf of buyers, and use their own workspace.',
    restrictions:
      'Cannot approve KYC, edit/delete orders or buyers, manage products/logistics, or access HR, expense review, or permissions.',
  },
  {
    role: 'ADMIN',
    title: 'Admin',
    badgeVariant: 'warning' as const,
    summary:
      'Full operations, catalog, and logistics access. Everything a Sales Manager can do, plus KYC approvals, order/buyer CRUD, product & image management, and courier reconciliation.',
    restrictions:
      'Cannot edit rates on approved orders, access HR or expense review, manage holidays/leave approvals, or change employee roles.',
  },
  {
    role: 'SUPER_ADMIN',
    title: 'Super Admin',
    badgeVariant: 'success' as const,
    summary:
      'Unrestricted owner access across the entire console — operations, approved-order rate overrides, HR, payroll/salary slips, expense review, holidays, secondary sales setup, and employee permissions.',
    restrictions: 'All role changes and suspensions are logged in the audit trail.',
  },
] as const;

const PERMISSION_CATEGORIES: readonly PermissionCategory[] = [
  {
    title: 'Overview & Analytics',
    rows: [
      {
        label: 'View dashboard analytics & city/product sales',
        salesManager: 'full',
        admin: 'full',
        superAdmin: 'full',
      },
      {
        label: 'View secondary sales reports',
        note: 'Editing entries depends on assigned secondary-sales editors',
        salesManager: 'limited',
        admin: 'limited',
        superAdmin: 'full',
      },
      {
        label: 'Manage secondary sales editors & tracked stockists',
        salesManager: 'none',
        admin: 'none',
        superAdmin: 'full',
      },
    ],
  },
  {
    title: 'Sales & Orders',
    rows: [
      {
        label: 'View all orders & place orders for buyers',
        salesManager: 'full',
        admin: 'full',
        superAdmin: 'full',
      },
      {
        label: 'Upload & download courier receipts',
        salesManager: 'full',
        admin: 'full',
        superAdmin: 'full',
      },
      {
        label: 'Edit, approve, cancel, delete orders & update tracking',
        salesManager: 'none',
        admin: 'full',
        superAdmin: 'full',
      },
      {
        label: 'Edit item rates on approved orders',
        salesManager: 'none',
        admin: 'none',
        superAdmin: 'full',
      },
    ],
  },
  {
    title: 'KYC & Buyers',
    rows: [
      {
        label: 'View pending KYC queue & buyer directory',
        salesManager: 'limited',
        admin: 'full',
        superAdmin: 'full',
      },
      {
        label: 'Approve or reject buyer KYC applications',
        salesManager: 'none',
        admin: 'full',
        superAdmin: 'full',
      },
      {
        label: 'Create, edit, or delete buyer accounts',
        salesManager: 'none',
        admin: 'full',
        superAdmin: 'full',
      },
    ],
  },
  {
    title: 'Catalog & Media',
    rows: [
      {
        label: 'View buyer/public product catalog',
        salesManager: 'full',
        admin: 'full',
        superAdmin: 'full',
      },
      {
        label: 'Create, edit & retire products and Rate A/B pricing',
        salesManager: 'none',
        admin: 'full',
        superAdmin: 'full',
      },
      {
        label: 'Upload & delete R2 product images',
        salesManager: 'none',
        admin: 'full',
        superAdmin: 'full',
      },
    ],
  },
  {
    title: 'Finance & Logistics',
    rows: [
      {
        label: 'View couriers, consignments & monthly statements',
        salesManager: 'limited',
        admin: 'full',
        superAdmin: 'full',
      },
      {
        label: 'Create/edit couriers, consignments & reconcile statements',
        salesManager: 'none',
        admin: 'full',
        superAdmin: 'full',
      },
      {
        label: 'Review & approve employee expenses',
        salesManager: 'none',
        admin: 'none',
        superAdmin: 'full',
      },
    ],
  },
  {
    title: 'Team, HR & Workspace',
    rows: [
      {
        label: 'My workspace (own work reports, salary slips, expenses)',
        salesManager: 'full',
        admin: 'full',
        superAdmin: 'full',
      },
      {
        label: 'View company holidays & submit own leave requests',
        salesManager: 'limited',
        admin: 'limited',
        superAdmin: 'full',
      },
      {
        label: 'Manage company holidays & approve/reject leave',
        salesManager: 'none',
        admin: 'none',
        superAdmin: 'full',
      },
      {
        label: 'Full HR (records, documents, email letters, salary slips, team work logs)',
        salesManager: 'none',
        admin: 'none',
        superAdmin: 'full',
      },
      {
        label: 'Manage employee roles, additions & suspensions',
        salesManager: 'none',
        admin: 'none',
        superAdmin: 'full',
      },
    ],
  },
];

function AccessCell({ level }: { level: AccessLevel }): JSX.Element {
  if (level === 'full') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        Full
      </span>
    );
  }
  if (level === 'limited') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300">
        <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
        View / Own
      </span>
    );
  }
  return (
    <span className="text-muted-foreground/70 inline-flex items-center gap-1.5 text-xs">
      <Minus className="h-4 w-4 shrink-0" aria-hidden="true" />
      None
    </span>
  );
}

function readProblem(json: unknown, fallback: string): string {
  if (json && typeof json === 'object' && 'detail' in json) {
    const detail = (json as { detail?: unknown }).detail;
    if (typeof detail === 'string') return detail;
  }
  return fallback;
}

export function EmployeeManagement({
  employees: initialEmployees,
}: {
  employees: AdminEmployee[];
}): JSX.Element {
  const [employees, setEmployees] = useState(initialEmployees);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [createValues, setCreateValues] = useState({
    fullName: '',
    email: '',
    role: 'SALES_MANAGER',
  });

  async function createEmployee(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setMessage(null);
    setError(null);
    const res = await fetch('/api/admin/employees', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...createValues, accountStatus: 'APPROVED' }),
    });
    const json: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      setError(readProblem(json, 'Could not add employee.'));
      return;
    }
    const employee = json as AdminEmployee;
    setEmployees((current) => [employee, ...current]);
    setCreateValues({ fullName: '', email: '', role: 'SALES_MANAGER' });
    setMessage('Employee added. They can sign in with Auth0 using the same email.');
  }

  async function updateEmployee(
    id: string,
    body: {
      fullName?: string;
      role?: string;
      accountStatus?: string;
      suspensionReason?: string | null;
    },
  ): Promise<void> {
    setMessage(null);
    setError(null);
    const res = await fetch(`/api/admin/employees/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      setError(readProblem(json, 'Could not update employee.'));
      return;
    }
    const updated = json as AdminEmployee;
    setEmployees((current) =>
      current.map((employee) => (employee.id === updated.id ? updated : employee)),
    );
    setMessage('Employee access updated and audited.');
  }

  return (
    <div className="space-y-6">
      {/* Add Employee */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2.5">
            <div className="bg-primary/12 text-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
              <UserPlus className="h-[18px] w-[18px]" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-base">Add employee</CardTitle>
              <CardDescription className="text-xs">
                Pre-approve an employee by email and assign their access level below.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_190px_120px]"
            onSubmit={(event) => {
              void createEmployee(event);
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="employee-name">Full name</Label>
              <Input
                id="employee-name"
                value={createValues.fullName}
                onChange={(event) =>
                  setCreateValues((current) => ({ ...current, fullName: event.target.value }))
                }
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="employee-email">Email</Label>
              <Input
                id="employee-email"
                type="email"
                value={createValues.email}
                onChange={(event) =>
                  setCreateValues((current) => ({ ...current, email: event.target.value }))
                }
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="employee-role">Role</Label>
              <select
                id="employee-role"
                className="border-input bg-background h-10 w-full rounded-lg border px-3 text-sm"
                value={createValues.role}
                onChange={(event) =>
                  setCreateValues((current) => ({ ...current, role: event.target.value }))
                }
              >
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <Button type="submit" className="w-full">
                Add
              </Button>
            </div>
          </form>
          {error ? (
            <p className="text-destructive mt-3 text-sm" role="alert">
              {error}
            </p>
          ) : null}
          {message ? (
            <p className="mt-3 text-sm text-emerald-700 dark:text-emerald-300" role="status">
              {message}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {/* Current Employees Table */}
      <Card className="min-w-0 overflow-hidden">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2.5">
            <div className="bg-secondary text-foreground/80 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
              <Users className="h-[18px] w-[18px]" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-base">Team members</CardTitle>
              <CardDescription className="text-xs tabular-nums">
                {employees.length} {employees.length === 1 ? 'employee' : 'employees'} with console
                access
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="border-border/60 overflow-x-auto border-t">
            <table className="w-full min-w-[820px] text-start text-sm">
              <thead className="bg-secondary/40 text-muted-foreground text-[11px] font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3 text-start">Employee</th>
                  <th className="px-4 py-3 text-start">Role</th>
                  <th className="px-4 py-3 text-start">Status</th>
                  <th className="px-4 py-3 text-start">Last login</th>
                  <th className="px-5 py-3 text-end">Action</th>
                </tr>
              </thead>
              <tbody className="divide-border/50 divide-y">
                {employees.map((employee) => (
                  <EmployeeRow key={employee.id} employee={employee} onSave={updateEmployee} />
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Access Levels & Permissions Guide */}
      <Card className="min-w-0 overflow-hidden">
        <CardHeader className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="bg-primary/12 text-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
              </div>
              <div>
                <CardTitle className="text-base">Access levels &amp; permissions guide</CardTitle>
                <CardDescription className="text-xs">
                  Exact permissions enforced across the API and admin console for each role.
                </CardDescription>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <AccessCell level="full" />
              <AccessCell level="limited" />
              <AccessCell level="none" />
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {ROLE_SUMMARIES.map((item) => (
              <div
                key={item.role}
                className="border-border/60 bg-background/45 flex flex-col gap-2 rounded-xl border p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-sm font-semibold">{item.title}</p>
                  <Badge variant={item.badgeVariant} className="text-[10px]">
                    {item.role}
                  </Badge>
                </div>
                <p className="text-muted-foreground text-xs leading-relaxed">{item.summary}</p>
                <p className="text-muted-foreground/85 border-border/40 mt-auto border-t pt-2 text-[11px] leading-relaxed">
                  {item.restrictions}
                </p>
              </div>
            ))}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="border-border/60 overflow-x-auto border-t">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="bg-secondary/40 text-muted-foreground text-[11px] font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3 text-start">Category / Permission</th>
                  <th className="w-36 px-4 py-3 text-start">Sales Manager</th>
                  <th className="w-32 px-4 py-3 text-start">Admin</th>
                  <th className="w-36 px-5 py-3 text-start">Super Admin</th>
                </tr>
              </thead>
              <tbody className="divide-border/50 divide-y">
                {PERMISSION_CATEGORIES.map((category) => (
                  <CategoryRows key={category.title} category={category} />
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function CategoryRows({ category }: { category: PermissionCategory }): JSX.Element {
  return (
    <>
      <tr className="bg-secondary/25">
        <td
          colSpan={4}
          className="text-primary px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.12em]"
        >
          {category.title}
        </td>
      </tr>
      {category.rows.map((row) => (
        <tr key={row.label} className="hover:bg-accent/25 transition-colors duration-150">
          <td className="px-5 py-3">
            <p className="font-medium leading-snug">{row.label}</p>
            {row.note ? <p className="text-muted-foreground mt-0.5 text-xs">{row.note}</p> : null}
          </td>
          <td className="px-4 py-3">
            <AccessCell level={row.salesManager} />
          </td>
          <td className="px-4 py-3">
            <AccessCell level={row.admin} />
          </td>
          <td className="px-5 py-3">
            <AccessCell level={row.superAdmin} />
          </td>
        </tr>
      ))}
    </>
  );
}

function EmployeeRow({
  employee,
  onSave,
}: {
  employee: AdminEmployee;
  onSave: (
    id: string,
    body: {
      fullName?: string;
      role?: string;
      accountStatus?: string;
      suspensionReason?: string | null;
    },
  ) => Promise<void>;
}): JSX.Element {
  const [role, setRole] = useState(employee.primaryRole);
  const [status, setStatus] = useState(employee.accountStatus);
  const [reason, setReason] = useState(employee.suspensionReason ?? '');
  const lastLogin = employee.lastLoginAt ? formatDateTimeIst(employee.lastLoginAt) : 'Never';

  return (
    <tr className="hover:bg-accent/25 transition-colors duration-150">
      <td className="px-5 py-3.5">
        <p className="font-medium">{employee.fullName}</p>
        <p className="text-muted-foreground text-xs">{employee.email}</p>
      </td>
      <td className="px-4 py-3.5">
        <select
          className="border-input bg-background h-9 rounded-lg border px-2.5 text-sm"
          value={role}
          onChange={(event) => setRole(event.target.value as AdminEmployee['primaryRole'])}
        >
          {ROLES.map((item) => (
            <option key={item} value={item}>
              {item.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
      </td>
      <td className="px-4 py-3.5">
        <div className="space-y-2">
          <select
            className="border-input bg-background h-9 rounded-lg border px-2.5 text-sm"
            value={status}
            onChange={(event) => setStatus(event.target.value as AdminEmployee['accountStatus'])}
          >
            {STATUSES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          {status === 'SUSPENDED' ? (
            <Input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Suspension reason"
            />
          ) : null}
        </div>
      </td>
      <td className="text-muted-foreground whitespace-nowrap px-4 py-3.5 text-xs tabular-nums">
        {lastLogin}
      </td>
      <td className="px-5 py-3.5 text-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            void onSave(employee.id, {
              role,
              accountStatus: status,
              suspensionReason: status === 'SUSPENDED' ? reason : null,
            })
          }
        >
          Save
        </Button>
      </td>
    </tr>
  );
}
