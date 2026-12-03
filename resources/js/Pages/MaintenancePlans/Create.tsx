import { Head } from '@inertiajs/react';
import MaintenancePlanForm from '@/Components/forms/MaintenancePlanForm';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageHeader } from '@/Components/ui';
import { LookupOption } from '@/types';

export default function CreateMaintenancePlan({
    assets,
    options,
}: {
    assets: Array<{ id: number; code: string; name: string }>;
    options: {
        priorities: LookupOption[];
        frequencies: LookupOption[];
    };
}) {
    return (
        <AuthenticatedLayout>
            <Head title="New PM plan" />

            <PageHeader
                title="New PM plan"
                description="Create a recurring maintenance schedule."
                backHref="/pm-plans"
            />

            <MaintenancePlanForm
                assets={assets}
                options={options}
                cancelHref="/pm-plans"
            />
        </AuthenticatedLayout>
    );
}
