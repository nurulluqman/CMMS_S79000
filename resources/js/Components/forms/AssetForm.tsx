import { Link, useForm } from '@inertiajs/react';
import { Save } from 'lucide-react';
import { FormEventHandler } from 'react';
import {
    Button,
    Card,
    CardBody,
    CardHeader,
    Checkbox,
    Field,
    Input,
    LinkButton,
    Select,
    Textarea,
} from '@/Components/ui';

export type LookupOption = {
    value: number;
    label: string;
    code?: string;
};

export type AssetRecord = {
    id?: number;
    code: string;
    name: string;
    description: string;
    yard_id: number | '';
    department_id: number | '';
    location_id: number | '';
    parent_id: number | '';
    category_id: number | '';
    status_id: number | '';
    criticality_id: number | '';
    meter_type_id: number | '';
    manufacturer: string;
    model: string;
    serial_no: string;
    purchase_date: string;
    warranty_expiry: string;
    current_meter: number | '';
    is_active: boolean;
};

export type AssetOptions = {
    categories: LookupOption[];
    statuses: LookupOption[];
    criticalities: LookupOption[];
    locations: LookupOption[];
    departments: LookupOption[];
    yards: LookupOption[];
    meterTypes: LookupOption[];
};

type SimpleAsset = {
    id: number;
    code: string;
    name: string;
};

