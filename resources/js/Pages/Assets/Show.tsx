import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    CalendarClock,
    ClipboardList,
    DollarSign,
    Gauge,
    Pencil,
    Play,
    Plus,
    QrCode,
    Trash2,
    Wrench,
} from 'lucide-react';
import { useState } from 'react';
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
    RowActionButton,
    StatCard,
    StatusBadge,
    Table,
    Td,
    Textarea,
    Th,
} from '@/Components/ui';
import {
    formatCurrency,
    formatDate,
    formatDateTime,
    formatNumber,
} from '@/lib/utils';

type Asset = {
    id: number;
    code: string;
    name: string;
    description: string | null;
    manufacturer: string | null;
    model: string | null;
    serial_no: string | null;
    purchase_date: string | null;
    warranty_expiry: string | null;
    current_meter: string | number;
    qr_token: string | null;
    is_active: boolean;
    category?: { name: string } | null;
    status?: { name: string; code: string } | null;
    criticality?: { name: string; code: string } | null;
    location?: { name: string } | null;
    department?: { name: string } | null;
    yard?: { name: string } | null;
    meter_type?: { name: string } | null;
    maintenance_plans: Array<{
        id: number;
        code: string;
        name: string;
        frequency_type: string;
        interval_value: number;
        interval_unit: string;
        next_due_at: string | null;
        is_active: boolean;
        priority?: { name: string } | null;
    }>;
    work_orders: Array<{
        id: number;
        number: string;
        title: string;
        scheduled_end: string | null;
        status?: { name: string; code: string } | null;
        priority?: { name: string; code: string } | null;
        assignee?: { name: string } | null;
    }>;
    meters: Array<{
        id: number;
        reading: string | number;
        reading_date: string;
        notes: string | null;
        recorder?: { name: string } | null;
    }>;
    documents: Array<{
        id: number;
        title: string;
        file_path: string;
        expiry_date: string | null;
        category?: { name: string } | null;
    }>;
};

