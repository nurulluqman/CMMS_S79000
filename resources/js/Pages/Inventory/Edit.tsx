import { Head } from '@inertiajs/react';
import InventoryForm from '@/Components/forms/InventoryForm';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageHeader } from '@/Components/ui';
import { LookupOption } from '@/types';

type Item = {
    id: number;
    sku: string;
    name: string;
    description: string | null;
    warehouse_id: number | null;
    category_id: number | null;
    uom_id: number | null;
    min_stock: string | number;
    max_stock: string | number;
    reorder_level: string | number;
    unit_cost: string | number;
    location_code: string | null;
    is_active: boolean;
};

export default function EditInventoryItem({
    item,
    options,
}: {
    item: Item;
    options: {
        categories: LookupOption[];
        uoms: LookupOption[];
        warehouses: LookupOption[];
    };
}) {
    return (
        <AuthenticatedLayout>
            <Head title={`Edit ${item.name}`} />

            <PageHeader
                title={`Edit ${item.sku}`}
                description={item.name}
                backHref={`/inventory/${item.id}`}
            />

            <InventoryForm
                item={{
                    id: item.id,
                    sku: item.sku,
                    name: item.name,
                    description: item.description ?? '',
                    warehouse_id: item.warehouse_id ?? '',
                    category_id: item.category_id ?? '',
                    uom_id: item.uom_id ?? '',
                    min_stock: Number(item.min_stock ?? 0),
                    max_stock: Number(item.max_stock ?? 0),
                    reorder_level: Number(item.reorder_level ?? 0),
                    unit_cost: Number(item.unit_cost ?? 0),
                    location_code: item.location_code ?? '',
                    is_active: item.is_active,
                }}
                options={options}
                cancelHref={`/inventory/${item.id}`}
            />
        </AuthenticatedLayout>
    );
}
