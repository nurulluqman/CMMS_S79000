import { Head, router } from '@inertiajs/react';
import {
    Filter,
    Pencil,
    Plus,
    RotateCcw,
    Search,
    UserX,
    Users,
} from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import { useCan } from '@/Components/Can';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    Badge,
    Button,
    Card,
    CodeBadge,
    EmptyState,
    LinkButton,
    PageHeader,
    Pagination,
    RowActionButton,
    RowActionLink,
    Select,
    Table,
    Td,
    Th,
} from '@/Components/ui';
import { usePage } from '@inertiajs/react';
import { PageProps, Paginated } from '@/types';

type UserRow = {
    id: number;
    name: string;
    email: string;
    employee_no: string | null;
    phone: string | null;
    yard: string | null;
    department: string | null;
    roles: string[];
    is_active: boolean;
    last_login_at: string | null;
};

export default function UsersIndex({
    users,
    filters,
    options,
}: {
    users: Paginated<UserRow>;
    filters: { search?: string; role?: string; active?: string };
    options: { roles: string[] };
}) {
    const can = useCan();
    const { auth } = usePage<PageProps>().props;
    const [form, setForm] = useState({
        search: filters.search ?? '',
        role: filters.role ?? '',
        active: filters.active ?? '',
    });

    const submit: FormEventHandler = (event) => {
        event.preventDefault();
        router.get('/settings/users', form, {
            preserveState: true,
            replace: true,
        });
    };

    const reset = () => {
        setForm({ search: '', role: '', active: '' });
        router.get(
            '/settings/users',
            {},
            { preserveState: true, replace: true },
        );
    };

    const deactivate = (user: UserRow) => {
        if (window.confirm(`Deactivate ${user.name}?`)) {
            router.delete(`/settings/users/${user.id}`, {
                preserveScroll: true,
            });
        }
    };

    return (
        <AuthenticatedLayout>
            <Head title="Users" />

            <PageHeader
                title="Users"
                description="Manage accounts, roles and yard assignments."
                actions={
                    can('settings.users.manage') ? (
                        <LinkButton
                            href="/settings/users/create"
                            variant="secondary"
                            size="sm"
                        >
                            <Plus className="h-4 w-4" />
                            Add user
                        </LinkButton>
                    ) : undefined
                }
            />

            <Card>
                <form
                    onSubmit={submit}
                    className="flex flex-wrap items-end gap-3 border-b border-slate-100 px-5 py-4"
                >
                    <div className="relative min-w-[220px] flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            value={form.search}
                            onChange={(event) =>
                                setForm((current) => ({
                                    ...current,
                                    search: event.target.value,
                                }))
                            }
                            placeholder="Search name, email or employee number"
                            className="block w-full rounded-lg border border-slate-400/80 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-500 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                        />
                    </div>
                    <Select
                        className="w-48"
                        value={form.role}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                role: event.target.value,
                            }))
                        }
                    >
                        <option value="">All roles</option>
                        {options.roles.map((role) => (
                            <option key={role} value={role}>
                                {role}
                            </option>
                        ))}
                    </Select>
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
                        <input
                            type="checkbox"
                            checked={form.active === '1'}
                            onChange={(event) =>
                                setForm((current) => ({
                                    ...current,
                                    active: event.target.checked ? '1' : '',
                                }))
                            }
                            className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                        />
                        Active only
                    </label>
                    <Button type="submit" variant="outline" size="sm">
                        <Filter className="h-3.5 w-3.5" />
                        Filter
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={reset}
                    >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reset
                    </Button>
                </form>

                {users.data.length === 0 ? (
                    <EmptyState
                        icon={Users}
                        title="No users found"
                        description="Adjust the filters or add a new user."
                    />
                ) : (
                    <>
                        <Table>
                            <thead>
                                <tr>
                                    <Th>User</Th>
                                    <Th>Employee no.</Th>
                                    <Th>Roles</Th>
                                    <Th>Yard / Department</Th>
                                    <Th>Status</Th>
                                    <Th>Last login</Th>
                                    <Th className="text-right">Actions</Th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {users.data.map((user) => (
                                    <tr
                                        key={user.id}
                                        className="hover:bg-slate-50/70"
                                    >
                                        <Td>
                                            <span className="block text-sm font-semibold text-slate-900">
                                                {user.name}
                                            </span>
                                            <span className="block text-xs text-slate-600">
                                                {user.email}
                                            </span>
                                        </Td>
                                        <Td>
                                            {user.employee_no ? (
                                                <CodeBadge tone="slate">
                                                    {user.employee_no}
                                                </CodeBadge>
                                            ) : (
                                                '—'
                                            )}
                                        </Td>
                                        <Td>
                                            <div className="flex flex-wrap gap-1">
                                                {user.roles.map((role) => (
                                                    <Badge
                                                        key={role}
                                                        tone="bg-teal-50 text-teal-700 ring-teal-600/20"
                                                    >
                                                        {role}
                                                    </Badge>
                                                ))}
                                            </div>
                                        </Td>
                                        <Td>
                                            <span className="block text-xs">
                                                {user.yard ?? '—'}
                                            </span>
                                            <span className="block text-xs text-slate-600">
                                                {user.department ?? ''}
                                            </span>
                                        </Td>
                                        <Td>
                                            <Badge
                                                tone={
                                                    user.is_active
                                                        ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                                                        : 'bg-slate-100 text-slate-500 ring-slate-400/20'
                                                }
                                            >
                                                {user.is_active
                                                    ? 'Active'
                                                    : 'Inactive'}
                                            </Badge>
                                        </Td>
                                        <Td>
                                            {user.last_login_at ?? 'Never'}
                                        </Td>
                                        <Td>
                                            <div className="flex items-center justify-end gap-1.5">
                                                {can(
                                                    'settings.users.manage',
                                                ) && (
                                                    <RowActionLink
                                                        href={`/settings/users/${user.id}/edit`}
                                                        tone="edit"
                                                        icon={Pencil}
                                                    >
                                                        Edit
                                                    </RowActionLink>
                                                )}
                                                {can(
                                                    'settings.users.manage',
                                                ) &&
                                                    user.is_active &&
                                                    auth.user?.id !==
                                                        user.id && (
                                                        <RowActionButton
                                                            tone="danger"
                                                            icon={UserX}
                                                            onClick={() =>
                                                                deactivate(user)
                                                            }
                                                        >
                                                            Deactivate
                                                        </RowActionButton>
                                                    )}
                                            </div>
                                        </Td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                        <Pagination
                            links={users.links}
                            from={users.from}
                            to={users.to}
                            total={users.total}
                        />
                    </>
                )}
            </Card>
        </AuthenticatedLayout>
    );
}
