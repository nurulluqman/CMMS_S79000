import { Head, router } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowDownToLine,
    CalendarRange,
    CheckCircle2,
    ClipboardList,
    Clock,
    DollarSign,
    Gauge,
    ShieldCheck,
    Timer,
    TrendingUp,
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
    PageHeader,
    ProgressBar,
    StatCard,
    Table,
    Td,
    Th,
} from '@/Components/ui';
import {
    formatCurrency,
    formatDate,
    formatNumber,
} from '@/lib/utils';

type ReportProps = {
    filters: { from: string; to: string };
    summary: {
        total_work_orders: number;
        completed_work_orders: number;
        overdue_work_orders: number;
        mttr_hours: number;
        downtime_hours: number;
        total_cost: number;
        pm_compliance: number;
        inventory_value: number;
        low_stock_count: number;
    };
    byStatus: Array<{
        label: string | null;
        code: string | null;
        total: number;
        cost: number;
    }>;
    byType: Array<{
        label: string | null;
        code: string | null;
        total: number;
        cost: number;
    }>;
    costByAsset: Array<{
        asset: string | null;
        code: string | null;
        total: number;
        cost: number;
    }>;
    overdueWorkOrders: Array<{
        id: number;
        number: string;
        title: string;
        asset: string | null;
        status: string | null;
        priority: string | null;
        scheduled_end: string | null;
    }>;
};

