import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    CalendarClock,
    CheckCircle2,
    ClipboardList,
    Clock,
    DollarSign,
    Download,
    FileUp,
    Gauge,
    Paperclip,
    Pencil,
    Plus,
    Printer,
    ShieldCheck,
    Trash2,
    User,
    Wrench,
} from 'lucide-react';
import { ChangeEvent, FormEventHandler, useState } from 'react';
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
    RowActionAnchor,
    RowActionButton,
    Select,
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
import { LookupOption } from '@/types';

type WorkOrder = {
    id: number;
    number: string;
    title: string;
    description: string | null;
    approval_status: string;
    approved_at: string | null;
    scheduled_start: string | null;
    scheduled_end: string | null;
    actual_start: string | null;
    actual_end: string | null;
    submitted_at: string | null;
    return_reason: string | null;
    actual_hours: string | number | null;
    actual_meter: string | number | null;
    completion_notes: string | null;
    downtime_minutes: number;
    labor_cost: string | number;
    parts_cost: string | number;
    total_cost: string | number;
    created_at: string;
    status_id: number | null;
    asset?: {
        id: number;
        code: string;
        name: string;
        category?: { name: string } | null;
        location?: { name: string } | null;
    } | null;
    status?: { name: string; code: string } | null;
    priority?: { name: string; code: string } | null;
    type?: { name: string; code: string } | null;
    assignee?: { name: string } | null;
    supervisor?: { name: string } | null;
    requester?: { name: string } | null;
    approver?: { name: string } | null;
    maintenance_plan?: {
        id: number;
        code: string;
        name: string;
        frequency_type?: string;
    } | null;
    tasks: Array<{
        id: number;
        sequence: number;
        description: string;
        is_completed: boolean;
        completed_at: string | null;
        completed_by?: { name: string } | null;
    }>;
    labor: Array<{
        id: number;
        hours: string | number;
        hourly_rate: string | number;
        work_date: string;
        notes: string | null;
        user?: { name: string } | null;
        trade?: { name: string } | null;
    }>;
    parts: Array<{
        id: number;
        quantity: string | number;
        unit_cost: string | number;
        total_cost: string | number;
        issued_at: string | null;
        item?: { sku: string; name: string } | null;
        warehouse?: { name: string } | null;
    }>;
    attachments: Array<{
        id: number;
        file_path: string;
        file_name: string;
        mime_type: string | null;
        uploader?: { name: string } | null;
    }>;
    status_history: Array<{
        id: number;
        notes: string | null;
        created_at: string;
        from_status?: { name: string } | null;
        to_status?: { name: string } | null;
        user?: { name: string } | null;
    }>;
};

