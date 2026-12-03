import { Head } from '@inertiajs/react';
import WorkOrderForm from '@/Components/forms/WorkOrderForm';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageHeader } from '@/Components/ui';
import { LookupOption } from '@/types';

type WorkOrder = {
    id: number;
    number: string;
    title: string;
    description: string | null;
    asset_id: number | null;
    maintenance_plan_id: number | null;
    type_id: number | null;
    status_id: number | null;
    priority_id: number | null;
    assigned_to: number | null;
    supervisor_id: number | null;
    scheduled_start: string | null;
    scheduled_end: string | null;
    downtime_minutes: number;
};

export default function EditWorkOrder({
    workOrder,
    options,
    assets,
    users,
    plans,
}: {
    workOrder: WorkOrder;
    options: {
        statuses: LookupOption[];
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
            <Head title={`Edit ${workOrder.number}`} />

            <PageHeader
                title={`Edit ${workOrder.number}`}
                description={workOrder.title}
                backHref={`/work-orders/${workOrder.id}`}
            />

            <WorkOrderForm
                workOrder={{
                    id: workOrder.id,
                    title: workOrder.title,
                    description: workOrder.description ?? '',
                    asset_id: workOrder.asset_id ?? '',
                    maintenance_plan_id: workOrder.maintenance_plan_id ?? '',
                    type_id: workOrder.type_id ?? '',
                    status_id: workOrder.status_id ?? '',
                    priority_id: workOrder.priority_id ?? '',
                    assigned_to: workOrder.assigned_to ?? '',
                    supervisor_id: workOrder.supervisor_id ?? '',
                    scheduled_start:
                        workOrder.scheduled_start?.slice(0, 16) ?? '',
                    scheduled_end: workOrder.scheduled_end?.slice(0, 16) ?? '',
                    downtime_minutes: workOrder.downtime_minutes ?? 0,
                    tasks: [],
                }}
                options={options}
                assets={assets}
                users={users}
                plans={plans}
                cancelHref={`/work-orders/${workOrder.id}`}
            />
        </AuthenticatedLayout>
    );
}
