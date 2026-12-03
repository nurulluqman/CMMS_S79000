import { Head } from '@inertiajs/react';
import UserForm from '@/Components/forms/UserForm';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageHeader } from '@/Components/ui';
import { LookupOption } from '@/types';

type User = {
    id: number;
    name: string;
    email: string;
    employee_no: string | null;
    phone: string | null;
    yard_id: number | null;
    department_id: number | null;
    is_active: boolean;
    roles: Array<{ name: string }>;
};

export default function EditUser({
    user,
    options,
}: {
    user: User;
    options: {
        roles: string[];
        yards: LookupOption[];
        departments: LookupOption[];
    };
}) {
    return (
        <AuthenticatedLayout>
            <Head title={`Edit ${user.name}`} />

            <PageHeader
                title={`Edit ${user.name}`}
                description={user.email}
                backHref="/settings/users"
            />

            <UserForm
                user={{
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    employee_no: user.employee_no,
                    phone: user.phone,
                    yard_id: user.yard_id,
                    department_id: user.department_id,
                    roles: user.roles.map((role) => role.name),
                    is_active: user.is_active,
                }}
                options={options}
                cancelHref="/settings/users"
            />
        </AuthenticatedLayout>
    );
}
