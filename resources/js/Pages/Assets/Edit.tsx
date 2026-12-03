import { Head } from '@inertiajs/react';
import AssetForm, {
    AssetOptions,
} from '@/Components/forms/AssetForm';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageHeader } from '@/Components/ui';

type Asset = {
    id: number;
    code: string;
    name: string;
    description: string | null;
    yard_id: number | null;
    department_id: number | null;
    location_id: number | null;
    parent_id: number | null;
    category_id: number | null;
    status_id: number | null;
    criticality_id: number | null;
    meter_type_id: number | null;
    manufacturer: string | null;
    model: string | null;
    serial_no: string | null;
    purchase_date: string | null;
    warranty_expiry: string | null;
    current_meter: string | number;
    is_active: boolean;
};

export default function EditAsset({
    asset,
    options,
    assets,
}: {
    asset: Asset;
    options: AssetOptions;
    assets: Array<{ id: number; code: string; name: string }>;
}) {
    return (
        <AuthenticatedLayout>
            <Head title={`Edit ${asset.name}`} />

            <PageHeader
                title={`Edit ${asset.name}`}
                description={`Asset ${asset.code}`}
                backHref={`/assets/${asset.id}`}
            />

            <AssetForm
                asset={{
                    ...asset,
                    description: asset.description ?? '',
                    yard_id: asset.yard_id ?? '',
                    department_id: asset.department_id ?? '',
                    location_id: asset.location_id ?? '',
                    parent_id: asset.parent_id ?? '',
                    category_id: asset.category_id ?? '',
                    status_id: asset.status_id ?? '',
                    criticality_id: asset.criticality_id ?? '',
                    meter_type_id: asset.meter_type_id ?? '',
                    manufacturer: asset.manufacturer ?? '',
                    model: asset.model ?? '',
                    serial_no: asset.serial_no ?? '',
                    purchase_date: asset.purchase_date?.slice(0, 10) ?? '',
                    warranty_expiry: asset.warranty_expiry?.slice(0, 10) ?? '',
                    current_meter: Number(asset.current_meter ?? 0),
                }}
                options={options}
                assets={assets}
                cancelHref={`/assets/${asset.id}`}
            />
        </AuthenticatedLayout>
    );
}