export default function ShowAsset({
    asset,
    stats,
}: {
    asset: Asset;
    stats: {
        open_work_orders: number;
        total_work_orders: number;
        active_plans: number;
        total_cost: number;
    };
}) {
    const can = useCan();
    const [meterOpen, setMeterOpen] = useState(false);
    const meterForm = useForm({
        reading: '',
        reading_date: new Date().toISOString().slice(0, 10),
        notes: '',
    });

    const submitMeter = (event?: { preventDefault: () => void }) => {
        event?.preventDefault();
        meterForm.post(`/assets/${asset.id}/meters`, {
            preserveScroll: true,
            onSuccess: () => {
                meterForm.reset('reading', 'notes');
                setMeterOpen(false);
            },
        });
    };

    const generatePlan = (planId: number) => {
        if (
            window.confirm(
                'Generate a work order from this preventive maintenance plan?',
            )
        ) {
            router.post(`/pm-plans/${planId}/generate`, {}, { preserveScroll: true });
        }
    };

    return (
        <AuthenticatedLayout>
            <Head title={asset.name} />

            <PageHeader
                title={`${asset.code} · ${asset.name}`}
                description={asset.category?.name ?? 'Asset details'}
                backHref="/assets"
                actions={
                    <>
                        {can('assets.update') && (
                            <LinkButton
                                href={`/assets/${asset.id}/edit`}
                                variant="outline"
                                size="sm"
                            >
                                <Pencil className="h-4 w-4" />
                                Edit asset
                            </LinkButton>
                        )}
                        {can('assets.delete') && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    if (
                                        window.confirm(
                                            `Delete ${asset.code} · ${asset.name}? This cannot be undone.`,
                                        )
                                    ) {
                                        router.delete(`/assets/${asset.id}`);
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
                <CodeBadge tone="blue">{asset.code}</CodeBadge>
                <StatusBadge
                    code={asset.status?.code}
                    label={asset.status?.name}
                />
                <Badge
                    tone={
                        asset.criticality?.code === 'CRITICAL'
                            ? 'bg-red-50 text-red-700 ring-red-600/20'
                            : asset.criticality?.code === 'HIGH'
                              ? 'bg-orange-50 text-orange-700 ring-orange-600/20'
                              : 'bg-slate-100 text-slate-600 ring-slate-500/20'
                    }
                >
                    {asset.criticality?.name ?? 'No criticality'}
                </Badge>
                {!asset.is_active && (
                    <Badge tone="bg-slate-100 text-slate-500 ring-slate-400/20">
                        Inactive
                    </Badge>
                )}
                <span className="text-xs font-medium text-slate-600">
                    {asset.location?.name ?? 'No location'} ·{' '}
                    {asset.department?.name ?? 'No department'}
                </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    label="Open work orders"
                    value={stats.open_work_orders}
                    icon={ClipboardList}
                    tone={stats.open_work_orders > 0 ? 'amber' : 'teal'}
                />
                <StatCard
                    label="Total work orders"
                    value={stats.total_work_orders}
                    icon={Wrench}
                    tone="blue"
                />
                <StatCard
                    label="Active PM plans"
                    value={stats.active_plans}
                    icon={CalendarClock}
                    tone="teal"
                />
                <StatCard
                    label="Total maintenance cost"
                    value={formatCurrency(stats.total_cost)}
                    icon={DollarSign}
                    tone="slate"
                />
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-3">
                <Card className="xl:col-span-1">
                    <CardHeader title="Asset details" />
                    <CardBody className="space-y-3 text-sm">
                        {[
                            ['Category', asset.category?.name],
                            ['Location', asset.location?.name],
                            ['Department', asset.department?.name],
                            ['Yard', asset.yard?.name],
                            ['Manufacturer', asset.manufacturer],
                            ['Model', asset.model],
                            ['Serial number', asset.serial_no],
                            ['Purchase date', formatDate(asset.purchase_date)],
                            ['Warranty expiry', formatDate(asset.warranty_expiry)],
                            [
                                'Meter',
                                `${formatNumber(asset.current_meter, 0)} ${asset.meter_type?.name ?? ''}`,
                            ],
                        ].map(([label, value]) => (
                            <div
                                key={label}
                                className="flex items-start justify-between gap-3 border-b border-slate-50 pb-2 last:border-0"
                            >
                                <span className="text-sm text-slate-600">
                                    {label}
                                </span>
                                <span className="text-right text-sm font-semibold text-slate-800">
                                    {value || '—'}
                                </span>
                            </div>
                        ))}
                        {asset.description && (
                            <p className="pt-1 text-sm leading-relaxed text-slate-600">
                                {asset.description}
                            </p>
                        )}
                        {asset.qr_token && (
                            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
                                <QrCode className="h-4 w-4" />
                                <span className="truncate">
                                    {asset.qr_token}
                                </span>
                            </div>
                        )}
                    </CardBody>
                </Card>

                <div className="space-y-6 xl:col-span-2">
                    <Card>
                        <CardHeader
                            title="Work orders"
                            description="Recent jobs for this asset"
                            action={
                                can('work_orders.create') ? (
                                    <Link
                                        href="/work-orders/create"
                                        className="text-xs font-semibold text-teal-700 hover:text-teal-800"
                                    >
                                        Create work order
                                    </Link>
                                ) : undefined
                            }
                        />
                        {asset.work_orders.length === 0 ? (
                            <EmptyState
                                icon={ClipboardList}
                                title="No work orders"
                                description="This asset has no maintenance history yet."
                            />
                        ) : (
                            <Table>
                                <thead>
                                    <tr>
                                        <Th>Work order</Th>
                                        <Th>Status</Th>
                                        <Th>Priority</Th>
                                        <Th>Assignee</Th>
                                        <Th>Due</Th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {asset.work_orders.map((wo) => (
                                        <tr key={wo.id}>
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
                                            <Td>
                                                <StatusBadge
                                                    code={wo.status?.code}
                                                    label={wo.status?.name}
                                                />
                                            </Td>
                                            <Td>{wo.priority?.name ?? '—'}</Td>
                                            <Td>{wo.assignee?.name ?? 'Unassigned'}</Td>
                                            <Td>{formatDate(wo.scheduled_end)}</Td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        )}
                    </Card>

                    <Card>
                        <CardHeader
                            title="Preventive maintenance plans"
                            description="Scheduled maintenance for this asset"
                        />
                        {asset.maintenance_plans.length === 0 ? (
                            <EmptyState
                                icon={CalendarClock}
                                title="No PM plans"
                                description="Create a plan to automate preventive maintenance."
                            />
                        ) : (
                            <Table>
                                <thead>
                                    <tr>
                                        <Th>Plan</Th>
                                        <Th>Frequency</Th>
                                        <Th>Next due</Th>
                                        <Th>Priority</Th>
                                        <Th className="text-right">Action</Th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {asset.maintenance_plans.map((plan) => (
                                        <tr key={plan.id}>
                                            <Td>
                                                <CodeBadge tone="violet">
                                                    {plan.code}
                                                </CodeBadge>
                                                <span className="mt-1 block max-w-[220px] truncate text-xs font-medium text-slate-600">
                                                    {plan.name}
                                                </span>
                                            </Td>
                                            <Td>
                                                Every {plan.interval_value}{' '}
                                                {plan.interval_unit}
                                            </Td>
                                            <Td>{formatDate(plan.next_due_at)}</Td>
                                            <Td>{plan.priority?.name ?? '—'}</Td>
                                            <Td className="text-right">
                                                {can('pm_plans.generate') && (
                                                    <RowActionButton
                                                        tone="primary"
                                                        icon={Play}
                                                        onClick={() =>
                                                            generatePlan(plan.id)
                                                        }
                                                    >
                                                        Generate
                                                    </RowActionButton>
                                                )}
                                            </Td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        )}
                    </Card>

                    <Card>
                        <CardHeader
                            title="Meter readings"
                            description="Latest readings recorded for this asset"
                            action={
                                can('assets.update') ? (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => setMeterOpen(true)}
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                        Add reading
                                    </Button>
                                ) : undefined
                            }
                        />
                        {asset.meters.length === 0 ? (
                            <EmptyState
                                icon={Gauge}
                                title="No meter readings"
                                description="Record the first reading to start tracking usage."
                            />
                        ) : (
                            <Table>
                                <thead>
                                    <tr>
                                        <Th>Date</Th>
                                        <Th>Reading</Th>
                                        <Th>Recorded by</Th>
                                        <Th>Notes</Th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {asset.meters.map((meter) => (
                                        <tr key={meter.id}>
                                            <Td>{formatDate(meter.reading_date)}</Td>
                                            <Td className="font-semibold text-slate-900">
                                                {formatNumber(meter.reading, 0)}
                                            </Td>
                                            <Td>{meter.recorder?.name ?? '—'}</Td>
                                            <Td>{meter.notes ?? '—'}</Td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        )}
                    </Card>
                </div>
            </div>

            <Modal
                open={meterOpen}
                onClose={() => setMeterOpen(false)}
                title="Add meter reading"
                description={`Record a new reading for ${asset.name}`}
                footer={
                    <>
                        <Button
                            variant="outline"
                            onClick={() => setMeterOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={submitMeter}
                            disabled={meterForm.processing}
                        >
                            Save reading
                        </Button>
                    </>
                }
            >
                <form onSubmit={submitMeter} className="space-y-4">
                    <Field
                        label="Reading"
                        error={meterForm.errors.reading}
                        required
                    >
                        <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={meterForm.data.reading}
                            onChange={(event) =>
                                meterForm.setData('reading', event.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Reading date"
                        error={meterForm.errors.reading_date}
                        required
                    >
                        <Input
                            type="date"
                            value={meterForm.data.reading_date}
                            onChange={(event) =>
                                meterForm.setData(
                                    'reading_date',
                                    event.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field label="Notes" error={meterForm.errors.notes}>
                        <Textarea
                            rows={3}
                            value={meterForm.data.notes}
                            onChange={(event) =>
                                meterForm.setData('notes', event.target.value)
                            }
                        />
                    </Field>
                </form>
            </Modal>
        </AuthenticatedLayout>
    );
}
