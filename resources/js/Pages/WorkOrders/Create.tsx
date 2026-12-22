import { Head } from '@inertiajs/react';
import WorkOrderForm from '@/Components/forms/WorkOrderForm';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageHeader } from '@/Components/ui';
import { LookupOption } from '@/types';

export default function CreateWorkOrder({
    options,
    assets,
    users,
    plans,
}: {
    options: {
        statuses?: LookupOption[];
        priorities: LookupOption[];
        types: LookupOption[];
    };
    assets: Array<{ id: number; code: string; name: string }>;
    users: Array<{ value: number; label: string; roles: string[] }>;
    plans: Array<{
        id: number;
        code: string;
        name: string;
        asset_id: number | null;
    }>;
}) {
    return (
        <AuthenticatedLayout>
            <Head title="New work order" />

            <PageHeader
                title="New work order"
                description="Create a maintenance job and assign it to the team."
                backHref="/work-orders"
            />

            <WorkOrderForm
                options={options}
                assets={assets}
                users={users}
                plans={plans}
                cancelHref="/work-orders"
            />
        </AuthenticatedLayout>
    );
}