export default function ReportsIndex({
    filters,
    summary,
    byStatus,
    byType,
    costByAsset,
    overdueWorkOrders,
}: ReportProps) {
    const can = useCan();
    const [from, setFrom] = useState(filters.from);
    const [to, setTo] = useState(filters.to);
    const maxStatus = Math.max(...byStatus.map((item) => item.total), 1);
    const maxType = Math.max(...byType.map((item) => item.total), 1);
    const statusTone = (code?: string | null) => {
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
    const typeTone = (code?: string | null) => {
        switch (code) {
            case 'PREVENTIVE':
                return 'teal' as const;
            case 'CORRECTIVE':
                return 'amber' as const;
            case 'EMERGENCY':
                return 'red' as const;
            default:
                return 'blue' as const;
        }
    };

    const submit: FormEventHandler = (event) => {
        event.preventDefault();
        router.get('/reports', { from, to }, { preserveState: true });
    };

    const exportUrl = (type: string) =>
        `/reports/export?type=${type}&from=${filters.from}&to=${filters.to}`;

    return (
        <AuthenticatedLayout>
            <Head title="Reports" />

            <PageHeader
                title="Reports & analytics"
                description="Maintenance performance, cost and inventory insights."
                actions={
                    can('reports.export') ? (
                        <>
                            <a
                                href={exportUrl('work_orders')}
                                className="inline-flex items-center gap-2 rounded-lg border border-slate-400 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-sm hover:border-slate-500 hover:bg-slate-50"
                            >
                                <ArrowDownToLine
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                                Export work orders
                            </a>
                            <a
                                href={exportUrl('inventory')}
                                className="inline-flex items-center gap-2 rounded-lg border border-slate-400 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-sm hover:border-slate-500 hover:bg-slate-50"
                            >
                                <ArrowDownToLine
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                                Export inventory
                            </a>
                        </>
                    ) : undefined
                }
            />

            <Card className="mb-5">
                <form
                    onSubmit={submit}
                    className="flex flex-wrap items-end gap-3 px-5 py-4"
                >
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                        <CalendarRange className="h-4 w-4" />
                        Reporting period
                    </div>
                    <label className="text-sm font-medium text-slate-700">
                        From
                        <input
                            type="date"
                            value={from}
                            onChange={(event) => setFrom(event.target.value)}
                            className="ml-2 rounded-lg border border-slate-400 bg-white px-2.5 py-1.5 text-sm text-slate-900 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                        />
                    </label>
                    <label className="text-sm font-medium text-slate-700">
                        To
                        <input
                            type="date"
                            value={to}
                            onChange={(event) => setTo(event.target.value)}
                            className="ml-2 rounded-lg border border-slate-400 bg-white px-2.5 py-1.5 text-sm text-slate-900 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                        />
                    </label>
                    <Button type="submit" variant="outline" size="sm">
                        Apply
                    </Button>
                </form>
            </Card>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    label="Work orders"
                    value={summary.total_work_orders}
                    hint={`${summary.completed_work_orders} completed`}
                    icon={ClipboardList}
                    tone="teal"
                />
                <StatCard
                    label="Overdue"
                    value={summary.overdue_work_orders}
                    hint="Open past scheduled end"
                    icon={AlertTriangle}
                    tone={summary.overdue_work_orders > 0 ? 'red' : 'slate'}
                />
                <StatCard
                    label="MTTR"
                    value={`${formatNumber(summary.mttr_hours, 1)} h`}
                    hint="Mean time to repair"
                    icon={Clock}
                    tone="blue"
                />
                <StatCard
                    label="Downtime"
                    value={`${formatNumber(summary.downtime_hours, 1)} h`}
                    hint="Total recorded downtime"
                    icon={Timer}
                    tone="amber"
                />
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    label="Maintenance cost"
                    value={formatCurrency(summary.total_cost)}
                    icon={DollarSign}
                    tone="slate"
                />
                <StatCard
                    label="PM compliance"
                    value={`${summary.pm_compliance}%`}
                    hint="Preventive work completed"
                    icon={ShieldCheck}
                    tone="teal"
                />
                <StatCard
                    label="Inventory value"
                    value={formatCurrency(summary.inventory_value)}
                    icon={TrendingUp}
                    tone="blue"
                />
                <StatCard
                    label="Low stock"
                    value={summary.low_stock_count}
                    hint="Items needing reorder"
                    icon={Gauge}
                    tone={summary.low_stock_count > 0 ? 'red' : 'slate'}
                />
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader
                        title="Work orders by status"
                        description="Volume and cost distribution"
                    />
                    <CardBody className="space-y-3">
                        {byStatus.length === 0 ? (
                            <p className="text-sm text-slate-600">
                                No work orders in this period.
                            </p>
                        ) : (
                            byStatus.map((item) => (
                                <div key={item.code ?? item.label}>
                                    <div className="mb-1 flex items-center justify-between gap-3 text-xs">
                                        <span className="font-semibold text-slate-700">
                                            {item.label ?? 'Unknown'}
                                        </span>
                                        <span className="font-medium text-slate-600">
                                            {item.total} ·{' '}
                                            {formatCurrency(item.cost)}
                                        </span>
                                    </div>
                                    <ProgressBar
                                        value={(item.total / maxStatus) * 100}
                                        tone={statusTone(item.code)}
                                    />
                                </div>
                            ))
                        )}
                    </CardBody>
                </Card>

                <Card>
                    <CardHeader
                        title="Work orders by type"
                        description="Corrective vs preventive mix"
                    />
                    <CardBody className="space-y-3">
                        {byType.length === 0 ? (
                            <p className="text-sm text-slate-600">
                                No work orders in this period.
                            </p>
                        ) : (
                            byType.map((item) => (
                                <div key={item.code ?? item.label}>
                                    <div className="mb-1 flex items-center justify-between gap-3 text-xs">
                                        <span className="font-semibold text-slate-700">
                                            {item.label ?? 'Unknown'}
                                        </span>
                                        <span className="font-medium text-slate-600">
                                            {item.total} ·{' '}
                                            {formatCurrency(item.cost)}
                                        </span>
                                    </div>
                                    <ProgressBar
                                        value={(item.total / maxType) * 100}
                                        tone={typeTone(item.code)}
                                    />
                                </div>
                            ))
                        )}
                    </CardBody>
                </Card>
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-2">
                <Card>
                    <CardHeader
                        title="Cost by asset"
                        description="Top assets by maintenance spend"
                    />
                    {costByAsset.length === 0 ? (
                        <EmptyState
                            icon={DollarSign}
                            title="No cost data"
                            description="Work order costs will appear here."
                        />
                    ) : (
                        <Table>
                            <thead>
                                <tr>
                                    <Th>Asset</Th>
                                    <Th>Work orders</Th>
                                    <Th>Cost</Th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {costByAsset.map((row) => (
                                    <tr key={row.code ?? row.asset}>
                                        <Td>
                                            <span className="block text-sm font-semibold text-slate-900">
                                                {row.asset}
                                            </span>
                                            {row.code && (
                                                <span className="mt-1 block">
                                                    <CodeBadge tone="blue">
                                                        {row.code}
                                                    </CodeBadge>
                                                </span>
                                            )}
                                        </Td>
                                        <Td>{row.total}</Td>
                                        <Td className="font-semibold text-slate-900">
                                            {formatCurrency(row.cost)}
                                        </Td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    )}
                </Card>

                <Card>
                    <CardHeader
                        title="Overdue work orders"
                        description="Open jobs past their scheduled end"
                    />
                    {overdueWorkOrders.length === 0 ? (
                        <EmptyState
                            icon={CheckCircle2}
                            title="No overdue work orders"
                            description="All open jobs are within schedule."
                        />
                    ) : (
                        <Table>
                            <thead>
                                <tr>
                                    <Th>Work order</Th>
                                    <Th>Asset</Th>
                                    <Th>Priority</Th>
                                    <Th>Due</Th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {overdueWorkOrders.map((wo) => (
                                    <tr key={wo.id}>
                                        <Td>
                                            <CodeBadge tone="teal">
                                                {wo.number}
                                            </CodeBadge>
                                            <span className="mt-1 block max-w-[220px] truncate text-xs font-medium text-slate-600">
                                                {wo.title}
                                            </span>
                                        </Td>
                                        <Td>{wo.asset ?? '—'}</Td>
                                        <Td>
                                            <Badge tone="bg-red-50 text-red-700 ring-red-600/20">
                                                {wo.priority ?? '—'}
                                            </Badge>
                                        </Td>
                                        <Td className="font-semibold text-red-600">
                                            {formatDate(wo.scheduled_end)}
                                        </Td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    )}
                </Card>
            </div>
        </AuthenticatedLayout>
    );
}
