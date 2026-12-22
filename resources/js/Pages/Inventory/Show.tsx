import { Head, router, useForm } from '@inertiajs/react';
import {
    ArrowDownToLine,
    ArrowUpFromLine,
    Boxes,
    DollarSign,
    History,
    Pencil,
    Plus,
    RefreshCw,
    Trash2,
    Warehouse,
} from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import { useCan } from '@/Components/Can';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    Badge,
    Button,
    Card,
    CardBody,
    CardHeader,
    CodeBadge,
    EmptyState,
    Field,
    Input,
    LinkButton,
    Modal,
    PageHeader,
    Select,
    StatCard,
    Table,
    Td,
    Textarea,
    Th,
} from '@/Components/ui';
import {
    formatCurrency,
    formatDateTime,
    formatNumber,
} from '@/lib/utils';

type Item = {
    id: number;
    sku: string;
    name: string;
    description: string | null;
    current_stock: string | number;
    reorder_level: string | number;
    min_stock: string | number;
    max_stock: string | number;
    unit_cost: string | number;
    location_code: string | null;
    is_active: boolean;
    category?: { name: string } | null;
    uom?: { name: string } | null;
    warehouse?: { name: string } | null;
    movements: Array<{
        id: number;
        type: string;
        quantity: string | number;
        unit_cost: string | number;
        notes: string | null;
        moved_at: string | null;
        reference_type: string | null;
        reference_id: number | null;
        user?: { name: string } | null;
        warehouse?: { name: string } | null;
    }>;
};

const movementTone: Record<string, string> = {
    receipt: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    issue: 'bg-orange-50 text-orange-700 ring-orange-600/20',
    return: 'bg-blue-50 text-blue-700 ring-blue-600/20',
    adjustment: 'bg-slate-100 text-slate-600 ring-slate-500/20',
};

