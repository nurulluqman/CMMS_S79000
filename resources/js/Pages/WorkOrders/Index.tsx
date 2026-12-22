import { Head, Link, router } from '@inertiajs/react';
import {
    ClipboardList,
    Eye,
    Filter,
    Pencil,
    Plus,
    RotateCcw,
    Search,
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
    StatusBadge,
    Table,
    Td,
    Th,
} from '@/Components/ui';
import { formatCurrency, formatDate } from '@/lib/utils';
import { LookupOption, Paginated } from '@/types';

type WorkOrderRow = {
    id: number;
    number: string;
    title: string;
    asset: string | null;
    type: string | null;
    status: string | null;
    status_code: string | null;
    priority: string | null;
    priority_code: string | null;
    assignee: string | null;
    supervisor: string | null;
    scheduled_end: string | null;
    is_overdue: boolean;
    total_cost: number;
};

type Filters = {
    search?: string;
    status_id?: string;
    priority_id?: string;
    type_id?: string;
    asset_id?: string;
    assigned_to?: string;
    overdue?: string;
};

export default function WorkOrdersIndex({
    workOrders,
    filters,
    options,
    assets,
    users,
}: {
    workOrders: Paginated<WorkOrderRow>;
    filters: Filters;
    options: {
        statuses: LookupOption[];
        priorities: LookupOption[];
        types: LookupOption[];
    };
    assets: Array<{ id: number; code: string; name: string }>;
    users: Array<{ value: number; label: string }>;
}) {
    const can = useCan();
    const [form, setForm] = useState<Filters>({
        search: filters.search ?? '',
        status_id: filters.status_id ?? '',
        priority_id: filters.priority_id ?? '',
        type_id: filters.type_id ?? '',
        asset_id: filters.asset_id ?? '',
        assigned_to: filters.assigned_to ?? '',
        overdue: filters.overdue ?? '',
    });

    const submit: FormEventHandler = (event) => {
        event.preventDefault();
        router.get('/work-orders', form, {
            preserveState: true,
            replace: true,
        });
    };

    const reset = () => {
        setForm({
            search: '',
            status_id: '',
            priority_id: '',
            type_id: '',
            asset_id: '',
            assigned_to: '',
            overdue: '',
        });
        router.get('/work-orders', {}, { preserveState: true, replace: true });
    };

    const renderOptions = (items: LookupOption[]) => (
        <>
            <option value="">All</option>
            {items.map((item) => (
                <option key={item.value} value={item.value}>
                    {item.label}
                </option>
            ))}
        </>
    );

    return (
        <AuthenticatedLayout>
            <Head title="Work orders" />

            <PageHeader
                title="Work orders"
                description="Corrective, preventive and emergency maintenance jobs."
                actions={
                    can('work_orders.create') ? (
                        <LinkButton
                            href="/work-orders/create"
                            variant="secondary"
                            size="sm"
                        >
                            <Plus className="h-4 w-4" />
                            New work order
                        </LinkButton>
                    ) : undefined
                }
            />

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
                            placeholder="Search number, title or asset"
                            className="block w-full rounded-lg border border-slate-400/80 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-500 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                        />
                    </div>
                    <Select
                        className="w-40"
                        value={form.status_id}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                status_id: event.target.value,
                            }))
                        }
                    >
                        {renderOptions(options.statuses)}
                    </Select>
                    <Select
                        className="w-32"
                        value={form.priority_id}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                priority_id: event.target.value,
                            }))
                        }
                    >
                        {renderOptions(options.priorities)}
                    </Select>
                    <Select
                        className="w-36"
                        value={form.type_id}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                type_id: event.target.value,
                            }))
                        }
                    >
                        {renderOptions(options.types)}
                    </Select>
                    <Select
                        className="w-44"
                        value={form.asset_id}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                asset_id: event.target.value,
                            }))
                        }
                    >
                        <option value="">All assets</option>
                        {assets.map((asset) => (
                            <option key={asset.id} value={asset.id}>
                                {asset.code} · {asset.name}
                            </option>
                        ))}
                    </Select>
                    <Select
                        className="w-40"
                        value={form.assigned_to}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                assigned_to: event.target.value,
                            }))
                        }
                    >
                        <option value="">All assignees</option>
                        {users.map((user) => (
                            <option key={user.value} value={user.value}>
                                {user.label}
                            </option>
                        ))}
                    </Select>
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
                        <input
                            type="checkbox"
                            checked={form.overdue === '1'}
                            onChange={(event) =>
                                setForm((current) => ({
                                    ...current,
                                    overdue: event.target.checked ? '1' : '',
                                }))
                            }
                            className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                        />
                        Overdue only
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

                {workOrders.data.length === 0 ? (
                    <EmptyState
                        icon={ClipboardList}
                        title="No work orders found"
                        description="Adjust the filters or create a new work order."
                        action={
                            can('work_orders.create') ? (
                                <LinkButton href="/work-orders/create" size="sm">
                                    <Plus className="h-4 w-4" />
                                    New work order
                                </LinkButton>
                            ) : undefined
                        }
                    />
                ) : (
                    <>
                        <Table>
                            <thead>
                                <tr>
                                    <Th>Work order</Th>
                                    <Th>Asset</Th>
                                    <Th>Status</Th>
                                    <Th>Priority</Th>
                                    <Th>Assignee</Th>
                                    <Th>Due</Th>
                                    <Th>Cost</Th>
                                    <Th className="text-right">Actions</Th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {workOrders.data.map((wo) => (
                                    <tr
                                        key={wo.id}
                                        className="hover:bg-slate-50/70"
                                    >
                                        <Td>
                                            <Link
                                                href={`/work-orders/${wo.id}`}
                                                className="group block"
                                            >
                                                <CodeBadge tone="teal">
                                                    {wo.number}
                                                </CodeBadge>
                                                <span className="mt-1 block max-w-[240px] truncate text-xs font-medium text-slate-600 group-hover:text-teal-700">
                                                    {wo.title}
                                                </span>
                                            </Link>
                                        </Td>
                                        <Td>{wo.asset ?? '—'}</Td>
                                        <Td>
                                            <StatusBadge
                                                code={wo.status_code}
                                                label={wo.status}
                                            />
                                        </Td>
                                        <Td>
                                            <Badge
                                                tone={
                                                    wo.priority_code === 'URGENT'
                                                        ? 'bg-red-50 text-red-700 ring-red-600/20'
                                                        : wo.priority_code === 'HIGH'
                                                          ? 'bg-orange-50 text-orange-700 ring-orange-600/20'
                                                          : 'bg-slate-100 text-slate-600 ring-slate-500/20'
                                                }
                                            >
                                                {wo.priority ?? '—'}
                                            </Badge>
                                        </Td>
                                        <Td>{wo.assignee ?? 'Unassigned'}</Td>
                                        <Td>
                                            <span
                                                className={
                                                    wo.is_overdue
                                                        ? 'font-semibold text-red-600'
                                                        : ''
                                                }
                                            >
                                                {formatDate(wo.scheduled_end)}
                                            </span>
                                        </Td>
                                        <Td>{formatCurrency(wo.total_cost)}</Td>
                                        <Td>
                                            <div className="flex items-center justify-end gap-1.5">
                                                <RowActionLink
                                                    href={`/work-orders/${wo.id}`}
                                                    tone="view"
                                                    icon={Eye}
                                                >
                                                    View
                                                </RowActionLink>
                                                {can('work_orders.update') && (
                                                    <RowActionLink
                                                        href={`/work-orders/${wo.id}/edit`}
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
                            links={workOrders.links}
                            from={workOrders.from}
                            to={workOrders.to}
                            total={workOrders.total}
                        />
                    </>
                )}
            </Card>
        </AuthenticatedLayout>
    );
}
