import { Head } from '@inertiajs/react';
import InventoryForm from '@/Components/forms/InventoryForm';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageHeader } from '@/Components/ui';
import { LookupOption } from '@/types';

export default function CreateInventoryItem({
    options,
}: {
    options: {
        categories: LookupOption[];
        uoms: LookupOption[];
        warehouses: LookupOption[];
    };
}) {
    return (
        <AuthenticatedLayout>
            <Head title="Add inventory item" />

            <PageHeader
                title="Add inventory item"
                description="Register a new spare part or consumable."
                backHref="/inventory"
            />

            <InventoryForm options={options} cancelHref="/inventory" />
        </AuthenticatedLayout>
    );
}