export default function ShowInventoryItem({
    item,
    stats,
}: {
    item: Item;
    stats: { stock_value: number; total_movements: number };
}) {
    const can = useCan();
    const [movementOpen, setMovementOpen] = useState(false);
    const form = useForm({
        type: 'receipt',
        quantity: '1',
        unit_cost: String(item.unit_cost),
        notes: '',
    });

    const submit = (event?: { preventDefault: () => void }) => {
        event?.preventDefault();
        form.post(`/inventory/${item.id}/movement`, {
            preserveScroll: true,
            onSuccess: () => {
                form.reset('quantity', 'notes');
                setMovementOpen(false);
            },
        });
    };

    const lowStock =
        Number(item.current_stock) <= Number(item.reorder_level);

    return (
        <AuthenticatedLayout>
            <Head title={`${item.sku} · ${item.name}`} />

            <PageHeader
                title={`${item.sku} · ${item.name}`}
                description={item.category?.name ?? 'Inventory item'}
                backHref="/inventory"
                actions={
                    <>
                        {can('inventory.adjust') && (
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => setMovementOpen(true)}
                            >
                                <RefreshCw className="h-4 w-4" />
                                Record movement
                            </Button>
                        )}
                        {can('inventory.update') && (
                            <LinkButton
                                href={`/inventory/${item.id}/edit`}
                                variant="outline"
                                size="sm"
                            >
                                <Pencil className="h-4 w-4" />
                                Edit item
                            </LinkButton>
                        )}
                        {can('inventory.delete') && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    if (
                                        window.confirm(
                                            `Delete ${item.sku} · ${item.name}? This cannot be undone.`,
                                        )
                                    ) {
                                        router.delete(`/inventory/${item.id}`);
                                    }
                                }}
                            >
                                <Trash2 className="h-4 w-4" />
                                Delete
                            </Button>
                        )}
                    </>
                }
            />

            <div className="mb-5 flex flex-wrap items-center gap-2">
                <CodeBadge tone="amber">{item.sku}</CodeBadge>
                {lowStock ? (
                    <Badge tone="bg-red-50 text-red-700 ring-red-600/20">
                        Low stock — reorder required
                    </Badge>
                ) : (
                    <Badge tone="bg-emerald-50 text-emerald-700 ring-emerald-600/20">
                        Stock healthy
                    </Badge>
                )}
                <Badge tone="bg-slate-100 text-slate-600 ring-slate-500/20">
                    {item.is_active ? 'Active' : 'Inactive'}
                </Badge>
                <span className="text-xs font-medium text-slate-600">
                    {item.warehouse?.name ?? 'No warehouse'} · Bin{' '}
                    {item.location_code ?? '—'}
                </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    label="Current stock"
                    value={`${formatNumber(item.current_stock, 2)} ${item.uom?.name ?? ''}`}
                    hint={`Reorder at ${formatNumber(item.reorder_level, 2)}`}
                    icon={Boxes}
                    tone={lowStock ? 'red' : 'teal'}
                />
                <StatCard
                    label="Unit cost"
                    value={formatCurrency(item.unit_cost)}
                    icon={DollarSign}
                    tone="blue"
                />
                <StatCard
                    label="Stock value"
                    value={formatCurrency(stats.stock_value)}
                    icon={Warehouse}
                    tone="slate"
                />
                <StatCard
                    label="Movements"
                    value={stats.total_movements}
                    icon={History}
                    tone="amber"
                />
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-3">
                <Card>
                    <CardHeader title="Item details" />
                    <CardBody className="space-y-3 text-sm">
                        {[
                            ['Category', item.category?.name],
                            ['Unit of measure', item.uom?.name],
                            ['Warehouse', item.warehouse?.name],
                            ['Bin location', item.location_code],
                            ['Minimum stock', formatNumber(item.min_stock, 2)],
                            ['Maximum stock', formatNumber(item.max_stock, 2)],
                            ['Reorder level', formatNumber(item.reorder_level, 2)],
                        ].map(([label, value]) => (
                            <div
                                key={label}
                                className="flex items-start justify-between gap-3 border-b border-slate-50 pb-2 last:border-0"
                            >
                                <span className="text-sm text-slate-600">{label}</span>
                                <span className="text-right text-sm font-semibold text-slate-800">
                                    {value || '—'}
                                </span>
                            </div>
                        ))}
                        {item.description && (
                            <p className="pt-1 text-sm leading-relaxed text-slate-600">
                                {item.description}
                            </p>
                        )}
                    </CardBody>
                </Card>

                <Card className="xl:col-span-2">
                    <CardHeader
                        title="Stock movement history"
                        description="Receipts, issues and adjustments"
                    />
                    {item.movements.length === 0 ? (
                        <EmptyState
                            icon={History}
                            title="No stock movements"
                            description="Record a receipt to add stock."
                        />
                    ) : (
                        <Table>
                            <thead>
                                <tr>
                                    <Th>Date</Th>
                                    <Th>Type</Th>
                                    <Th>Qty</Th>
                                    <Th>Unit cost</Th>
                                    <Th>By</Th>
                                    <Th>Notes</Th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {item.movements.map((movement) => (
                                    <tr key={movement.id}>
                                        <Td>{formatDateTime(movement.moved_at)}</Td>
                                        <Td>
                                            <Badge
                                                tone={
                                                    movementTone[movement.type] ??
                                                    'bg-slate-100 text-slate-600 ring-slate-500/20'
                                                }
                                            >
                                                {movement.type === 'receipt' && (
                                                    <ArrowDownToLine className="mr-1 h-3 w-3" />
                                                )}
                                                {movement.type === 'issue' && (
                                                    <ArrowUpFromLine className="mr-1 h-3 w-3" />
                                                )}
                                                {movement.type}
                                            </Badge>
                                        </Td>
                                        <Td className="font-semibold text-slate-900">
                                            {formatNumber(movement.quantity, 2)}
                                        </Td>
                                        <Td>
                                            {formatCurrency(movement.unit_cost)}
                                        </Td>
                                        <Td>{movement.user?.name ?? '—'}</Td>
                                        <Td className="max-w-[220px] truncate">
                                            {movement.notes ?? '—'}
                                        </Td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    )}
                </Card>
            </div>

            <Modal
                open={movementOpen}
                onClose={() => setMovementOpen(false)}
                title="Record stock movement"
                description={`Adjust stock for ${item.sku}`}
                footer={
                    <>
                        <Button
                            variant="outline"
                            onClick={() => setMovementOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button onClick={submit} disabled={form.processing}>
                            <Plus className="h-4 w-4" />
                            Record movement
                        </Button>
                    </>
                }
            >
                <form onSubmit={submit} className="space-y-4">
                    <Field label="Movement type" error={form.errors.type}>
                        <Select
                            value={form.data.type}
                            onChange={(event) =>
                                form.setData('type', event.target.value)
                            }
                        >
                            <option value="receipt">Receipt (add stock)</option>
                            <option value="issue">Issue (remove stock)</option>
                            <option value="return">Return (add stock)</option>
                            <option value="adjustment">
                                Adjustment (signed quantity)
                            </option>
                        </Select>
                    </Field>
                    <Field
                        label="Quantity"
                        error={form.errors.quantity}
                        hint="For adjustments, use a negative number to reduce stock."
                        required
                    >
                        <Input
                            type="number"
                            step="0.01"
                            value={form.data.quantity}
                            onChange={(event) =>
                                form.setData('quantity', event.target.value)
                            }
                        />
                    </Field>
                    <Field label="Unit cost" error={form.errors.unit_cost}>
                        <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={form.data.unit_cost}
                            onChange={(event) =>
                                form.setData('unit_cost', event.target.value)
                            }
                        />
                    </Field>
                    <Field label="Notes" error={form.errors.notes}>
                        <Textarea
                            rows={3}
                            value={form.data.notes}
                            onChange={(event) =>
                                form.setData('notes', event.target.value)
                            }
                            placeholder="Reference, supplier or reason for adjustment"
                        />
                    </Field>
                </form>
            </Modal>
        </AuthenticatedLayout>
    );
}
