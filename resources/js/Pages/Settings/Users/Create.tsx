import { Head } from '@inertiajs/react';
import UserForm from '@/Components/forms/UserForm';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageHeader } from '@/Components/ui';
import { LookupOption } from '@/types';

export default function CreateUser({
    options,
}: {
    options: {
        roles: string[];
        yards: LookupOption[];
        departments: LookupOption[];
    };
}) {
    return (
        <AuthenticatedLayout>
            <Head title="Add user" />

            <PageHeader
                title="Add user"
                description="Create an account and assign access roles."
                backHref="/settings/users"
            />

            <UserForm options={options} cancelHref="/settings/users" />
        </AuthenticatedLayout>
    );
}