export default function AssetForm({
    asset,
    options,
    assets,
    cancelHref,
}: {
    asset?: Partial<AssetRecord> & { id?: number };
    options: AssetOptions;
    assets: SimpleAsset[];
    cancelHref: string;
}) {
    const { data, setData, post, put, processing, errors } =
        useForm<AssetRecord>({
            code: asset?.code ?? '',
            name: asset?.name ?? '',
            description: asset?.description ?? '',
            yard_id: asset?.yard_id ?? '',
            department_id: asset?.department_id ?? '',
            location_id: asset?.location_id ?? '',
            parent_id: asset?.parent_id ?? '',
            category_id: asset?.category_id ?? '',
            status_id: asset?.status_id ?? '',
            criticality_id: asset?.criticality_id ?? '',
            meter_type_id: asset?.meter_type_id ?? '',
            manufacturer: asset?.manufacturer ?? '',
            model: asset?.model ?? '',
            serial_no: asset?.serial_no ?? '',
            purchase_date: asset?.purchase_date ?? '',
            warranty_expiry: asset?.warranty_expiry ?? '',
            current_meter: asset?.current_meter ?? 0,
            is_active: asset?.is_active ?? true,
        });

    const submit: FormEventHandler = (event) => {
        event.preventDefault();

        if (asset?.id) {
            put(`/assets/${asset.id}`);
        } else {
            post('/assets');
        }
    };

    const renderOptions = (items: LookupOption[]) => (
        <>
            <option value="">Select…</option>
            {items.map((item) => (
                <option key={item.value} value={item.value}>
                    {item.code ? `${item.code} · ${item.label}` : item.label}
                </option>
            ))}
        </>
    );

    return (
        <form onSubmit={submit} className="space-y-6">
            <Card>
                <CardHeader
                    title="Identification"
                    description="Core asset identity and ownership"
                />
                <CardBody className="grid gap-5 sm:grid-cols-2">
                    <Field label="Asset code" error={errors.code} required>
                        <Input
                            value={data.code}
                            onChange={(event) =>
                                setData('code', event.target.value)
                            }
                            placeholder="AST-021"
                        />
                    </Field>
                    <Field label="Asset name" error={errors.name} required>
                        <Input
                            value={data.name}
                            onChange={(event) =>
                                setData('name', event.target.value)
                            }
                            placeholder="Crane 03"
                        />
                    </Field>
                    <Field label="Yard" error={errors.yard_id}>
                        <Select
                            value={data.yard_id}
                            onChange={(event) =>
                                setData(
                                    'yard_id',
                                    event.target.value
                                        ? Number(event.target.value)
                                        : '',
                                )
                            }
                        >
                            {renderOptions(options.yards)}
                        </Select>
                    </Field>
                    <Field label="Department" error={errors.department_id}>
                        <Select
                            value={data.department_id}
                            onChange={(event) =>
                                setData(
                                    'department_id',
                                    event.target.value
                                        ? Number(event.target.value)
                                        : '',
                                )
                            }
                        >
                            {renderOptions(options.departments)}
                        </Select>
                    </Field>
                    <Field label="Location" error={errors.location_id}>
                        <Select
                            value={data.location_id}
                            onChange={(event) =>
                                setData(
                                    'location_id',
                                    event.target.value
                                        ? Number(event.target.value)
                                        : '',
                                )
                            }
                        >
                            {renderOptions(options.locations)}
                        </Select>
                    </Field>
                    <Field
                        label="Parent asset"
                        error={errors.parent_id}
                        hint="Optional — use for sub-assemblies or components."
                    >
                        <Select
                            value={data.parent_id}
                            onChange={(event) =>
                                setData(
                                    'parent_id',
                                    event.target.value
                                        ? Number(event.target.value)
                                        : '',
                                )
                            }
                        >
                            <option value="">None</option>
                            {assets.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.code} · {item.name}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field
                        label="Description"
                        error={errors.description}
                        className="sm:col-span-2"
                    >
                        <Textarea
                            rows={3}
                            value={data.description}
                            onChange={(event) =>
                                setData('description', event.target.value)
                            }
                            placeholder="Purpose, location notes, or scope of the asset."
                        />
                    </Field>
                </CardBody>
            </Card>

            <Card>
                <CardHeader
                    title="Classification"
                    description="Category, status and criticality"
                />
                <CardBody className="grid gap-5 sm:grid-cols-3">
                    <Field label="Category" error={errors.category_id}>
                        <Select
                            value={data.category_id}
                            onChange={(event) =>
                                setData(
                                    'category_id',
                                    event.target.value
                                        ? Number(event.target.value)
                                        : '',
                                )
                            }
                        >
                            {renderOptions(options.categories)}
                        </Select>
                    </Field>
                    <Field label="Status" error={errors.status_id}>
                        <Select
                            value={data.status_id}
                            onChange={(event) =>
                                setData(
                                    'status_id',
                                    event.target.value
                                        ? Number(event.target.value)
                                        : '',
                                )
                            }
                        >
                            {renderOptions(options.statuses)}
                        </Select>
                    </Field>
                    <Field label="Criticality" error={errors.criticality_id}>
                        <Select
                            value={data.criticality_id}
                            onChange={(event) =>
                                setData(
                                    'criticality_id',
                                    event.target.value
                                        ? Number(event.target.value)
                                        : '',
                                )
                            }
                        >
                            {renderOptions(options.criticalities)}
                        </Select>
                    </Field>
                </CardBody>
            </Card>

            <Card>
                <CardHeader
                    title="Specifications"
                    description="Manufacturer data, warranty and meter"
                />
                <CardBody className="grid gap-5 sm:grid-cols-2">
                    <Field label="Manufacturer" error={errors.manufacturer}>
                        <Input
                            value={data.manufacturer}
                            onChange={(event) =>
                                setData('manufacturer', event.target.value)
                            }
                            placeholder="Liebherr"
                        />
                    </Field>
                    <Field label="Model" error={errors.model}>
                        <Input
                            value={data.model}
                            onChange={(event) =>
                                setData('model', event.target.value)
                            }
                            placeholder="LTM 1100"
                        />
                    </Field>
                    <Field label="Serial number" error={errors.serial_no}>
                        <Input
                            value={data.serial_no}
                            onChange={(event) =>
                                setData('serial_no', event.target.value)
                            }
                            placeholder="SN-12345678"
                        />
                    </Field>
                    <Field
                        label="Meter type"
                        error={errors.meter_type_id}
                    >
                        <Select
                            value={data.meter_type_id}
                            onChange={(event) =>
                                setData(
                                    'meter_type_id',
                                    event.target.value
                                        ? Number(event.target.value)
                                        : '',
                                )
                            }
                        >
                            {renderOptions(options.meterTypes)}
                        </Select>
                    </Field>
                    <Field
                        label="Current meter reading"
                        error={errors.current_meter}
                    >
                        <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={data.current_meter}
                            onChange={(event) =>
                                setData(
                                    'current_meter',
                                    event.target.value === ''
                                        ? ''
                                        : Number(event.target.value),
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Purchase date"
                        error={errors.purchase_date}
                    >
                        <Input
                            type="date"
                            value={data.purchase_date}
                            onChange={(event) =>
                                setData('purchase_date', event.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Warranty expiry"
                        error={errors.warranty_expiry}
                    >
                        <Input
                            type="date"
                            value={data.warranty_expiry}
                            onChange={(event) =>
                                setData(
                                    'warranty_expiry',
                                    event.target.value,
                                )
                            }
                        />
                    </Field>
                    <div className="flex items-end">
                        <Checkbox
                            label="Asset is active"
                            checked={data.is_active}
                            onChange={(event) =>
                                setData('is_active', event.target.checked)
                            }
                        />
                    </div>
                </CardBody>
            </Card>

            <div className="flex items-center justify-end gap-2">
                <LinkButton href={cancelHref} variant="outline">
                    Cancel
                </LinkButton>
                <Button type="submit" disabled={processing}>
                    <Save className="h-4 w-4" />
                    {processing ? 'Saving…' : 'Save asset'}
                </Button>
            </div>
        </form>
    );
}
