import { useForm } from '@inertiajs/react';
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
import { LookupOption } from '@/types';

type InventoryFormData = {
    sku: string;
    name: string;
    description: string;
    warehouse_id: number | '';
    category_id: number | '';
    uom_id: number | '';
    min_stock: number | '';
    max_stock: number | '';
    reorder_level: number | '';
    unit_cost: number | '';
    location_code: string;
    is_active: boolean;
};

export default function InventoryForm({
    item,
    options,
    cancelHref,
}: {
    item?: Partial<InventoryFormData> & { id?: number };
    options: {
        categories: LookupOption[];
        uoms: LookupOption[];
        warehouses: LookupOption[];
    };
    cancelHref: string;
}) {
    const { data, setData, post, put, processing, errors } =
        useForm<InventoryFormData>({
            sku: item?.sku ?? '',
            name: item?.name ?? '',
            description: item?.description ?? '',
            warehouse_id: item?.warehouse_id ?? '',
            category_id: item?.category_id ?? '',
            uom_id: item?.uom_id ?? '',
            min_stock: item?.min_stock ?? 0,
            max_stock: item?.max_stock ?? 0,
            reorder_level: item?.reorder_level ?? 0,
            unit_cost: item?.unit_cost ?? 0,
            location_code: item?.location_code ?? '',
            is_active: item?.is_active ?? true,
        });

    const submit: FormEventHandler = (event) => {
        event.preventDefault();

        if (item?.id) {
            put(`/inventory/${item.id}`);
        } else {
            post('/inventory');
        }
    };

    const renderOptions = (items: LookupOption[]) => (
        <>
            <option value="">Select…</option>
            {items.map((option) => (
                <option key={option.value} value={option.value}>
                    {option.label}
                </option>
            ))}
        </>
    );

    return (
        <form onSubmit={submit} className="space-y-6">
            <Card>
                <CardHeader
                    title="Item details"
                    description="Spare part or consumable identity"
                />
                <CardBody className="grid gap-5 sm:grid-cols-2">
                    <Field label="SKU" error={errors.sku} required>
                        <Input
                            value={data.sku}
                            onChange={(event) =>
                                setData('sku', event.target.value)
                            }
                            placeholder="SP-011"
                        />
                    </Field>
                    <Field label="Item name" error={errors.name} required>
                        <Input
                            value={data.name}
                            onChange={(event) =>
                                setData('name', event.target.value)
                            }
                            placeholder="Hydraulic hose 1/2 inch"
                        />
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
                        />
                    </Field>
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
                    <Field label="Unit of measure" error={errors.uom_id}>
                        <Select
                            value={data.uom_id}
                            onChange={(event) =>
                                setData(
                                    'uom_id',
                                    event.target.value
                                        ? Number(event.target.value)
                                        : '',
                                )
                            }
                        >
                            {renderOptions(options.uoms)}
                        </Select>
                    </Field>
                    <Field label="Warehouse" error={errors.warehouse_id}>
                        <Select
                            value={data.warehouse_id}
                            onChange={(event) =>
                                setData(
                                    'warehouse_id',
                                    event.target.value
                                        ? Number(event.target.value)
                                        : '',
                                )
                            }
                        >
                            {renderOptions(options.warehouses)}
                        </Select>
                    </Field>
                    <Field label="Bin location" error={errors.location_code}>
                        <Input
                            value={data.location_code}
                            onChange={(event) =>
                                setData('location_code', event.target.value)
                            }
                            placeholder="A1-01"
                        />
                    </Field>
                </CardBody>
            </Card>

            <Card>
                <CardHeader
                    title="Stock levels"
                    description="Reorder rules and valuation"
                />
                <CardBody className="grid gap-5 sm:grid-cols-3">
                    <Field label="Reorder level" error={errors.reorder_level}>
                        <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={data.reorder_level}
                            onChange={(event) =>
                                setData(
                                    'reorder_level',
                                    event.target.value === ''
                                        ? ''
                                        : Number(event.target.value),
                                )
                            }
                        />
                    </Field>
                    <Field label="Minimum stock" error={errors.min_stock}>
                        <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={data.min_stock}
                            onChange={(event) =>
                                setData(
                                    'min_stock',
                                    event.target.value === ''
                                        ? ''
                                        : Number(event.target.value),
                                )
                            }
                        />
                    </Field>
                    <Field label="Maximum stock" error={errors.max_stock}>
                        <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={data.max_stock}
                            onChange={(event) =>
                                setData(
                                    'max_stock',
                                    event.target.value === ''
                                        ? ''
                                        : Number(event.target.value),
                                )
                            }
                        />
                    </Field>
                    <Field label="Unit cost" error={errors.unit_cost}>
                        <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={data.unit_cost}
                            onChange={(event) =>
                                setData(
                                    'unit_cost',
                                    event.target.value === ''
                                        ? ''
                                        : Number(event.target.value),
                                )
                            }
                        />
                    </Field>
                    <div className="flex items-end">
                        <Checkbox
                            label="Item is active"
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
                    {processing ? 'Saving…' : 'Save item'}
                </Button>
            </div>
        </form>
    );
}
