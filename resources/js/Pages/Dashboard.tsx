import { Head, Link } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    Boxes,
    CalendarClock,
    ClipboardList,
    DollarSign,
    Gauge,
    Plus,
    ShieldCheck,
    Timer,
    Wrench,
} from 'lucide-react';
import { useCan } from '@/Components/Can';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    Badge,
    Card,
    CardBody,
    CardHeader,
    CodeBadge,
    EmptyState,
    LinkButton,
    PageHeader,
    ProgressBar,
    StatCard,
    StatusBadge,
    Table,
    Td,
    Th,
} from '@/Components/ui';
import {
    formatCurrency,
    formatDate,
    formatNumber,
} from '@/lib/utils';
import { PageProps } from '@/types';
import { usePage } from '@inertiajs/react';

type DashboardProps = {
    stats: {
        total_assets: number;
        operational_assets: number;
        open_work_orders: number;
        overdue_work_orders: number;
        due_pm: number;
        low_stock: number;
        downtime_minutes_month: number;
        cost_month: number;
    };
    recentWorkOrders: Array<{
        id: number;
        number: string;
        title: string;
        asset: string | null;
        status: string | null;
        status_code: string | null;
        priority: string | null;
        priority_code: string | null;
        assignee: string | null;
        scheduled_end: string | null;
        is_overdue: boolean;
    }>;
    overduePm: Array<{
        id: number;
        code: string;
        name: string;
        asset: string | null;
        next_due_at: string | null;
        priority: string | null;
    }>;
    lowStock: Array<{
        id: number;
        sku: string;
        name: string;
        current_stock: number;
        reorder_level: number;
        uom: string | null;
        warehouse: string | null;
    }>;
    statusBreakdown: Array<{
        label: string;
        code: string | null;
        total: number;
    }>;
    monthlyCost: Array<{
        month: string;
        total: number;
    }>;
};

