import { Head, Link, router } from '@inertiajs/react';
import {
    Check,
    ClipboardList,
    Filter,
    Plus,
    RotateCcw,
    Search,
    X,
} from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import { useCan } from '@/Components/Can';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    Badge,
    Button,
    Card,
    EmptyState,
    LinkButton,
    PageHeader,
    Pagination,
    Select,
    StatusBadge,
    Table,
    Td,
    Th,
} from '@/Components/ui';
import { formatDate } from '@/lib/utils';
import { LookupOption, Paginated } from '@/types';

type RequestRow = {
    id: number;
    number: string;
    asset: string | null;
    description: string;
    priority: string | null;
    priority_code: string | null;
    status: string;
    requester: string | null;
    department: string | null;
    work_order_id: number | null;
    created_at: string;
};

const statusTone: Record<string, string> = {
    pending: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    approved: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    converted: 'bg-blue-50 text-blue-700 ring-blue-600/20',
    rejected: 'bg-red-50 text-red-700 ring-red-600/20',
};

export default function MaintenanceRequestsIndex({
    requests,
    filters,
    options,
}: {
    requests: Paginated<RequestRow>;
    filters: { search?: string; status?: string; priority_id?: string };
    options: { priorities: LookupOption[] };
}) {
    const can = useCan();
    const [form, setForm] = useState({
        search: filters.search ?? '',
        status: filters.status ?? '',
        priority_id: filters.priority_id ?? '',
    });

    const submit: FormEventHandler = (event) => {
        event.preventDefault();
        router.get('/maintenance-requests', form, {
            preserveState: true,
            replace: true,
        });
    };

    const reset = () => {
        setForm({ search: '', status: '', priority_id: '' });
        router.get(
            '/maintenance-requests',
            {},
            { preserveState: true, replace: true },
        );
    };

    const approve = (request: RequestRow) => {
        if (
            window.confirm(
                `Approve ${request.number} and create a corrective work order?`,
            )
        ) {
            router.post(
                `/maintenance-requests/${request.id}/approve`,
                {},
                { preserveScroll: true },
            );
        }
    };

    const reject = (request: RequestRow) => {
        if (window.confirm(`Reject ${request.number}?`)) {
            router.post(
                `/maintenance-requests/${request.id}/reject`,
                {},
                { preserveScroll: true },
            );
        }
    };

    return (
        <AuthenticatedLayout>
            <Head title="Maintenance requests" />

            <PageHeader
                title="Maintenance requests"
                description="Requests raised by the yard team before a work order is created."
                actions={
                    can('maintenance_requests.create') ? (
                        <LinkButton
                            href="/maintenance-requests/create"
                            variant="secondary"
                            size="sm"
                        >
                            <Plus className="h-4 w-4" />
                            New request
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
                            placeholder="Search number, description or asset"
                            className="block w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                        />
                    </div>
                    <Select
                        className="w-40"
                        value={form.status}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                status: event.target.value,
                            }))
                        }
                    >
                        <option value="">All statuses</option>
                        <option value="pending">Pending</option>
                        <option value="approved">Approved</option>
                        <option value="converted">Converted</option>
                        <option value="rejected">Rejected</option>
                    </Select>
                    <Select
                        className="w-36"
                        value={form.priority_id}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                priority_id: event.target.value,
                            }))
                        }
                    >
                        <option value="">All priorities</option>
                        {options.priorities.map((priority) => (
                            <option key={priority.value} value={priority.value}>
                                {priority.label}
                            </option>
                        ))}
                    </Select>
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

                {requests.data.length === 0 ? (
                    <EmptyState
                        icon={ClipboardList}
                        title="No maintenance requests"
                        description="Requests raised by the team will appear here."
                    />
                ) : (
                    <>
                        <Table>
                            <thead>
                                <tr>
                                    <Th>Request</Th>
                                    <Th>Asset</Th>
                                    <Th>Priority</Th>
                                    <Th>Status</Th>
                                    <Th>Requester</Th>
                                    <Th>Raised</Th>
                                    <Th className="text-right">Actions</Th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {requests.data.map((request) => (
                                    <tr
                                        key={request.id}
                                        className="hover:bg-slate-50/70"
                                    >
                                        <Td>
                                            <span className="block text-xs font-semibold text-slate-900">
                                                {request.number}
                                            </span>
                                            <span className="block max-w-[280px] truncate text-xs text-slate-500">
                                                {request.description}
                                            </span>
                                        </Td>
                                        <Td>{request.asset ?? '—'}</Td>
                                        <Td>
                                            <Badge
                                                tone={
                                                    request.priority_code ===
                                                    'URGENT'
                                                        ? 'bg-red-50 text-red-700 ring-red-600/20'
                                                        : request.priority_code ===
                                                            'HIGH'
                                                          ? 'bg-orange-50 text-orange-700 ring-orange-600/20'
                                                          : 'bg-slate-100 text-slate-600 ring-slate-500/20'
                                                }
                                            >
                                                {request.priority ?? '—'}
                                            </Badge>
                                        </Td>
                                        <Td>
                                            <Badge
                                                tone={
                                                    statusTone[request.status] ??
                                                    'bg-slate-100 text-slate-600 ring-slate-500/20'
                                                }
                                            >
                                                {request.status}
                                            </Badge>
                                        </Td>
                                        <Td>{request.requester ?? '—'}</Td>
                                        <Td>{formatDate(request.created_at)}</Td>
                                        <Td>
                                            <div className="flex items-center justify-end gap-1">
                                                {request.work_order_id && (
                                                    <Link
                                                        href={`/work-orders/${request.work_order_id}`}
                                                        className="rounded-md px-2 py-1 text-[11px] font-semibold text-teal-700 hover:bg-teal-50"
                                                    >
                                                        View WO
                                                    </Link>
                                                )}
                                                {request.status === 'pending' &&
                                                    can(
                                                        'maintenance_requests.approve',
                                                    ) && (
                                                        <>
                                                            <Button
                                                                size="sm"
                                                                variant="secondary"
                                                                onClick={() =>
                                                                    approve(
                                                                        request,
                                                                    )
                                                                }
                                                            >
                                                                <Check className="h-3.5 w-3.5" />
                                                                Approve
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() =>
                                                                    reject(
                                                                        request,
                                                                    )
                                                                }
                                                            >
                                                                <X className="h-3.5 w-3.5" />
                                                                Reject
                                                            </Button>
                                                        </>
                                                    )}
                                            </div>
                                        </Td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                        <Pagination
                            links={requests.links}
                            from={requests.from}
                            to={requests.to}
                            total={requests.total}
                        />
                    </>
                )}
            </Card>
        </AuthenticatedLayout>
    );
}
