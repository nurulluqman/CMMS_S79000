import { Head } from '@inertiajs/react';
import MaintenancePlanForm from '@/Components/forms/MaintenancePlanForm';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageHeader } from '@/Components/ui';
import { LookupOption } from '@/types';

type Plan = {
    id: number;
    asset_id: number;
    code: string;
    name: string;
    frequency_type: 'calendar' | 'meter';
    interval_value: number;
    interval_unit: string;
    next_due_at: string | null;
    priority_id: number | null;
    estimated_hours: string | number;
    instructions: string | null;
    is_active: boolean;
};

export default function EditMaintenancePlan({
    plan,
    assets,
    options,
}: {
    plan: Plan;
    assets: Array<{ id: number; code: string; name: string }>;
    options: {
        priorities: LookupOption[];
        frequencies: LookupOption[];
    };
}) {
    return (
        <AuthenticatedLayout>
            <Head title={`Edit ${plan.code}`} />

            <PageHeader
                title={`Edit ${plan.code}`}
                description={plan.name}
                backHref="/pm-plans"
            />

            <MaintenancePlanForm
                plan={{
                    id: plan.id,
                    asset_id: plan.asset_id,
                    code: plan.code,
                    name: plan.name,
                    frequency_type: plan.frequency_type,
                    interval_value: plan.interval_value,
                    interval_unit: plan.interval_unit,
                    next_due_at: plan.next_due_at?.slice(0, 16) ?? '',
                    priority_id: plan.priority_id ?? '',
                    estimated_hours: Number(plan.estimated_hours ?? 0),
                    instructions: plan.instructions ?? '',
                    is_active: plan.is_active,
                }}
                assets={assets}
                options={options}
                cancelHref="/pm-plans"
            />
        </AuthenticatedLayout>
    );
}