export default function Dashboard({
    stats,
    recentWorkOrders,
    overduePm,
    lowStock,
    statusBreakdown,
    monthlyCost,
}: DashboardProps) {
    const { auth } = usePage<PageProps>().props;
    const can = useCan();
    const maxStatus = Math.max(...statusBreakdown.map((item) => item.total), 1);
    const maxCost = Math.max(...monthlyCost.map((item) => item.total), 1);
    const statusBarTone = (code?: string | null) => {
        switch (code) {
            case 'OPEN':
                return 'amber' as const;
            case 'IN_PROGRESS':
                return 'blue' as const;
            case 'SUBMITTED':
                return 'violet' as const;
            case 'CLOSED':
                return 'emerald' as const;
            default:
                return 'slate' as const;
        }
    };

    return (
        <AuthenticatedLayout>
            <Head title="Dashboard" />

            <PageHeader
                title={`Good day, ${auth.user?.name?.split(' ')[0] ?? 'there'}`}
                description="Here is the current maintenance picture across AAB Shipyard."
                actions={
                    <>
                        {can('maintenance_requests.create') && (
                            <LinkButton
                                href="/maintenance-requests/create"
                                variant="outline"
                                size="sm"
                            >
                                <Plus className="h-4 w-4" />
                                New request
                            </LinkButton>
                        )}
                        {can('work_orders.create') && (
                            <LinkButton
                                href="/work-orders/create"
                                variant="secondary"
                                size="sm"
                            >
                                <Plus className="h-4 w-4" />
                                New work order
                            </LinkButton>
                        )}
                    </>
                }
            />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    label="Active assets"
                    value={formatNumber(stats.total_assets)}
                    hint={`${stats.operational_assets} operational`}
                    icon={Gauge}
                    tone="teal"
                />
                <StatCard
                    label="Open work orders"
                    value={formatNumber(stats.open_work_orders)}
                    hint={`${stats.overdue_work_orders} overdue`}
                    icon={ClipboardList}
                    tone={stats.overdue_work_orders > 0 ? 'red' : 'blue'}
                />
                <StatCard
                    label="PM due"
                    value={formatNumber(stats.due_pm)}
                    hint="Preventive plans past due"
                    icon={CalendarClock}
                    tone="amber"
                />
                <StatCard
                    label="Low stock"
                    value={formatNumber(stats.low_stock)}
                    hint="Items at or below reorder level"
                    icon={Boxes}
                    tone={stats.low_stock > 0 ? 'red' : 'slate'}
                />
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    label="Downtime this month"
                    value={`${formatNumber(stats.downtime_minutes_month / 60, 1)} h`}
                    icon={Timer}
                    tone="slate"
                />
                <StatCard
                    label="Maintenance cost"
                    value={formatCurrency(stats.cost_month)}
                    hint="Work orders created this month"
                    icon={DollarSign}
                    tone="teal"
                />
                <StatCard
                    label="PM compliance"
                    value={`${stats.open_work_orders > 0 ? Math.round(((stats.open_work_orders - stats.overdue_work_orders) / stats.open_work_orders) * 100) : 100}%`}
                    hint="Open work orders within schedule"
                    icon={ShieldCheck}
                    tone="blue"
                />
                <StatCard
                    label="Assets under maintenance"
                    value={formatNumber(
                        Math.max(stats.total_assets - stats.operational_assets, 0),
                    )}
                    icon={Wrench}
                    tone="amber"
                />
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-3">
                <Card className="xl:col-span-2">
                    <CardHeader
                        title="Recent work orders"
                        description="Latest jobs across the yard"
                        action={
                            can('work_orders.view') ? (
                                <Link
                                    href="/work-orders"
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
                                >
                                    View all <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                            ) : undefined
                        }
                    />
                    {recentWorkOrders.length === 0 ? (
                        <EmptyState
                            icon={ClipboardList}
                            title="No work orders yet"
                            description="Create the first work order to get started."
                        />
                    ) : (
                        <Table>
                            <thead>
                                <tr>
                                    <Th>Work order</Th>
                                    <Th>Asset</Th>
                                    <Th>Status</Th>
                                    <Th>Priority</Th>
                                    <Th>Due</Th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {recentWorkOrders.map((wo) => (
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
                                                <span className="mt-1 block max-w-[220px] truncate text-xs font-medium text-slate-600 group-hover:text-teal-700">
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
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    )}
                </Card>

                <div className="space-y-6">
                    <Card>
                        <CardHeader
                            title="Work orders by status"
                            description="Current distribution"
                        />
                        <CardBody className="space-y-3">
                            {statusBreakdown.length === 0 && (
                                <p className="text-sm text-slate-600">
                                    No data available.
                                </p>
                            )}
                            {statusBreakdown.map((item) => (
                                <div key={item.label}>
                                    <div className="mb-1 flex items-center justify-between gap-3 text-xs">
                                        <span className="font-semibold text-slate-700">
                                            {item.label}
                                        </span>
                                        <span className="font-bold text-slate-900">
                                            {item.total}
                                        </span>
                                    </div>
                                    <ProgressBar
                                        value={(item.total / maxStatus) * 100}
                                        tone={statusBarTone(item.code)}
                                    />
                                </div>
                            ))}
                        </CardBody>
                    </Card>

                    <Card>
                        <CardHeader
                            title="Cost trend"
                            description="Last six months"
                        />
                        <CardBody>
                            {monthlyCost.length === 0 ? (
                                <p className="text-sm text-slate-600">
                                    No cost data available.
                                </p>
                            ) : (
                                <div className="flex h-32 items-end gap-2">
                                    {monthlyCost.map((item) => (
                                        <div
                                            key={item.month}
                                            className="flex flex-1 flex-col items-center gap-1"
                                        >
                                            <div className="flex h-24 w-full items-end">
                                                <div
                                                    className="w-full rounded-t bg-teal-500/80 transition-all hover:bg-teal-600"
                                                    style={{
                                                        height: `${Math.max((item.total / maxCost) * 100, 4)}%`,
                                                    }}
                                                    title={formatCurrency(
                                                        item.total,
                                                    )}
                                                />
                                            </div>
                                            <span className="text-[9px] font-medium text-slate-400">
                                                {item.month.slice(5)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardBody>
                    </Card>
                </div>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader
                        title="Overdue preventive maintenance"
                        description="Plans that need attention"
                        action={
                            can('pm_plans.view') ? (
                                <Link
                                    href="/pm-plans?due=1"
                                    className="text-xs font-semibold text-teal-700 hover:text-teal-800"
                                >
                                    View plans
                                </Link>
                            ) : undefined
                        }
                    />
                    {overduePm.length === 0 ? (
                        <EmptyState
                            icon={CalendarClock}
                            title="No overdue PM"
                            description="All preventive plans are on schedule."
                        />
                    ) : (
                        <ul className="divide-y divide-slate-100">
                            {overduePm.map((plan) => (
                                <li
                                    key={plan.id}
                                    className="flex items-start justify-between gap-3 px-5 py-3"
                                >
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <CodeBadge tone="violet">
                                                {plan.code}
                                            </CodeBadge>
                                            <p className="text-sm font-semibold text-slate-900">
                                                {plan.name}
                                            </p>
                                        </div>
                                        <p className="mt-1 text-xs text-slate-600">
                                            {plan.asset}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <Badge tone="bg-red-50 text-red-700 ring-red-600/20">
                                            {formatDate(plan.next_due_at)}
                                        </Badge>
                                        <p className="mt-1 text-xs font-medium text-slate-600">
                                            {plan.priority}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>

                <Card>
                    <CardHeader
                        title="Low stock items"
                        description="At or below reorder level"
                        action={
                            can('inventory.view') ? (
                                <Link
                                    href="/inventory?low_stock=1"
                                    className="text-xs font-semibold text-teal-700 hover:text-teal-800"
                                >
                                    View inventory
                                </Link>
                            ) : undefined
                        }
                    />
                    {lowStock.length === 0 ? (
                        <EmptyState
                            icon={Boxes}
                            title="Stock levels are healthy"
                            description="No items are below their reorder level."
                        />
                    ) : (
                        <ul className="divide-y divide-slate-100">
                            {lowStock.map((item) => (
                                <li
                                    key={item.id}
                                    className="flex items-center justify-between gap-3 px-5 py-3"
                                >
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <CodeBadge tone="amber">
                                                {item.sku}
                                            </CodeBadge>
                                            <p className="text-sm font-semibold text-slate-900">
                                                {item.name}
                                            </p>
                                        </div>
                                        <p className="mt-1 text-xs text-slate-600">
                                            {item.warehouse}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-bold text-red-700">
                                            {formatNumber(item.current_stock, 2)}{' '}
                                            {item.uom}
                                        </p>
                                        <p className="text-xs font-medium text-slate-600">
                                            Reorder at{' '}
                                            {formatNumber(
                                                item.reorder_level,
                                                2,
                                            )}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>
            </div>

            <div className="mt-6 flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <p>
                    Demo environment: data is seeded for evaluation. Use the
                    administrator account to manage users, roles and master
                    data.
                </p>
            </div>
        </AuthenticatedLayout>
    );
}
