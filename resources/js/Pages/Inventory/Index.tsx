import { Head, Link, router } from '@inertiajs/react';
import {
    Boxes,
    DollarSign,
    Eye,
    Filter,
    Pencil,
    Plus,
    RotateCcw,
    Search,
    TriangleAlert,
} from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import { useCan } from '@/Components/Can';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    Badge,
    Button,
    Card,
    CodeBadge,
    EmptyState,
    LinkButton,
    PageHeader,
    Pagination,
    RowActionLink,
    Select,
    StatCard,
    Table,
    Td,
    Th,
} from '@/Components/ui';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { LookupOption, Paginated } from '@/types';

type ItemRow = {
    id: number;
    sku: string;
    name: string;
    category: string | null;
    uom: string | null;
    warehouse: string | null;
    current_stock: number;
    reorder_level: number;
    unit_cost: number;
    stock_value: number;
    location_code: string | null;
    is_low_stock: boolean;
    is_active: boolean;
};

export default function InventoryIndex({
    items,
    stats,
    filters,
    options,
}: {
    items: Paginated<ItemRow>;
    stats: {
        total_items: number;
        total_value: number;
        low_stock: number;
    };
    filters: {
        search?: string;
        category_id?: string;
        warehouse_id?: string;
        low_stock?: string;
        active?: string;
    };
    options: {
        categories: LookupOption[];
        uoms: LookupOption[];
        warehouses: LookupOption[];
    };
}) {
    const can = useCan();
    const [form, setForm] = useState({
        search: filters.search ?? '',
        category_id: filters.category_id ?? '',
        warehouse_id: filters.warehouse_id ?? '',
        low_stock: filters.low_stock ?? '',
        active: filters.active ?? '',
    });

    const submit: FormEventHandler = (event) => {
        event.preventDefault();
        router.get('/inventory', form, { preserveState: true, replace: true });
    };

    const reset = () => {
        setForm({
            search: '',
            category_id: '',
            warehouse_id: '',
            low_stock: '',
            active: '',
        });
        router.get('/inventory', {}, { preserveState: true, replace: true });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Inventory" />

            <PageHeader
                title="Inventory"
                description="Spare parts, consumables and stock levels."
                actions={
                    can('inventory.create') ? (
                        <LinkButton
                            href="/inventory/create"
                            variant="secondary"
                            size="sm"
                        >
                            <Plus className="h-4 w-4" />
                            Add item
                        </LinkButton>
                    ) : undefined
                }
            />

            <div className="mb-5 grid gap-4 sm:grid-cols-3">
                <StatCard
                    label="Active items"
                    value={stats.total_items}
                    icon={Boxes}
                    tone="teal"
                />
                <StatCard
                    label="Stock value"
                    value={formatCurrency(stats.total_value)}
                    icon={DollarSign}
                    tone="blue"
                />
                <StatCard
                    label="Low stock"
                    value={stats.low_stock}
                    icon={TriangleAlert}
                    tone={stats.low_stock > 0 ? 'red' : 'slate'}
                />
            </div>

            <Card>
                <form
                    onSubmit={submit}
                    className="flex flex-wrap items-end gap-3 border-b border-slate-100 px-5 py-4"
                >
                    <div className="relative min-w-[220px] flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            value={form.search}
                            onChange={(event) =>
                                setForm((current) => ({
                                    ...current,
                                    search: event.target.value,
                                }))
                            }
                            placeholder="Search SKU, name or bin location"
                            className="block w-full rounded-lg border border-slate-400/80 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-500 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                        />
                    </div>
                    <Select
                        className="w-40"
                        value={form.category_id}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                category_id: event.target.value,
                            }))
                        }
                    >
                        <option value="">All categories</option>
                        {options.categories.map((category) => (
                            <option key={category.value} value={category.value}>
                                {category.label}
                            </option>
                        ))}
                    </Select>
                    <Select
                        className="w-40"
                        value={form.warehouse_id}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                warehouse_id: event.target.value,
                            }))
                        }
                    >
                        <option value="">All warehouses</option>
                        {options.warehouses.map((warehouse) => (
                            <option
                                key={warehouse.value}
                                value={warehouse.value}
                            >
                                {warehouse.label}
                            </option>
                        ))}
                    </Select>
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
                        <input
                            type="checkbox"
                            checked={form.low_stock === '1'}
                            onChange={(event) =>
                                setForm((current) => ({
                                    ...current,
                                    low_stock: event.target.checked ? '1' : '',
                                }))
                            }
                            className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                        />
                        Low stock only
                    </label>
                    <Button type="submit" variant="outline" size="sm">
                        <Filter className="h-3.5 w-3.5" />
                        Filter
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={reset}
                    >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reset
                    </Button>
                </form>

                {items.data.length === 0 ? (
                    <EmptyState
                        icon={Boxes}
                        title="No inventory items found"
                        description="Adjust the filters or add a new stock item."
                        action={
                            can('inventory.create') ? (
                                <LinkButton href="/inventory/create" size="sm">
                                    <Plus className="h-4 w-4" />
                                    Add item
                                </LinkButton>
                            ) : undefined
                        }
                    />
                ) : (
                    <>
                        <Table>
                            <thead>
                                <tr>
                                    <Th>Item</Th>
                                    <Th>Category</Th>
                                    <Th>Warehouse</Th>
                                    <Th>Stock</Th>
                                    <Th>Reorder</Th>
                                    <Th>Unit cost</Th>
                                    <Th>Value</Th>
                                    <Th className="text-right">Actions</Th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {items.data.map((item) => (
                                    <tr
                                        key={item.id}
                                        className={
                                            item.is_low_stock
                                                ? 'bg-red-50/40 hover:bg-red-50/70'
                                                : 'hover:bg-slate-50/70'
                                        }
                                    >
                                        <Td>
                                            <Link
                                                href={`/inventory/${item.id}`}
                                                className="group block"
                                            >
                                                <CodeBadge tone="amber">
                                                    {item.sku}
                                                </CodeBadge>
                                                <span className="mt-1 block max-w-[240px] truncate text-xs font-medium text-slate-600 group-hover:text-teal-700">
                                                    {item.name}
                                                </span>
                                            </Link>
                                        </Td>
                                        <Td>{item.category ?? '—'}</Td>
                                        <Td>{item.warehouse ?? '—'}</Td>
                                        <Td>
                                            <span className="block text-xs font-semibold text-slate-900">
                                                {formatNumber(
                                                    item.current_stock,
                                                    2,
                                                )}{' '}
                                                {item.uom}
                                            </span>
                                            {item.is_low_stock && (
                                                <Badge tone="bg-red-50 text-red-700 ring-red-600/20">
                                                    Low stock
                                                </Badge>
                                            )}
                                        </Td>
                                        <Td>
                                            {formatNumber(
                                                item.reorder_level,
                                                2,
                                            )}
                                        </Td>
                                        <Td>{formatCurrency(item.unit_cost)}</Td>
                                        <Td>{formatCurrency(item.stock_value)}</Td>
                                        <Td>
                                            <div className="flex items-center justify-end gap-1.5">
                                                <RowActionLink
                                                    href={`/inventory/${item.id}`}
                                                    tone="view"
                                                    icon={Eye}
                                                >
                                                    View
                                                </RowActionLink>
                                                {can('inventory.update') && (
                                                    <RowActionLink
                                                        href={`/inventory/${item.id}/edit`}
                                                        tone="edit"
                                                        icon={Pencil}
                                                    >
                                                        Edit
                                                    </RowActionLink>
                                                )}
                                            </div>
                                        </Td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                        <Pagination
                            links={items.links}
                            from={items.from}
                            to={items.to}
                            total={items.total}
                        />
                    </>
                )}
            </Card>
        </AuthenticatedLayout>
    );
}
