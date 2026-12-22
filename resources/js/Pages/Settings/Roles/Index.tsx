import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, ShieldCheck, Users } from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import { useCan } from '@/Components/Can';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    Badge,
    Button,
    Card,
    CardHeader,
    Field,
    Input,
    Modal,
    PageHeader,
    RowActionLink,
    Table,
    Td,
    Th,
} from '@/Components/ui';

type RoleRow = {
    id: number;
    name: string;
    users_count: number;
    permissions_count: number;
    is_super_admin: boolean;
};

export default function RolesIndex({ roles }: { roles: RoleRow[] }) {
    const can = useCan();
    const [createOpen, setCreateOpen] = useState(false);
    const form = useForm({ name: '' });

    const submit = (event?: { preventDefault: () => void }) => {
        event?.preventDefault();
        form.post('/settings/roles', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                setCreateOpen(false);
            },
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Roles" />

            <PageHeader
                title="Roles"
                description="Role-based access control and permission sets."
                actions={
                    can('settings.roles.manage') ? (
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setCreateOpen(true)}
                        >
                            <Plus className="h-4 w-4" />
                            New role
                        </Button>
                    ) : undefined
                }
            />

            <Card>
                <CardHeader
                    title="System roles"
                    description="Eight MVP roles ship with the CMMS"
                />
                <Table>
                    <thead>
                        <tr>
                            <Th>Role</Th>
                            <Th>Users</Th>
                            <Th>Permissions</Th>
                            <Th>Type</Th>
                            <Th className="text-right">Actions</Th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {roles.map((role) => (
                            <tr key={role.id} className="hover:bg-slate-50/70">
                                <Td>
                                    <div className="flex items-center gap-2">
                                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700 ring-1 ring-inset ring-teal-100">
                                            <ShieldCheck
                                                className="h-4 w-4"
                                                aria-hidden="true"
                                            />
                                        </span>
                                        <span className="text-sm font-semibold text-slate-900">
                                            {role.name}
                                        </span>
                                    </div>
                                </Td>
                                <Td>
                                    <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                                        <Users className="h-3.5 w-3.5" />
                                        {role.users_count}
                                    </span>
                                </Td>
                                <Td>{role.permissions_count}</Td>
                                <Td>
                                    {role.is_super_admin ? (
                                        <Badge tone="bg-teal-50 text-teal-700 ring-teal-600/20">
                                            System
                                        </Badge>
                                    ) : (
                                        <Badge tone="bg-slate-100 text-slate-600 ring-slate-500/20">
                                            Custom
                                        </Badge>
                                    )}
                                </Td>
                                <Td>
                                    <div className="flex items-center justify-end gap-1">
                                        <RowActionLink
                                            href={`/settings/roles/${role.id}/edit`}
                                            tone="edit"
                                            icon={Pencil}
                                        >
                                            Edit permissions
                                        </RowActionLink>
                                    </div>
                                </Td>
                            </tr>
                        ))}
                    </tbody>
                </Table>
            </Card>

            <Modal
                open={createOpen}
                onClose={() => setCreateOpen(false)}
                title="Create role"
                description="Add a new role and configure permissions afterwards."
                footer={
                    <>
                        <Button
                            variant="outline"
                            onClick={() => setCreateOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button onClick={submit} disabled={form.processing}>
                            Create role
                        </Button>
                    </>
                }
            >
                <form onSubmit={submit} className="space-y-4">
                    <Field label="Role name" error={form.errors.name} required>
                        <Input
                            value={form.data.name}
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                            placeholder="Planner"
                        />
                    </Field>
                </form>
            </Modal>
        </AuthenticatedLayout>
    );
}
