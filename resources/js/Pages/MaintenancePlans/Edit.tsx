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
    frequency_type: 'calendar' | 'meter' | 'dual';
    interval_value: number;
    interval_unit: string;
    last_done_at: string | null;
    last_meter: string | number | null;
    meter_interval_hours: string | number | null;
    priority_id: number | null;
    estimated_hours: string | number;
    instructions: string | null;
    source_label: string | null;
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
                    last_done_at: plan.last_done_at?.slice(0, 16) ?? '',
                    last_meter:
                        plan.last_meter === null
                            ? ''
                            : Number(plan.last_meter),
                    meter_interval_hours:
                        plan.meter_interval_hours === null
                            ? ''
                            : Number(plan.meter_interval_hours),
                    priority_id: plan.priority_id ?? '',
                    estimated_hours: Number(plan.estimated_hours ?? 0),
                    instructions: plan.instructions ?? '',
                    source_label: plan.source_label ?? '',
                    is_active: plan.is_active,
                }}
                assets={assets}
                options={options}
                cancelHref="/pm-plans"
            />
        </AuthenticatedLayout>
    );
}
