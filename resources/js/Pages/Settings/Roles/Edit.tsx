import { Head, useForm } from '@inertiajs/react';
import { Lock, Save } from 'lucide-react';
import { FormEventHandler } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    Badge,
    Button,
    Card,
    CardBody,
    CardHeader,
    LinkButton,
    PageHeader,
} from '@/Components/ui';
import { cn } from '@/lib/utils';

type PermissionGroup = {
    module: string;
    permissions: Array<{ id: number; name: string }>;
};

export default function EditRole({
    role,
    permissionGroups,
}: {
    role: {
        id: number;
        name: string;
        permissions: string[];
        is_super_admin: boolean;
    };
    permissionGroups: PermissionGroup[];
}) {
    const { data, setData, put, processing, errors } = useForm({
        permissions: role.permissions,
    });

    const submit: FormEventHandler = (event) => {
        event.preventDefault();
        put(`/settings/roles/${role.id}`);
    };

    const toggle = (permission: string) => {
        if (role.is_super_admin) return;

        setData(
            'permissions',
            data.permissions.includes(permission)
                ? data.permissions.filter((item) => item !== permission)
                : [...data.permissions, permission],
        );
    };

    const toggleGroup = (group: PermissionGroup) => {
        if (role.is_super_admin) return;

        const names = group.permissions.map((permission) => permission.name);
        const allSelected = names.every((name) =>
            data.permissions.includes(name),
        );

        setData(
            'permissions',
            allSelected
                ? data.permissions.filter((name) => !names.includes(name))
                : [...new Set([...data.permissions, ...names])],
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title={`Edit ${role.name}`} />

            <PageHeader
                title={`Edit ${role.name}`}
                description="Select the permissions granted to this role."
                backHref="/settings/roles"
                actions={
                    <LinkButton
                        href="/settings/roles"
                        variant="outline"
                        size="sm"
                    >
                        Cancel
                    </LinkButton>
                }
            />

            {role.is_super_admin && (
                <div className="mb-5 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
                    <Lock className="h-4 w-4 shrink-0" />
                    Chief Engineer always has every permission. This role cannot
                    be restricted.
                </div>
            )}

            <form onSubmit={submit} className="space-y-6">
                <div className="grid gap-4 lg:grid-cols-2">
                    {permissionGroups.map((group) => {
                        const names = group.permissions.map(
                            (permission) => permission.name,
                        );
                        const selectedCount = names.filter((name) =>
                            data.permissions.includes(name),
                        ).length;

                        return (
                            <Card key={group.module}>
                                <CardHeader
                                    title={group.module
                                        .replace(/_/g, ' ')
                                        .replace(/\b\w/g, (letter) =>
                                            letter.toUpperCase(),
                                        )}
                                    description={`${selectedCount} of ${names.length} selected`}
                                    action={
                                        <button
                                            type="button"
                                            onClick={() => toggleGroup(group)}
                                            disabled={role.is_super_admin}
                                            className="text-[11px] font-semibold text-teal-700 hover:text-teal-800 disabled:text-slate-400"
                                        >
                                            Toggle all
                                        </button>
                                    }
                                />
                                <CardBody className="grid gap-2 sm:grid-cols-2">
                                    {group.permissions.map((permission) => {
                                        const label = permission.name
                                            .split('.')
                                            .slice(1)
                                            .join('.')
                                            .replace(/_/g, ' ');

                                        return (
                                            <label
                                                key={permission.id}
                                                className={cn(
                                                    'flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs transition',
                                                    data.permissions.includes(
                                                        permission.name,
                                                    )
                                                        ? 'border-teal-200 bg-teal-50/60 text-teal-800'
                                                        : 'border-slate-200 text-slate-600 hover:bg-slate-50',
                                                    role.is_super_admin &&
                                                        'cursor-not-allowed opacity-70',
                                                )}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={data.permissions.includes(
                                                        permission.name,
                                                    )}
                                                    onChange={() =>
                                                        toggle(
                                                            permission.name,
                                                        )
                                                    }
                                                    disabled={
                                                        role.is_super_admin
                                                    }
                                                    className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                                                />
                                                <span className="capitalize">
                                                    {label || permission.name}
                                                </span>
                                            </label>
                                        );
                                    })}
                                </CardBody>
                            </Card>
                        );
                    })}
                </div>

                {errors.permissions && (
                    <p className="text-xs font-medium text-red-600">
                        {errors.permissions}
                    </p>
                )}

                <div className="flex items-center justify-between gap-2">
                    <Badge tone="bg-slate-100 text-slate-600 ring-slate-500/20">
                        {data.permissions.length} permissions selected
                    </Badge>
                    <div className="flex items-center gap-2">
                        <LinkButton href="/settings/roles" variant="outline">
                            Cancel
                        </LinkButton>
                        <Button
                            type="submit"
                            disabled={processing || role.is_super_admin}
                        >
                            <Save className="h-4 w-4" />
                            {processing ? 'Saving…' : 'Save permissions'}
                        </Button>
                    </div>
                </div>
            </form>
        </AuthenticatedLayout>
    );
}