export default function ShowWorkOrder({
    workOrder,
    options,
    users,
    inventory,
}: {
    workOrder: WorkOrder;
    options: {
        statuses: LookupOption[];
        priorities: LookupOption[];
        types: LookupOption[];
        trades: LookupOption[];
    };
    users: Array<{ value: number; label: string; roles: string[] }>;
    inventory: Array<{
        id: number;
        sku: string;
        name: string;
        current_stock: string | number;
        unit_cost: string | number;
        uom?: { name: string } | null;
    }>;
}) {
    const can = useCan();
    const [laborOpen, setLaborOpen] = useState(false);
    const [partOpen, setPartOpen] = useState(false);
    const [uploading, setUploading] = useState(false);

    const statusValue = (code: string) =>
        options.statuses.find((status) => status.code === code)?.value ?? '';

    const startForm = useForm({
        status_id: statusValue('IN_PROGRESS') as number | '',
    });

    const submitForm = useForm<{
        status_id: number | '';
        notes: string;
        actual_end: string;
        actual_hours: string;
        actual_meter: string;
        completion_notes: string;
    }>({
        status_id: statusValue('SUBMITTED'),
        notes: '',
        actual_end: '',
        actual_hours: '',
        actual_meter: '',
        completion_notes: '',
    });

    const returnForm = useForm({
        status_id: statusValue('IN_PROGRESS') as number | '',
        return_reason: '',
        notes: '',
    });

    const closeForm = useForm({
        status_id: statusValue('CLOSED') as number | '',
        notes: '',
    });

    const taskForm = useForm({ description: '' });

    const laborForm = useForm<{
        user_id: number | '';
        trade_id: number | '';
        hours: string;
        hourly_rate: string;
        work_date: string;
        notes: string;
    }>({
        user_id: users[0]?.value ?? '',
        trade_id: options.trades[0]?.value ?? '',
        hours: '1',
        hourly_rate: '45',
        work_date: new Date().toISOString().slice(0, 10),
        notes: '',
    });

    const partForm = useForm<{
        inventory_item_id: number | '';
        quantity: string;
    }>({
        inventory_item_id: inventory[0]?.id ?? '',
        quantity: '1',
    });

    const startWork = () => {
        startForm.post(`/work-orders/${workOrder.id}/status`, {
            preserveScroll: true,
        });
    };

    const submitForClosure: FormEventHandler = (event) => {
        event.preventDefault();
        submitForm.post(`/work-orders/${workOrder.id}/status`, {
            preserveScroll: true,
        });
    };

    const returnToProgress: FormEventHandler = (event) => {
        event.preventDefault();
        returnForm.post(`/work-orders/${workOrder.id}/status`, {
            preserveScroll: true,
        });
    };

    const closeWorkOrder: FormEventHandler = (event) => {
        event.preventDefault();
        if (
            window.confirm(
                'Close this work order? This updates the maintenance plan baseline from the actual completion details.',
            )
        ) {
            closeForm.post(`/work-orders/${workOrder.id}/status`, {
                preserveScroll: true,
            });
        }
    };

    const submitTask: FormEventHandler = (event) => {
        event.preventDefault();
        taskForm.post(`/work-orders/${workOrder.id}/tasks`, {
            preserveScroll: true,
            onSuccess: () => taskForm.reset('description'),
        });
    };

    const submitLabor = (event?: { preventDefault: () => void }) => {
        event?.preventDefault();
        laborForm.post(`/work-orders/${workOrder.id}/labor`, {
            preserveScroll: true,
            onSuccess: () => {
                laborForm.reset('hours', 'notes');
                setLaborOpen(false);
            },
        });
    };

    const submitPart = (event?: { preventDefault: () => void }) => {
        event?.preventDefault();
        partForm.post(`/work-orders/${workOrder.id}/parts`, {
            preserveScroll: true,
            onSuccess: () => {
                partForm.reset('quantity');
                setPartOpen(false);
            },
        });
    };

    const toggleTask = (taskId: number) => {
        router.post(
            `/work-orders/${workOrder.id}/tasks/${taskId}/toggle`,
            {},
            { preserveScroll: true },
        );
    };

    const remove = () => {
        if (
            window.confirm(
                'Delete this work order? This action soft-deletes the record.',
            )
        ) {
            router.delete(`/work-orders/${workOrder.id}`);
        }
    };

    const uploadAttachment = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setUploading(true);
        router.post(
            `/work-orders/${workOrder.id}/attachments`,
            { file },
            {
                forceFormData: true,
                preserveScroll: true,
                onFinish: () => {
                    setUploading(false);
                    event.target.value = '';
                },
            },
        );
    };

    const selectedItem = inventory.find(
        (item) => item.id === partForm.data.inventory_item_id,
    );

    return (
        <AuthenticatedLayout>
            <Head title={workOrder.number} />

            <PageHeader
                title={`${workOrder.number} · ${workOrder.title}`}
                description={
                    workOrder.asset
                        ? `${workOrder.asset.code} · ${workOrder.asset.name}`
                        : 'No asset linked'
                }
                backHref="/work-orders"
                actions={
                    <>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.print()}
                        >
                            <Printer className="h-4 w-4" />
                            Print
                        </Button>
                        {can('work_orders.update') && (
                            <LinkButton
                                href={`/work-orders/${workOrder.id}/edit`}
                                variant="outline"
                                size="sm"
                            >
                                <Pencil className="h-4 w-4" />
                                Edit
                            </LinkButton>
                        )}
                        {can('work_orders.delete') && (
                            <Button variant="danger" size="sm" onClick={remove}>
                                <Trash2 className="h-4 w-4" />
                                Delete
                            </Button>
                        )}
                    </>
                }
            />

            <div className="mb-5 flex flex-wrap items-center gap-2">
                <CodeBadge tone="teal">{workOrder.number}</CodeBadge>
                <StatusBadge
                    code={workOrder.status?.code}
                    label={workOrder.status?.name}
                />
                <Badge
                    tone={
                        workOrder.priority?.code === 'URGENT'
                            ? 'bg-red-50 text-red-700 ring-red-600/20'
                            : workOrder.priority?.code === 'HIGH'
                              ? 'bg-orange-50 text-orange-700 ring-orange-600/20'
                              : 'bg-slate-100 text-slate-600 ring-slate-500/20'
                    }
                >
                    {workOrder.priority?.name ?? 'No priority'}
                </Badge>
                <Badge tone="bg-blue-50 text-blue-700 ring-blue-600/20">
                    {workOrder.type?.name ?? 'No type'}
                </Badge>
                <Badge
                    tone={
                        workOrder.approval_status === 'approved'
                            ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                            : workOrder.approval_status === 'rejected'
                              ? 'bg-red-50 text-red-700 ring-red-600/20'
                              : 'bg-amber-50 text-amber-700 ring-amber-600/20'
                    }
                >
                    Approval: {workOrder.approval_status}
                </Badge>
                <span className="text-xs font-medium text-slate-600">
                    Created {formatDateTime(workOrder.created_at)}
                </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Card className="p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
                        Scheduled
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                        {formatDateTime(workOrder.scheduled_start)}
                    </p>
                    <p className="text-xs font-medium text-slate-600">
                        to {formatDateTime(workOrder.scheduled_end)}
                    </p>
                </Card>
                <Card className="p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
                        Actual
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                        {formatDateTime(workOrder.actual_start)}
                    </p>
                    <p className="text-xs font-medium text-slate-600">
                        to {formatDateTime(workOrder.actual_end)}
                    </p>
                </Card>
                <Card className="p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
                        Downtime
                    </p>
                    <p className="mt-1 text-base font-bold text-amber-800">
                        {formatNumber(workOrder.downtime_minutes / 60, 1)} hours
                    </p>
                    <p className="text-xs font-medium text-slate-600">
                        {formatNumber(workOrder.downtime_minutes)} minutes
                    </p>
                </Card>
                <Card className="p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
                        Total cost
                    </p>
                    <p className="mt-1 text-base font-bold text-teal-800">
                        {formatCurrency(workOrder.total_cost)}
                    </p>
                    <p className="text-xs font-medium text-slate-600">
                        Labour {formatCurrency(workOrder.labor_cost)} · Parts{' '}
                        {formatCurrency(workOrder.parts_cost)}
                    </p>
                </Card>
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-3">
                <div className="space-y-6 xl:col-span-2">
                    <Card>
                        <CardHeader title="Description" />
                        <CardBody>
                            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                                {workOrder.description || 'No description provided.'}
                            </p>
                            {workOrder.completion_notes && (
                                <div className="mt-4 rounded-lg border border-emerald-100 bg-emerald-50/50 p-3">
                                    <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                                        Completion notes
                                    </p>
                                    <p className="mt-1 whitespace-pre-line text-sm text-slate-700">
                                        {workOrder.completion_notes}
                                    </p>
                                </div>
                            )}
                        </CardBody>
                    </Card>

                    <Card>
                        <CardHeader
                            title="Task checklist"
                            description={`${workOrder.tasks.filter((task) => task.is_completed).length} of ${workOrder.tasks.length} complete`}
                        />
                        <CardBody className="space-y-3">
                            {workOrder.tasks.length === 0 && (
                                <p className="text-xs text-slate-500">
                                    No tasks added yet.
                                </p>
                            )}
                            {workOrder.tasks.map((task) => (
                                <label
                                    key={task.id}
                                    className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-100 px-3 py-2 hover:bg-slate-50"
                                >
                                    <input
                                        type="checkbox"
                                        checked={task.is_completed}
                                        onChange={() => toggleTask(task.id)}
                                        disabled={!can('work_orders.update')}
                                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                                    />
                                    <span className="flex-1">
                                        <span
                                            className={
                                                task.is_completed
                                                    ? 'text-sm text-slate-400 line-through'
                                                    : 'text-sm text-slate-700'
                                            }
                                        >
                                            {task.sequence}. {task.description}
                                        </span>
                                        {task.is_completed && (
                                            <span className="mt-0.5 block text-[10px] text-slate-400">
                                                Completed{' '}
                                                {task.completed_by?.name
                                                    ? `by ${task.completed_by.name}`
                                                    : ''}{' '}
                                                {formatDateTime(
                                                    task.completed_at,
                                                )}
                                            </span>
                                        )}
                                    </span>
                                </label>
                            ))}
                            {can('work_orders.update') && (
                                <form
                                    onSubmit={submitTask}
                                    className="flex items-center gap-2 pt-1"
                                >
                                    <Input
                                        value={taskForm.data.description}
                                        onChange={(event) =>
                                            taskForm.setData(
                                                'description',
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Add a task step"
                                    />
                                    <Button
                                        type="submit"
                                        size="sm"
                                        variant="outline"
                                        disabled={
                                            taskForm.processing ||
                                            !taskForm.data.description
                                        }
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                        Add
                                    </Button>
                                </form>
                            )}
                        </CardBody>
                    </Card>

                    <Card>
                        <CardHeader
                            title="Labour"
                            description="Hours recorded against this job"
                            action={
                                can('work_orders.update') ? (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => setLaborOpen(true)}
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                        Add labour
                                    </Button>
                                ) : undefined
                            }
                        />
                        {workOrder.labor.length === 0 ? (
                            <EmptyState
                                icon={Clock}
                                title="No labour recorded"
                                description="Add labour entries as work progresses."
                            />
                        ) : (
                            <Table>
                                <thead>
                                    <tr>
                                        <Th>Technician</Th>
                                        <Th>Trade</Th>
                                        <Th>Date</Th>
                                        <Th>Hours</Th>
                                        <Th>Rate</Th>
                                        <Th>Cost</Th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {workOrder.labor.map((entry) => (
                                        <tr key={entry.id}>
                                            <Td>{entry.user?.name ?? '—'}</Td>
                                            <Td>{entry.trade?.name ?? '—'}</Td>
                                            <Td>{formatDate(entry.work_date)}</Td>
                                            <Td>{formatNumber(entry.hours, 2)}</Td>
                                            <Td>
                                                {formatCurrency(entry.hourly_rate)}
                                            </Td>
                                            <Td>
                                                {formatCurrency(
                                                    Number(entry.hours) *
                                                        Number(entry.hourly_rate),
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
                            title="Parts & materials"
                            description="Stock issued to this work order"
                            action={
                                can('work_orders.update') ? (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => setPartOpen(true)}
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                        Issue part
                                    </Button>
                                ) : undefined
                            }
                        />
                        {workOrder.parts.length === 0 ? (
                            <EmptyState
                                icon={Wrench}
                                title="No parts issued"
                                description="Issue spare parts from the store when required."
                            />
                        ) : (
                            <Table>
                                <thead>
                                    <tr>
                                        <Th>Item</Th>
                                        <Th>Warehouse</Th>
                                        <Th>Qty</Th>
                                        <Th>Unit cost</Th>
                                        <Th>Total</Th>
                                        <Th>Issued</Th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {workOrder.parts.map((part) => (
                                        <tr key={part.id}>
                                            <Td>
                                                <span className="block text-xs font-semibold text-slate-900">
                                                    {part.item?.sku}
                                                </span>
                                                <span className="block text-xs text-slate-500">
                                                    {part.item?.name}
                                                </span>
                                            </Td>
                                            <Td>{part.warehouse?.name ?? '—'}</Td>
                                            <Td>{formatNumber(part.quantity, 2)}</Td>
                                            <Td>
                                                {formatCurrency(part.unit_cost)}
                                            </Td>
                                            <Td>
                                                {formatCurrency(part.total_cost)}
                                            </Td>
                                            <Td>{formatDateTime(part.issued_at)}</Td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        )}
                    </Card>

                    <Card>
                        <CardHeader
                            title="Attachments"
                            description="Photos, reports and supporting documents"
                            action={
                                can('work_orders.update') ? (
                                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-400 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm hover:border-slate-500 hover:bg-slate-50">
                                        <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                                        {uploading ? 'Uploading…' : 'Upload'}
                                        <input
                                            type="file"
                                            className="hidden"
                                            onChange={uploadAttachment}
                                            disabled={uploading}
                                        />
                                    </label>
                                ) : undefined
                            }
                        />
                        {workOrder.attachments.length === 0 ? (
                            <EmptyState
                                icon={Paperclip}
                                title="No attachments"
                                description="Upload photos or documents to keep a record."
                            />
                        ) : (
                            <ul className="divide-y divide-slate-100">
                                {workOrder.attachments.map((attachment) => (
                                    <li
                                        key={attachment.id}
                                        className="flex items-center justify-between gap-3 px-5 py-3"
                                    >
                                        <div className="flex min-w-0 items-center gap-2">
                                            <Paperclip
                                                className="h-4 w-4 shrink-0 text-teal-600"
                                                aria-hidden="true"
                                            />
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-semibold text-slate-800">
                                                    {attachment.file_name}
                                                </p>
                                                <p className="text-xs text-slate-600">
                                                    {attachment.uploader?.name} ·{' '}
                                                    {attachment.mime_type}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-1.5">
                                            <RowActionAnchor
                                                href={`/storage/${attachment.file_path}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                tone="view"
                                                icon={Download}
                                            >
                                                Download
                                            </RowActionAnchor>
                                            {can('work_orders.update') && (
                                                <RowActionButton
                                                    tone="danger"
                                                    icon={Trash2}
                                                    onClick={() => {
                                                        if (
                                                            window.confirm(
                                                                'Remove this attachment?',
                                                            )
                                                        ) {
                                                            router.delete(
                                                                `/work-orders/${workOrder.id}/attachments/${attachment.id}`,
                                                                {
                                                                    preserveScroll: true,
                                                                },
                                                            );
                                                        }
                                                    }}
                                                >
                                                    Delete
                                                </RowActionButton>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Card>
                </div>

                <div className="space-y-6">
                    <Card>
                        <CardHeader title="Asset" />
                        <CardBody className="space-y-3">
                            {workOrder.asset ? (
                                <>
                                    <Link
                                        href={`/assets/${workOrder.asset.id}`}
                                        className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900 hover:text-teal-700"
                                    >
                                        <CodeBadge tone="blue">
                                            {workOrder.asset.code}
                                        </CodeBadge>
                                        <span>{workOrder.asset.name}</span>
                                    </Link>
                                    <div className="space-y-2 text-xs font-medium text-slate-600">
                                        <p>
                                            Category:{' '}
                                            {workOrder.asset.category?.name ??
                                                '—'}
                                        </p>
                                        <p>
                                            Location:{' '}
                                            {workOrder.asset.location?.name ??
                                                '—'}
                                        </p>
                                    </div>
                                </>
                            ) : (
                                <p className="text-xs text-slate-500">
                                    No asset linked.
                                </p>
                            )}
                        </CardBody>
                    </Card>

                    <Card>
                        <CardHeader title="Assignment" />
                        <CardBody className="space-y-3 text-xs">
                            {[
                                ['Assigned to', workOrder.assignee?.name],
                                ['Supervisor', workOrder.supervisor?.name],
                                ['Requested by', workOrder.requester?.name],
                                [
                                    'Maintenance plan',
                                    workOrder.maintenance_plan
                                        ? `${workOrder.maintenance_plan.code} · ${workOrder.maintenance_plan.name}`
                                        : null,
                                ],
                            ].map(([label, value]) => (
                                <div
                                    key={label}
                                    className="flex items-start justify-between gap-3 border-b border-slate-50 pb-2 last:border-0"
                                >
                                    <span className="text-slate-600">
                                        {label}
                                    </span>
                                    <span className="text-right font-medium text-slate-800">
                                        {value || '—'}
                                    </span>
                                </div>
                            ))}
                        </CardBody>
                    </Card>

                    <Card>
                        <CardHeader title="Closure record" />
                        <CardBody className="space-y-2 text-xs">
                            <div className="flex items-center justify-between">
                                <span className="text-slate-600">Status</span>
                                <Badge
                                    tone={
                                        workOrder.approval_status === 'approved'
                                            ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                                            : workOrder.approval_status ===
                                                'rejected'
                                              ? 'bg-red-50 text-red-700 ring-red-600/20'
                                              : 'bg-amber-50 text-amber-700 ring-amber-600/20'
                                    }
                                >
                                    {workOrder.approval_status}
                                </Badge>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-600">Submitted at</span>
                                <span className="font-medium text-slate-800">
                                    {formatDateTime(workOrder.submitted_at)}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">Actual hours</span>
                                <span className="font-medium text-slate-800">
                                    {workOrder.actual_hours !== null
                                        ? formatNumber(workOrder.actual_hours, 2)
                                        : '—'}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">Actual meter</span>
                                <span className="font-medium text-slate-800">
                                    {workOrder.actual_meter !== null
                                        ? formatNumber(workOrder.actual_meter, 2)
                                        : '—'}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">Approved by</span>
                                <span className="font-medium text-slate-800">
                                    {workOrder.approver?.name ?? '—'}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">Approved at</span>
                                <span className="font-medium text-slate-800">
                                    {formatDateTime(workOrder.approved_at)}
                                </span>
                            </div>
                            {workOrder.return_reason && (
                                <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-amber-900">
                                    <p className="text-[10px] font-semibold uppercase tracking-wide">
                                        Last return reason
                                    </p>
                                    <p className="mt-1">{workOrder.return_reason}</p>
                                </div>
                            )}
                        </CardBody>
                    </Card>

                    {workOrder.status?.code === 'OPEN' &&
                        can('work_orders.update') && (
                            <Card>
                                <CardHeader
                                    title="Workflow"
                                    description="Open → In progress"
                                />
                                <CardBody>
                                    <p className="mb-3 text-xs text-slate-500">
                                        Start this work order when the technician
                                        begins work. Actual start time is recorded
                                        automatically.
                                    </p>
                                    <Button
                                        type="button"
                                        className="w-full"
                                        size="sm"
                                        onClick={startWork}
                                        disabled={
                                            startForm.processing ||
                                            !startForm.data.status_id
                                        }
                                    >
                                        Start work
                                    </Button>
                                </CardBody>
                            </Card>
                        )}

                    {workOrder.status?.code === 'IN_PROGRESS' &&
                        can('work_orders.update') && (
                            <Card>
                                <CardHeader
                                    title="Submit for closure"
                                    description="In progress → Submitted"
                                />
                                <CardBody>
                                    <form
                                        onSubmit={submitForClosure}
                                        className="space-y-3"
                                    >
                                        <Field
                                            label="Actual completion"
                                            error={submitForm.errors.actual_end}
                                            required
                                        >
                                            <Input
                                                type="datetime-local"
                                                value={
                                                    submitForm.data.actual_end
                                                }
                                                onChange={(event) =>
                                                    submitForm.setData(
                                                        'actual_end',
                                                        event.target.value,
                                                    )
                                                }
                                            />
                                        </Field>
                                        <Field
                                            label="Actual hours"
                                            error={
                                                submitForm.errors.actual_hours
                                            }
                                            required
                                        >
                                            <Input
                                                type="number"
                                                step="0.01"
                                                min="0.01"
                                                value={
                                                    submitForm.data
                                                        .actual_hours
                                                }
                                                onChange={(event) =>
                                                    submitForm.setData(
                                                        'actual_hours',
                                                        event.target.value,
                                                    )
                                                }
                                            />
                                        </Field>
                                        <Field
                                            label="Actual meter reading"
                                            error={
                                                submitForm.errors.actual_meter
                                            }
                                            hint="Required for running-hour or dual-trigger plans; optional otherwise."
                                        >
                                            <Input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                value={
                                                    submitForm.data
                                                        .actual_meter
                                                }
                                                onChange={(event) =>
                                                    submitForm.setData(
                                                        'actual_meter',
                                                        event.target.value,
                                                    )
                                                }
                                            />
                                        </Field>
                                        <Field
                                            label="Completion notes"
                                            error={
                                                submitForm.errors
                                                    .completion_notes
                                            }
                                            required
                                        >
                                            <Textarea
                                                rows={3}
                                                value={
                                                    submitForm.data
                                                        .completion_notes
                                                }
                                                onChange={(event) =>
                                                    submitForm.setData(
                                                        'completion_notes',
                                                        event.target.value,
                                                    )
                                                }
                                                placeholder="Work performed, findings and evidence reference"
                                            />
                                        </Field>
                                        <Button
                                            type="submit"
                                            className="w-full"
                                            size="sm"
                                            disabled={
                                                submitForm.processing ||
                                                !submitForm.data.status_id
                                            }
                                        >
                                            Submit for closure
                                        </Button>
                                    </form>
                                </CardBody>
                            </Card>
                        )}

                    {workOrder.status?.code === 'SUBMITTED' &&
                        can('work_orders.close') && (
                            <Card>
                                <CardHeader
                                    title="Chief Engineer decision"
                                    description="Submitted → Closed or return to In progress"
                                />
                                <CardBody className="space-y-5">
                                    <form
                                        onSubmit={closeWorkOrder}
                                        className="space-y-3"
                                    >
                                        <Field
                                            label="Closure note"
                                            error={closeForm.errors.notes}
                                        >
                                            <Textarea
                                                rows={2}
                                                value={closeForm.data.notes}
                                                onChange={(event) =>
                                                    closeForm.setData(
                                                        'notes',
                                                        event.target.value,
                                                    )
                                                }
                                                placeholder="Optional closure note"
                                            />
                                        </Field>
                                        <Button
                                            type="submit"
                                            className="w-full"
                                            size="sm"
                                            disabled={
                                                closeForm.processing ||
                                                !closeForm.data.status_id
                                            }
                                        >
                                            <ShieldCheck className="h-3.5 w-3.5" />
                                            Close work order
                                        </Button>
                                    </form>

                                    <div className="border-t border-slate-100 pt-4">
                                        <form
                                            onSubmit={returnToProgress}
                                            className="space-y-3"
                                        >
                                            <Field
                                                label="Return reason"
                                                error={
                                                    returnForm.errors
                                                        .return_reason
                                                }
                                                required
                                            >
                                                <Textarea
                                                    rows={2}
                                                    value={
                                                        returnForm.data
                                                            .return_reason
                                                    }
                                                    onChange={(event) =>
                                                        returnForm.setData(
                                                            'return_reason',
                                                            event.target.value,
                                                        )
                                                    }
                                                    placeholder="Explain what must be corrected before resubmission"
                                                />
                                            </Field>
                                            <Button
                                                type="submit"
                                                className="w-full"
                                                size="sm"
                                                variant="outline"
                                                disabled={
                                                    returnForm.processing ||
                                                    !returnForm.data.status_id
                                                }
                                            >
                                                Return to In progress
                                            </Button>
                                        </form>
                                    </div>
                                </CardBody>
                            </Card>
                        )}

                    {workOrder.status?.code === 'SUBMITTED' &&
                        !can('work_orders.close') && (
                            <Card>
                                <CardHeader title="Workflow" />
                                <CardBody>
                                    <p className="text-xs text-slate-500">
                                        Submitted and awaiting Chief Engineer
                                        closure.
                                    </p>
                                </CardBody>
                            </Card>
                        )}

                    <Card>
                        <CardHeader title="Cost breakdown" />
                        <CardBody className="space-y-2 text-xs">
                            <div className="flex justify-between">
                                <span className="text-slate-500">Labour</span>
                                <span className="font-medium text-slate-800">
                                    {formatCurrency(workOrder.labor_cost)}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Parts</span>
                                <span className="font-medium text-slate-800">
                                    {formatCurrency(workOrder.parts_cost)}
                                </span>
                            </div>
                            <div className="flex justify-between border-t border-slate-100 pt-2 text-sm">
                                <span className="font-semibold text-slate-700">
                                    Total
                                </span>
                                <span className="font-bold text-slate-900">
                                    {formatCurrency(workOrder.total_cost)}
                                </span>
                            </div>
                        </CardBody>
                    </Card>
                </div>
            </div>

            <Card className="mt-6">
                <CardHeader
                    title="Status history"
                    description="Audit trail of workflow changes"
                />
                {workOrder.status_history.length === 0 ? (
                    <EmptyState
                        icon={ClipboardList}
                        title="No status history"
                        description="Status changes will appear here."
                    />
                ) : (
                    <CardBody>
                        <ol className="space-y-4">
                            {workOrder.status_history.map((history) => (
                                <li key={history.id} className="flex gap-3">
                                    <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-600">
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-slate-800">
                                            {history.from_status?.name
                                                ? `${history.from_status.name} → `
                                                : ''}
                                            {history.to_status?.name ??
                                                'Status updated'}
                                        </p>
                                        <p className="text-[11px] text-slate-500">
                                            {history.user?.name ?? 'System'} ·{' '}
                                            {formatDateTime(history.created_at)}
                                        </p>
                                        {history.notes && (
                                            <p className="mt-0.5 text-xs text-slate-500">
                                                {history.notes}
                                            </p>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </CardBody>
                )}
            </Card>

            <Modal
                open={laborOpen}
                onClose={() => setLaborOpen(false)}
                title="Add labour"
                description="Record technician hours for this work order"
                footer={
                    <>
                        <Button
                            variant="outline"
                            onClick={() => setLaborOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={submitLabor}
                            disabled={laborForm.processing}
                        >
                            Save labour
                        </Button>
                    </>
                }
            >
                <form onSubmit={submitLabor} className="space-y-4">
                    <Field label="Technician" error={laborForm.errors.user_id}>
                        <Select
                            value={laborForm.data.user_id}
                            onChange={(event) =>
                                laborForm.setData(
                                    'user_id',
                                    event.target.value
                                        ? Number(event.target.value)
                                        : '',
                                )
                            }
                        >
                            {users.map((user) => (
                                <option key={user.value} value={user.value}>
                                    {user.label}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field label="Trade" error={laborForm.errors.trade_id}>
                        <Select
                            value={laborForm.data.trade_id}
                            onChange={(event) =>
                                laborForm.setData(
                                    'trade_id',
                                    event.target.value
                                        ? Number(event.target.value)
                                        : '',
                                )
                            }
                        >
                            <option value="">Select trade…</option>
                            {options.trades.map((trade) => (
                                <option key={trade.value} value={trade.value}>
                                    {trade.label}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <div className="grid grid-cols-2 gap-3">
                        <Field label="Hours" error={laborForm.errors.hours}>
                            <Input
                                type="number"
                                step="0.25"
                                min="0.25"
                                value={laborForm.data.hours}
                                onChange={(event) =>
                                    laborForm.setData(
                                        'hours',
                                        event.target.value,
                                    )
                                }
                            />
                        </Field>
                        <Field
                            label="Hourly rate"
                            error={laborForm.errors.hourly_rate}
                        >
                            <Input
                                type="number"
                                step="0.01"
                                min="0"
                                value={laborForm.data.hourly_rate}
                                onChange={(event) =>
                                    laborForm.setData(
                                        'hourly_rate',
                                        event.target.value,
                                    )
                                }
                            />
                        </Field>
                    </div>
                    <Field
                        label="Work date"
                        error={laborForm.errors.work_date}
                    >
                        <Input
                            type="date"
                            value={laborForm.data.work_date}
                            onChange={(event) =>
                                laborForm.setData(
                                    'work_date',
                                    event.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field label="Notes" error={laborForm.errors.notes}>
                        <Textarea
                            rows={2}
                            value={laborForm.data.notes}
                            onChange={(event) =>
                                laborForm.setData('notes', event.target.value)
                            }
                        />
                    </Field>
                </form>
            </Modal>

            <Modal
                open={partOpen}
                onClose={() => setPartOpen(false)}
                title="Issue spare part"
                description="Stock will be deducted from inventory"
                footer={
                    <>
                        <Button
                            variant="outline"
                            onClick={() => setPartOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={submitPart}
                            disabled={partForm.processing}
                        >
                            Issue part
                        </Button>
                    </>
                }
            >
                <form onSubmit={submitPart} className="space-y-4">
                    <Field
                        label="Inventory item"
                        error={partForm.errors.inventory_item_id}
                    >
                        <Select
                            value={partForm.data.inventory_item_id}
                            onChange={(event) =>
                                partForm.setData(
                                    'inventory_item_id',
                                    event.target.value
                                        ? Number(event.target.value)
                                        : '',
                                )
                            }
                        >
                            <option value="">Select item…</option>
                            {inventory.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.sku} · {item.name} (
                                    {formatNumber(item.current_stock, 2)}{' '}
                                    {item.uom?.name})
                                </option>
                            ))}
                        </Select>
                    </Field>
                    {selectedItem && (
                        <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                            In stock: {formatNumber(selectedItem.current_stock, 2)}{' '}
                            {selectedItem.uom?.name} · Unit cost:{' '}
                            {formatCurrency(selectedItem.unit_cost)}
                        </div>
                    )}
                    <Field
                        label="Quantity"
                        error={partForm.errors.quantity}
                    >
                        <Input
                            type="number"
                            step="0.01"
                            min="0.01"
                            value={partForm.data.quantity}
                            onChange={(event) =>
                                partForm.setData(
                                    'quantity',
                                    event.target.value,
                                )
                            }
                        />
                    </Field>
                </form>
            </Modal>
        </AuthenticatedLayout>
    );
}
