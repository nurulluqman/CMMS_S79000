import { Head } from '@inertiajs/react';
import AssetForm, {
    AssetOptions,
} from '@/Components/forms/AssetForm';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageHeader } from '@/Components/ui';

export default function CreateAsset({
    options,
    assets,
}: {
    options: AssetOptions;
    assets: Array<{ id: number; code: string; name: string }>;
}) {
    return (
        <AuthenticatedLayout>
            <Head title="Add asset" />

            <PageHeader
                title="Add asset"
                description="Register a new asset in the CMMS."
                backHref="/assets"
            />

            <AssetForm
                options={options}
                assets={assets}
                cancelHref="/assets"
            />
        </AuthenticatedLayout>
    );
}
